import { defaultCfg, buildNeeds, moveNeedOrder, swapNeedKeys, assignOps, unassignOps, installOps, allocOps, unallocOps, stockTiles, maxBouches, refsOf, autoFill } from "./turbineNeeds";
import { setResolved, isSeenFor, isResolvedFor } from "./mentions";

// v270 : besoins PJ + SAV, turbines glissées sur un besoin, sortie du stock de la production
const today = new Date(2026, 10, 4);
const rows = [
  { pj: "PJ1", gamme: "180LTV3", etat: "MONTAGE", arrivee: "2026-12-01" },
  { pj: "PJ2", gamme: "20LTV3", etat: "MONTAGE", arrivee: "2026-11-20" },
  { pj: "PJ3", gamme: "180LTV3", etat: "SHIPPED" },
];
const doc = {
  turbines: { a: { num: "100N1", step: "ok", roue: "R1", affaire: "" }, b: { num: "100N2", step: "ok", affaire: "PJ1 - Client" }, c: { num: "20N1", gamme: "20", step: "ok" }, d: { num: "100N3", step: "ok", besoin: "sav:s1" } },
  roues: { r1: { ref: "R1", qte: 2 }, r2: { ref: "R20", qte: 1, gamme: "20" } },
  injecteurs: { i1: { ref: "MT11", qte: 3 } },
  besoins: { s1: { label: "SAV411", cfg: "100", roue: "R1", inj: "MT11", date: "2026-11-15" } },
};
const meta = { PJ1: { turbCfg: "2x100", turbRoue: "R1", turbInj: "MT11" } };
const metaOf = r => meta[r.pj] || {};

test("configuration par défaut d'après la gamme", () => {
  expect(defaultCfg("100LTV3")).toBe("100");
  expect(defaultCfg("180LTV3")).toBe("2x100");
  expect(defaultCfg("20LTV3")).toBe("20");
  expect(defaultCfg("40LTV3")).toBe("2x40");
  expect(defaultCfg("TBD")).toBeNull();
});
test("besoins : PJ en cours + SAV, turbines attribuées par « besoin » ou par « Affaire », disponibles", () => {
  const { needs, free } = buildNeeds(doc, rows, metaOf, today);
  expect(needs.map(n => n.key)).toEqual(["sav:s1", "pj:PJ2", "pj:PJ1"]); // tri par date de besoin
  const p1 = needs.find(n => n.key === "pj:PJ1");
  expect(p1.want).toBe(2); expect(p1.got.map(x => x.num)).toEqual(["100N2"]);
  expect(p1.issues.map(i => i.t)).toContain("1 turbine à attribuer");
  expect(needs.find(n => n.key === "sav:s1").got.map(x => x.num)).toEqual(["100N3"]);
  expect(needs.find(n => n.key === "pj:PJ2")).toMatchObject({ cfgSet: false, want: 1, roueMiss: 1, injMiss: 1 });
  expect(free.map(x => x.num).sort()).toEqual(["100N1", "20N1"]);
  expect(refsOf(doc, "roues", "100")).toEqual(["R1"]);
});
test("turbine prête ou sans roue : sortie du stock ; retirer : retour au stock", () => {
  const { needs, free } = buildNeeds(doc, rows, metaOf, today);
  const x = free.find(t => t.num === "100N1"), p1 = needs.find(n => n.key === "pj:PJ1");
  const t = assignOps(doc, x, p1, today).writes[0].data;
  expect(t).toMatchObject({ besoin: "pj:PJ1", livree: "2026-11-04", sortieOrc: "2026-11-04" });
  const back = unassignOps(doc, { id: "a", num: "100N1", raw: t }).writes[0].data;
  expect(back.livree).toBeUndefined(); expect(back.besoin).toBeUndefined(); expect(back.affaire).toBe("");
  const d = { ...doc, turbines: { e: { num: "100N9", step: "att" }, f: { num: "100N8", step: "s1" } } };
  const b2 = buildNeeds(d, rows, metaOf, today);
  expect(b2.free.find(y => y.num === "100N8").sansRoue).toBe(true);
  expect(assignOps(d, b2.free.find(y => y.num === "100N9"), p1, today).writes[0].data.livree).toBeUndefined(); // en fabrication : réservée
});
test("roue et injecteur glissés : stock décompté, allocation, retour au stock", () => {
  const d = { ...doc, injecteurs: { i1: { ref: "MT11", qte: 3, ouvertures: 12, variantes: [{ bouches: 3, qte: 1 }] } } };
  const { needs } = buildNeeds(d, rows, metaOf, today), p1 = needs.find(n => n.key === "pj:PJ1");
  const st = stockTiles(d, "100");
  expect(st.injs.map(x => [x.ref, x.bouches, x.qte])).toEqual([["MT11", null, 3], ["MT11", 3, 1]]);
  const r = allocOps(d, p1, 1, st.roues[0], today, () => "A1");
  expect(r.writes[0]).toEqual({ c: "roues", id: "r1", data: { ref: "R1", qte: 1 } });
  expect(r.writes[1]).toMatchObject({ c: "allocs", id: "A1", data: { besoin: "pj:PJ1", slot: 1, kind: "roue", ref: "R1" } });
  const iv = allocOps(d, p1, 1, st.injs[1], today, () => "A2");
  expect(iv.writes[0].data.variantes).toEqual([]);
  const d2 = { ...d, allocs: { A1: r.writes[1].data, A2: iv.writes[1].data } };
  const s1 = buildNeeds(d2, rows, metaOf, today).needs.find(n => n.key === "pj:PJ1").slots[1];
  expect(s1.roue.ref).toBe("R1"); expect(s1.inj.bouches).toBe(3);
  expect(allocOps(d2, buildNeeds(d2, rows, metaOf, today).needs.find(n => n.key === "pj:PJ1"), 1, st.roues[0]).error).toMatch(/déjà sa roue/);
  const back = unallocOps(d2, { id: "A2", ...iv.writes[1].data });
  expect(back.writes[0].data.variantes).toEqual([{ bouches: 3, qte: 2 }]); expect(back.dels).toEqual([{ c: "allocs", id: "A2" }]);
  expect(allocOps(d, p1, 0, { ...st.roues[0], qte: 0 }).error).toMatch(/Plus de roue/);
  expect(maxBouches(12)).toBe(11);
});
test("commentaire : « Vu » puis « Traité » (traité vaut vu), visibles de tous", () => {
  const list = [{ text: "x", mentions: ["g@enogia.com"] }];
  const a = setResolved(list, 0, "g@enogia.com", true, "2026-11-04T10:00:00Z", "seen");
  expect(isSeenFor(a[0], "g@enogia.com")).toBe(true); expect(isResolvedFor(a[0], "g@enogia.com")).toBe(false);
  const b = setResolved(list, 0, "g@enogia.com", true, "2026-11-04T11:00:00Z");
  expect(isSeenFor(b[0], "g@enogia.com")).toBe(true); expect(isResolvedFor(b[0], "g@enogia.com")).toBe(true);
});
test("remplir automatiquement : turbine, roue et injecteur prévus, stock décompté une seule fois par élément", () => {
  const d = { ...doc, turbines: { a: { num: "100N1", step: "ok", roue: "R1" }, e: { num: "100N9", step: "att" } }, besoins: {}, injecteurs: { i1: { ref: "MT11", qte: 3 } } };
  const { needs, free } = buildNeeds(d, rows, metaOf, today);
  let k = 0; const r = autoFill(d, needs, free, today, () => "X" + (k++));
  const p1 = needs.find(n => n.key === "pj:PJ1"); expect(p1.want).toBe(2);
  expect(r.turbs).toEqual(["a", "e"]);
  // la turbine prête a déjà la roue R1 : une seule roue sortie (emplacement 2) ; deux injecteurs MT11
  expect(r.writes.find(w => w.c === "roues").data.qte).toBe(1);
  expect(r.writes.find(w => w.c === "injecteurs").data.qte).toBe(1);
  expect(r.writes.filter(w => w.c === "allocs")).toHaveLength(3);
});
test("roue imposée : turbine ou roue d'une autre référence refusée", () => {
  const d = { ...doc, turbines: { a: { num: "100N1", step: "ok", roue: "R9" }, b: { num: "100N2", step: "s1" } }, roues: { r1: { ref: "R1", qte: 2 }, r9: { ref: "R9", qte: 1 } } };
  const { needs, free } = buildNeeds(d, rows, metaOf, today), p1 = needs.find(n => n.key === "pj:PJ1");
  expect(assignOps(d, free.find(x => x.num === "100N1"), p1, today).error).toMatch(/attend la roue R1/);
  expect(assignOps(d, free.find(x => x.num === "100N2"), p1, today).error).toBeUndefined(); // testée sans roue : acceptée
  expect(allocOps(d, p1, 0, stockTiles(d, "100").roues.find(r => r.ref === "R9")).error).toMatch(/refusée/);
  expect(autoFill(d, needs, free, today).turbs).toEqual(["b"]);
});

test("v299 : disponibilité (attribuée, estimée), écart au besoin, installée", () => {
  const { needs } = buildNeeds(doc, rows, metaOf, today);
  const sav = needs.find(n => n.key === "sav:s1").slots[0];
  expect(sav).toMatchObject({ dispo: "2026-11-04", estimee: false, ecart: 11 });          // prête : aujourd'hui ; besoin le 15/11
  const p1 = needs.find(n => n.key === "pj:PJ1").slots[1];
  expect(p1).toMatchObject({ estimee: true, estNum: "100N1", dispo: "2026-11-04", ecart: 27 }); // emplacement vide : prochaine turbine libre
  expect(needs.find(n => n.key === "pj:PJ2").slots[0]).toMatchObject({ estimee: true, estNum: "20N1" });
  // installée : plus de date, retrait refusé tant que l'installation n'est pas annulée
  const x = needs.find(n => n.key === "sav:s1").slots[0].t, op = installOps(doc, x, true, today);
  expect(op.writes[0].data.installee).toBe("2026-11-04");
  const d2 = { ...doc, turbines: { ...doc.turbines, d: { ...doc.turbines.d, installee: "2026-11-04" } } };
  const s2 = buildNeeds(d2, rows, metaOf, today).needs.find(n => n.key === "sav:s1");
  expect(s2.slots[0]).toMatchObject({ installee: "2026-11-04", dispo: null }); expect(s2.installees).toBe(1);
  expect(unassignOps(d2, s2.slots[0].t).error).toMatch(/installée/);
  expect(installOps(d2, s2.slots[0].t, false, today).writes[0].data.installee).toBeUndefined();
});

test("v301 : allouer une turbine qui a déjà sa roue ne change pas le stock de roues", () => {
  const { needs, free } = buildNeeds(doc, rows, metaOf, today);
  const x = free.find(t => t.num === "100N1"), p1 = needs.find(n => n.key === "pj:PJ1"); // 100N1 : prête, roue R1 montée
  const op = assignOps(doc, x, p1, today);
  expect(op.writes.some(w => w.c === "roues")).toBe(false);
  expect(op.msg).toMatch(/roue R1 déjà montée/);
});

test("v302 : ordre de priorité choisi à la main, dans le mois, et déplacement d'un cran", () => {
  const d2 = { ...doc, besoins: { ...doc.besoins, s2: { label: "SAV2", cfg: "100", date: "2026-11-28" } }, ordre: { besoins: { keys: ["sav:s2", "sav:s1", "pj:PJ2"] } } };
  const { needs } = buildNeeds(d2, rows, metaOf, today);
  expect(needs.map(n => n.key)).toEqual(["sav:s2", "sav:s1", "pj:PJ2", "pj:PJ1"]); // novembre (ordre choisi) puis décembre
  expect(moveNeedOrder(needs, "sav:s1", -1)).toEqual(["sav:s1", "sav:s2", "pj:PJ2", "pj:PJ1"]);
  expect(moveNeedOrder(needs, "pj:PJ2", 1)).toBeNull(); // PJ1 est en décembre : on ne change pas de mois
  expect(moveNeedOrder(needs, "pj:PJ2", -1, n => n.kind === "pj")).toBeNull(); // pas d'autre PJ avant dans le mois
});

test("v320 : priorité globale, échange entre deux mois", () => {
  const d2 = { ...doc, besoins: { ...doc.besoins, s2: { label: "SAV2", cfg: "100", date: "2026-11-28" } }, ordre: { besoins: { keys: ["pj:PJ1", "sav:s1", "pj:PJ2", "sav:s2"] } } };
  const { needs } = buildNeeds(d2, rows, metaOf, today);
  expect(needs[0].key).toBe("pj:PJ1"); // PJ1 (décembre) passé en tête à la main
  const keys = swapNeedKeys(needs, "pj:PJ1", "sav:s1");
  expect(keys.indexOf("sav:s1")).toBe(0);
  expect(swapNeedKeys(needs, "pj:PJ1", "pj:PJ1")).toBeNull();
});

// v334 : besoins clos
import { closedNeeds } from "./turbineNeeds";
test("v334 : un PJ clos sort des besoins, ses turbines ne redeviennent pas libres ; SAV terminé listé", () => {
  const d = { ...doc, clos: { PJ1: { at: "2026-11-10T09:00:00Z", by: "Gabriel" } }, besoins: { ...doc.besoins, s2: { label: "SAV9", cfg: "100", done: true, doneAt: "2026-11-11T09:00:00Z" } } };
  const { needs, free } = buildNeeds(d, rows, metaOf, today);
  expect(needs.map(n => n.key)).toEqual(["sav:s1", "pj:PJ2"]);
  expect(free.map(x => x.num).sort()).toEqual(["100N1", "20N1"]); // 100N2 (Affaire PJ1) n'est pas remise dans le stock
  expect(closedNeeds(d).map(c => c.key)).toEqual(["sav:s2", "pj:PJ1"]);
});

test("v680 : besoin SAV d'une roue seulement (coches)", () => {
  const { buildNeeds, assignOps, savParts } = require("./turbineNeeds");
  expect(savParts({})).toEqual({ turb: true, roue: true, inj: true });
  const doc = { besoins: { s1: { label: "SAV468", pj: "PJ468", qty: 2, gamme: "100", parts: { turb: false, roue: true, inj: false } } }, turbines: { a: { num: "100N1", step: "ok" } } };
  const n = buildNeeds(doc, [], () => ({}), new Date("2026-12-04T10:00:00")).needs.find(x => x.key === "sav:s1");
  expect(n.issues.some(i => /à attribuer/.test(i.t))).toBe(false);
  expect(n.roueMiss).toBe(2); expect(n.injMiss).toBe(0); expect(n.complete).toBe(false);
  expect(n.slots[0].estNum).toBe(""); expect(n.cfg.l).toBe("2 roues · 100 kW");
  expect(assignOps(doc, { num: "100N1", raw: {} }, n).error).toMatch(/ne demande pas de turbine/);
});
test("v679 : projet SAV (SAV468 = suite du PJ468)", () => {
  const { pjOfSav, savProjects, machinesOf, buildNeeds } = require("./turbineNeeds");
  expect(pjOfSav("sav468")).toBe("PJ468"); expect(pjOfSav("SAV468-2")).toBe("PJ468-2"); expect(pjOfSav("PJ468")).toBe("PJ468");
  const rows = [{ pj: "PJ468-1", gamme: "180LTV3", etat: "SHIPPED" }, { pj: "PJ470", gamme: "180LTV3", etat: "TESTS" }];
  expect(machinesOf(rows, "SAV468").map(m => m.pj)).toEqual(["PJ468-1"]);
  expect(savProjects(rows, { parc: { PJ412: {} }, tickets: { t1: { pj: "PJ468-1" } } })).toEqual(["SAV412", "SAV468"]);
  const doc = { besoins: { s1: { label: "SAV468", pj: "PJ468", qty: 1, gamme: "100" } }, turbines: { a: { num: "100N9", affaire: "SAV468 - SAV PJ468", step: "ok" } } };
  const n = buildNeeds(doc, rows, () => ({}), new Date("2026-12-04T10:00:00")).needs.find(x => x.key === "sav:s1");
  expect(n.slots[0].t && n.slots[0].t.num).toBe("100N9");
});
// v383 : demande de turbines SAV — ORC du PJ, nombre, répartition, hypothétique / confirmée
test("v383 : ORC d'un PJ, répartition proposée, configuration", () => {
  const { machinesOf, proposeAlloc, savCfg } = require("./turbineNeeds");
  const rows = [{ pj: "PJ406-1", gamme: "180LTV3" }, { pj: "PJ406-2", gamme: "180LTV3" }, { pj: "PJ406-3", gamme: "180LTV3" }, { pj: "PJ4061", gamme: "180LTV3" }, { pj: "PJ407", gamme: "20LTV3" }];
  const M = machinesOf(rows, "PJ406");
  expect(M.map(m => m.pj)).toEqual(["PJ406-1", "PJ406-2", "PJ406-3"]); // PJ4061 n'est pas une machine de PJ406
  expect(M[0].per).toBe(2);
  expect(proposeAlloc(M, 5)).toEqual(["PJ406-1", "PJ406-1", "PJ406-2", "PJ406-2", "PJ406-3"]);
  expect(proposeAlloc(M.slice(0, 1), 3)).toEqual(["PJ406-1", "PJ406-1", ""]);
  expect(savCfg({ qty: 5, gamme: "100" })).toMatchObject({ n: 5, g: "100" });
  expect(savCfg({ cfg: "2x100" }).n).toBe(2); // ancien format
});
test("v383 : besoin SAV dans les besoins (ORC de chaque turbine, statut, ticket)", () => {
  const { buildNeeds } = require("./turbineNeeds");
  const doc = { besoins: { s1: { label: "SAV406", pj: "PJ406", qty: 3, gamme: "100", alloc: ["PJ406-1", "", "PJ406-2"], statut: "hypo", ticket: "TC-26-03", inter: "INT-012", date: "2026-12-10" } } };
  const n = buildNeeds(doc, [], () => ({}), new Date("2026-11-17T10:00:00")).needs.find(x => x.key === "sav:s1");
  expect(n.want).toBe(3); expect(n.statut).toBe("hypo"); expect(n.ticket).toBe("TC-26-03");
  expect(n.slots.map(s => s.machine)).toEqual(["PJ406-1", "", "PJ406-2"]);
});

test("v384 : extract des besoins (type, nombre, date, origine, roue, injecteur)", () => {
  const { needsExport } = require("./turbineNeeds");
  const L = needsExport([
    { kind: "sav", statut: "hypo", cfg: { g: "100", n: 5 }, want: 5, date: "2026-12-10", roue: "R12", inj: "MT11", injB: 3 },
    { kind: "pj", cfg: { g: "20", n: 1 }, want: 1, date: "2026-11-30", roue: "", inj: "" },
  ]);
  expect(L).toEqual([
    { type: "20 kW", nombre: 1, date: "2026-11-30", origine: "Prod ORC", roue: "", injecteur: "" },
    { type: "100 kW", nombre: 5, date: "2026-12-10", origine: "SAV (hypothétique)", roue: "R12", injecteur: "MT11 · 3 bouchages" },
  ]);
});

test("projets installés : PJ expédiés avec la configuration prévue de la fiche projet (v662)", () => {
  const { installedProjects } = require("./turbineNeeds");
  const m = { ...meta, PJ3: { turbRoue: "R1", turbInj: "MT11", turbInjB: 2 } };
  const L = installedProjects(doc, rows, r => m[r.pj] || {}, today);
  const p3 = L.find(x => x.pj === "PJ3");
  expect(p3).toBeTruthy();
  expect(p3.st).toBe("shipped");
  expect([p3.roue, p3.inj, p3.injB]).toEqual(["R1", "MT11", 2]);
  expect(L.some(x => x.pj === "PJ2")).toBe(false); // en cours, rien de posé
});
