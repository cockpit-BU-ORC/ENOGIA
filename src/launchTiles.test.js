import { baseLines, launchLines, tileStats, groupOfFam, partOf, famsOf } from "./launchTiles";
import { caisseReport, caisseSentence } from "./launchCaisse";

const m = (k, fid, l, st, el) => ({ c: { k, fid, fam: fid, l, el: el || k }, x: { st } });
const mVals = [
  m("m_tension", "elec", "Tension", { state: "ok", act: "400 V", need: "400 V", needSrc: "cfg" }),
  m("m_drive", "pow", "Drive", { state: "undef", act: "", need: "", needSrc: "" }),
  m("m_pompeCycle", "hyd", "Pompe cycle", { state: "ok", act: "CRN 20-6", need: "CRN 20-6", needSrc: "fab" }, "pompeCycle"),
  m("m_roue", "turb", "Roue", { state: "diff", act: "W0350", need: "W0400", needSrc: "cfg", actSet: true, actSrc: "Turbines" }),
];
const r = { pj: "PJ900-1", debutProd: "2027-01-28", depart: "2027-03-06" };
const elements = [{ id: "pompeCycle", achat: true, scope: "POMPES" }];

test("grandes catégories des familles", () => {
  expect(groupOfFam("ctl")).toBe("elec");
  expect(groupOfFam("lub")).toBe("meca");
  expect(groupOfFam("famille-ajoutee")).toBe("meca");
  expect(groupOfFam("dep")).toBe("log");
});

test("état d'une pièce achetée", () => {
  expect(partOf({ POMPES: { lines: 2, livre: 2 } }, elements[0])).toEqual({ k: "livre" });
  expect(partOf({ POMPES: { lines: 2, livre: 1, cmd: 1, due: "2027-02-05", pos: ["PO 1"] } }, elements[0]).d).toBe("2027-02-05");
  expect(partOf({}, elements[0])).toBe(null);
});

test("blocages, validation, revalidation, retrait et ajout", () => {
  const scopes = { POMPES: { lines: 1, livre: 0, cmd: 1, due: "2027-02-05" } };
  const B = baseLines({ mVals, L: {}, r, supOn: false, scopes, elements });
  let L = { checks: { "c:m_tension": { v: "400 V" }, "c:m_pompeCycle": { v: "CRN 20-6" } } };
  let X = launchLines(B, L), by = id => X.find(x => x.id === id);
  expect(by("c:m_tension").ok).toBe(true);
  expect(by("c:m_drive").blk).toMatch(/à définir/);
  expect(by("c:m_roue").blk).toMatch(/nécessaire « W0400 »/);
  expect(by("c:m_pompeCycle").blk).toMatch(/arrive le 05\/02, besoin le 28\/01/);
  expect(by("c:m_pompeCycle").ok).toBe(false);
  expect(by("x:depart").v).toBe("le 06/03/2027");
  // la valeur change après la validation → à revalider
  L = { ...L, checks: { ...L.checks, "c:m_tension": { v: "380 V" } } };
  X = launchLines(B, L); expect(X.find(x => x.id === "c:m_tension").changed).toBe(true);
  // une ligne de la configuration retirée, une ligne ajoutée
  L = { ...L, off: { "c:m_drive": true }, lines: { a1: { f: "dep", l: "Conteneur", v: "40 pieds", by: "Moi", at: "2027-01-01" } } };
  X = launchLines(B, L);
  expect(X.some(x => x.id === "c:m_drive")).toBe(false);
  expect(X.find(x => x.id === "m:a1")).toMatchObject({ g: "log", manual: true, v: "40 pieds" });
  const S = tileStats(X, { seen: true, late: false, fill: 0.5, miss: 2 });
  expect(S.by.elec).toMatchObject({ n: 1, ok: 0, chg: 1 });
  expect(S.by.log.n).toBe(2);
  expect(S.by.caisse.ok).toBe(1);
  expect(S.done).toBe(false);
  expect(famsOf("log", X).map(f => f.id)).toEqual(["dep"]);
  expect(famsOf("extra", X).map(f => f.id)).toEqual(["sup"]);
});

test("tout validé = prêt à lancer", () => {
  const B = baseLines({ mVals: mVals.slice(0, 1), L: {}, r, supOn: false, scopes: {}, elements });
  const X = launchLines(B, { checks: { "c:m_tension": { v: "400 V" }, "x:depart": { v: "le 06/03/2027" } } });
  expect(tileStats(X, { seen: true }).done).toBe(true);
  expect(tileStats(X, null).done).toBe(false);
});

test("état des lieux de la caisse d'un PJ (Production ORC)", () => {
  const bom = { eno180ltv3: { ver: "A", lines: [["Cooling", "", "Joint plat DN125", "J125", "", "", 2, ""], ["Châssis", "", "Vis M20 x 90", "V20", "", "", 16, ""]] } };
  const orc = { config: { reference: { CAISSE_BOM: bom } }, stock: { a1: { ref: "J125", designation: "Joint plat DN125", qty: 4 }, a2: { ref: "V20", designation: "Vis M20x90", qty: 10 } },
    caisses: { pj_PJ900: { pj: "PJ900", gamme: "eno180ltv3", ver: "A", checked: { 0: { at: "x" } } } }, planConfig: {} };
  const rows = [{ pj: "PJ900", gamme: "180LTV3", arrivee: "2027-01-20", etat: "MONTAGE MECA" }];
  const appros = { PJ900: [{ des: "Variateur", lt: 84, po: "PO 1", livraison: "2027-01-15", statut: "attente" }] };
  const R = caisseReport({ orc, rows, pj: "PJ900", appros, today: "2027-01-02" });
  expect(R.state).toBe("ok");
  expect(R.byType).toEqual([{ type: "Cooling", n: 1, f: 1 }, { type: "Châssis", n: 1, f: 0 }]);
  expect(R.miss.map(x => x.des)).toEqual(["Variateur", "Vis M20 x 90"]);
  expect(R.late).toBe(true); // livraison le 15/01 > caisse prête le 06/01 (J-14)
  expect(caisseSentence(R)).toMatch(/après la date de la caisse/);
  expect(caisseReport({ orc: { config: { reference: {} } }, rows, pj: "PJ900", today: "2027-01-02" }).state).toBe("nobom");
  expect(caisseReport({ orc, rows, pj: "PJ999", today: "2027-01-02" }).state).toBe("out");
});
