// v715 (audit S5) : garde des commentaires — texte d'un autre remis, suppression sans admin remise, champs libres laissés
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { guardComments, isAdminEmail } = require("../commentGuard");

const c1 = { author: "Personne A", text: "Pompe en retard", date: "2026-12-01T09:00:00.000Z" };
const c2 = { author: "Personne B", text: "Vu avec le fournisseur", date: "2026-12-02T10:00:00.000Z", mentions: ["a@x.com"] };

test("rien à remettre : ajout, Vu, réaction, état d'une demande", () => {
  const after = { PJ1: [{ ...c1, seen: { "a@x.com": "t" }, reactions: { "👍": ["b@x.com"] } }, { ...c2, ask: { to: ["a@x.com"], state: "done" } }, { author: "C", text: "nouveau", date: "2026-12-03T00:00:00.000Z" }] };
  const r = guardComments({ PJ1: [c1, c2] }, after, false);
  assert.deepStrictEqual(r, { patch: {}, events: [] });
});

test("texte d'un commentaire réécrit : l'original revient, les champs libres restent", () => {
  const r = guardComments({ PJ1: [c1, c2] }, { PJ1: [{ ...c1, text: "Tout va bien", seen: { x: 1 } }, c2] }, true);
  assert.deepStrictEqual(r.patch.PJ1[0], { ...c1, seen: { x: 1 } });
  assert.deepStrictEqual(r.events, [{ pj: "PJ1", kind: "modifié", key: c1.date + "|Personne A", fields: ["text"] }]);
  // mentions retirées : remises aussi
  const r2 = guardComments({ PJ1: [c2] }, { PJ1: [{ ...c2, mentions: undefined }] }, false);
  assert.deepStrictEqual(r2.patch.PJ1[0].mentions, ["a@x.com"]);
});

test("suppression : remise sans admin (à sa place par date), acceptée pour un admin", () => {
  const r = guardComments({ PJ1: [c1, c2] }, { PJ1: [c2] }, false);
  assert.deepStrictEqual(r.patch.PJ1, [c1, c2]);
  assert.strictEqual(r.events[0].kind, "supprimé");
  assert.deepStrictEqual(guardComments({ PJ1: [c1, c2] }, { PJ1: [c2] }, true).patch, {});
  // PJ vidé entièrement
  assert.deepStrictEqual(guardComments({ PJ2: [c1] }, {}, false).patch, { PJ2: [c1] });
});

test("isAdminEmail : propriétaire, ou Admin sur Planning ou Projets pour son rôle", () => {
  const access = { levels: { planning: { direction: "a", cdp: "w" }, projets: { cdp: "r" } } };
  const profiles = { byEmail: { "d@x_com": { role: "direction" }, "c@x_com": { role: "cdp" } } };
  assert.ok(isAdminEmail("gabriel.vincent@enogia.com", null, null));
  assert.ok(isAdminEmail("D@x.com", access, profiles));
  assert.ok(!isAdminEmail("c@x.com", access, profiles));
  assert.ok(!isAdminEmail("", access, profiles));
});
