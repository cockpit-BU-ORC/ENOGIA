import * as C from "./caisseModel";

const STOCK = [
  { id: "s1", ref: "E30001", designation: "Flow switch MM 20x27", qty: 3, emplacement: "A1.03" },
  { id: "s2", ref: "V-M8", designation: "Vis CHC M8x30 inox", qty: 10, emplacement: "B2", fournisseur: "F1", moq: 50 },
  { id: "s3", ref: "TE12", designation: "Té égal femelle 1/2", qty: 1, emplacement: "C1", refFournisseur: "FX-1234" },
  { id: "s4", ref: "COU12", designation: "Coude femelle 1/2", qty: 5, emplacement: "C2" }];
// [sous-ensemble, catégorie, désignation, réf. ENOGIA, fournisseur, réf. fournisseur, qté, emplacement]
const BOM = { g1: { nom: "Démo", ver: "A", lines: [
  ["Cooling", "", "Flow switch MM 20x27", "E30001", "", "", 2, "A1.03"],
  ["Châssis", "", "Vis M8 x 30 CHC", "", "", "", 4, ""],
  ["Raccords", "", "TE femelle 1/2\"", "", "", "", 1, ""],
  ["Raccords", "", "Raccord fourni", "", "", "FX-1234", 1, ""],
  ["Armoire", "", "Armoire électrique", "", "", "", 1, "Livré machine"]] } };

test("v578 : rapprochement nomenclature ↔ stock (réf., emplacement, réf. fournisseur, nom, liens)", () => {
  expect(C.nz("Té égal-1/2")).toBe("TEEGAL12");
  expect(C.bomKey("Vis CHC M8x30")).toBe("VIS|M8X30");
  const m = i => C.bomMatchInfo(BOM.g1.lines[i], i, STOCK, {});
  expect(m(0)).toMatchObject({ how: "refE", art: { id: "s1" } });
  expect(m(1).art && m(1).art.id).toBe("s2");
  expect(m(2).how).toBe("none"); // « TE femelle 1/2 » : aucun mot de 3 lettres en commun avec « Té égal femelle 1/2 » → pas de lien (règle de l'origine)
  expect(m(3)).toMatchObject({ how: "ref", art: { id: "s3" } });
  expect(m(4).how).toBe("machine");
  expect(C.bomMatchInfo(BOM.g1.lines[2], 2, STOCK, { 2: "none" }).how).toBe("ignored");
  expect(C.bomMatchInfo(BOM.g1.lines[2], 2, STOCK, { 2: "ref:COU12" })).toMatchObject({ how: "manual", art: { id: "s4" } });
  expect(C.nameScore(C.nameTok("Coude M 1/2"), C.nameTok("Coude F 1/2"))).toBeLessThanOrEqual(0.7); // genre différent : à confirmer
  expect(C.gcfgOf({ g1: { n: 4, links: { 1: "x" }, ver: "Z" } }, "g1", BOM)).toEqual({ n: 4, links: {}, ver: "A" }); // nouvel indice : liens remis à zéro
});

test("v578 : calcul d'une salve, caisse remplie, commandes", () => {
  const R = C.caisseCompute({ bom: BOM, g: "g1", stock: STOCK, cfg: { g1: { n: 2, links: {}, ver: "A" } }, data: {} });
  expect(R.N).toBe(2); expect(R.unlinked.map(l => l.i)).toEqual([2, 4]);
  expect(R.crates[0]).toMatchObject({ k: 1, pct: 100, ready: false }); // la caisse 1 est servie en premier
  expect(R.crates[1].miss.map(m => m.l.i).sort()).toEqual([0, 3]); // flow switch (3 − 2), té par réf. fournisseur (1 seul)
  const o = R.order.find(x => x.A.art.id === "s1"); expect(o).toMatchObject({ short: 1, stock: 3, need: 4, qty: 1 });
  const { d, move } = C.caisseToggle(C.cdat({}, "g1", 1, BOM), 0, BOM.g1.lines[0], "nordine");
  expect(d.checked[0].by).toBe("nordine"); expect(move).toEqual({ mode: "out", qty: 2, machine: "Caisse 1" });
  expect(C.caisseToggle(d, 0, BOM.g1.lines[0], "n").move.mode).toBe("in");
  expect(C.cdat({ g1_1: { ...d, ver: "Z" } }, "g1", 1, BOM).checked).toEqual({}); // indice changé : cases remises à zéro
  expect(C.caisseCsvRows(R.order)[0][0]).toBe("Fournisseur");
  expect(C.normPj(" pj 440 ")).toBe("PJ440");
});

test("v578 : salves toutes gammes (stock partagé, priorité)", () => {
  const BOM2 = { ...BOM, g2: { ver: "B", lines: [["Cooling", "", "Flow switch MM 20x27", "E30001", "", "", 2, "A1.03"]] } };
  const M = C.caisseComputeMix({ bom: BOM2, stock: STOCK, cfg: { g1: { n: 1, links: {}, ver: "A" }, g2: { n: 1, links: {}, ver: "B" } }, data: {}, prio: "alt" });
  expect(M.crates.map(c => c.g + c.k)).toEqual(["g11", "g21"]);
  expect(M.crates[1].miss.length).toBe(1); // le flow switch est partagé : la 2e caisse en manque
  expect(M.order.find(o => o.A.art.id === "s1").gs).toEqual(["g1", "g2"]);
});
