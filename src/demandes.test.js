import { dueDefault, lateDays, allDemandes, demandesFor, groupOpen, setAskState, openCount } from "./demandes";

const comments = { PJ901: [
  { author: "Camille Durand", text: "Confirmer la date", date: "2026-11-15T09:00:00Z", mentions: ["alex@x.com", "chef@x.com"], ask: { to: ["alex@x.com"], due: "2026-11-18" } },
  { author: "Camille Durand", text: "Simple mention", date: "2026-11-16T09:00:00Z", mentions: ["alex@x.com"] },
  { author: "Alex Moreau", text: "Photos", date: "2026-11-16T10:00:00Z", ask: { to: ["noa@x.com"], due: "2026-11-24", st: "pris" } }] };
const rai = { PJ901: { actions: [{ id: "a1", t: "Plaque CE absente", bloq: true, pole: "PROD", by: "Sam Petit", at: "2026-11-12", done: "", due: "2026-11-17" },
  { id: "a2", t: "Étiquettes", pole: "PROD", who: "noa@x.com", by: "Alex Moreau", at: "2026-11-12", done: "", due: "2026-12-10" },
  { id: "a3", t: "Brides", pole: "QHSE", by: "Sam Petit", at: "2026-11-10", done: "2026-11-13" }] } };

test("échéance proposée : 3 jours ouvrés, week-end sauté", () => {
  expect(dueDefault(new Date(2026, 10, 20))).toBe("2026-11-25"); // vendredi 20 → mercredi 25
  expect(dueDefault(new Date(2026, 10, 16))).toBe("2026-11-19");
});

test("retard en jours", () => {
  expect(lateDays("2026-11-18", "2026-11-20")).toBe(2);
  expect(lateDays("2026-11-20", "2026-11-20")).toBe(0);
  expect(lateDays("", "2026-11-20")).toBe(0);
});

test("une mention sans échéance n'est pas une demande ; le chef prévenu d'office n'est pas destinataire", () => {
  const all = allDemandes({ comments, rai });
  expect(all.filter(x => x.src === "com").map(x => x.text)).toEqual(["Confirmer la date", "Photos"]);
  expect(demandesFor({ comments, rai, me: "chef@x.com", myName: "Le Chef" }).inbox).toEqual([]);
});

test("volets : citée, pôle sans personne nommée, et ce que j'ai demandé", () => {
  const a = demandesFor({ comments, rai, me: "alex@x.com", myName: "Alex Moreau", pole: "PROD" });
  expect(a.inbox.map(x => x.text)).toEqual(["Confirmer la date", "Plaque CE absente"]); // a2 vise Noa : pas tout le pôle
  expect(a.sent.map(x => x.text)).toEqual(["Photos", "Étiquettes"]);
  const noa = demandesFor({ comments, rai, me: "noa@x.com", myName: "Noa Petit", pole: "" });
  expect(noa.inbox.map(x => x.text)).toEqual(["Photos", "Étiquettes"]);
  expect(openCount(a.team)).toBe(4);
});

test("rangement : en retard, cette semaine, plus tard ; les faites sortent", () => {
  const g = groupOpen(allDemandes({ comments, rai }), "2026-11-20");
  expect(g.map(([id, , L]) => [id, L.map(x => x.text)])).toEqual([["late", ["Plaque CE absente", "Confirmer la date"]], ["week", ["Photos"]], ["later", ["Étiquettes"]]]);
});

test("état d'une demande de commentaire", () => {
  const next = setAskState(comments.PJ901, 0, { st: "refus", note: "pas de mon ressort" }, "Alex Moreau", "2026-11-20T08:00:00Z");
  expect(next[0].ask).toEqual({ to: ["alex@x.com"], due: "2026-11-18", st: "refus", note: "pas de mon ressort", by: "Alex Moreau", at: "2026-11-20T08:00:00Z" });
  expect(setAskState(comments.PJ901, 1, { st: "fait" }, "x")[1]).toBe(comments.PJ901[1]); // pas une demande : inchangé
});

test("v442 : annuler une demande, relancer", () => {
  const L = [{ author: "A", text: "x", mentions: ["b@x.com"], seen: [{ email: "b@x.com", at: "1" }, { email: "c@x.com", at: "2" }], ask: { to: ["b@x.com"], due: "2026-11-18" } }];
  expect(setAskState(L, 0, null)[0]).toEqual({ author: "A", text: "x", mentions: ["b@x.com"], seen: L[0].seen });
  const n = setAskState(L, 0, { nudge: true }, "A", "2026-11-20T08:00:00Z")[0];
  expect(n.seen).toEqual([{ email: "c@x.com", at: "2" }]); // le « vu » du destinataire est retiré : la demande revient dans sa cloche
  expect(n.ask).toEqual({ to: ["b@x.com"], due: "2026-11-18", nudge: "2026-11-20T08:00:00Z" });
});
