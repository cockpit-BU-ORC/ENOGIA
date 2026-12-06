import { achatsRisk, achatsRiskText } from "./achatsRisk";

const doc = {
  projets: { f1: { id: "f1", machine: "PJ900-1" } },
  po: { p1: { numero: "PO1", statut: "attente", dateLivraison: "2027-02-10" }, p2: { numero: "PO2", statut: "attente", dateLivraison: "2026-11-20" }, p3: { numero: "PO3", statut: "livre", dateLivraison: "2027-03-01" } },
  lignes: {
    a: { projetId: "f1", designation: "Turbine", poId: "p1" },        // livraison 10/02 > lancement 15/01 → après
    b: { projetId: "f1", designation: "Pompe", poId: "p2" },          // 20/11 < aujourd'hui 01/12 → retard
    c: { projetId: "f1", designation: "Vannes", statut: "besoin" },   // à commander, lancement < 45 j → pas commandée
    d: { projetId: "f1", designation: "Châssis", poId: "p3" },        // livré → ignoré
  },
};

test("achatsRisk relève les achats après le lancement, en retard ou pas commandés", () => {
  const r = achatsRisk(doc, { pj: "PJ900-1", etat: "MONTAGE", debutProd: "2027-01-15" }, "2026-12-01");
  expect(r.counts).toEqual({ retard: 1, apres: 1, nonCmd: 1 });
  expect(r.level).toBe("bad");
  expect(r.lines.map(x => x.label)).toEqual(["Pompe", "Turbine", "Vannes"]);
  expect(achatsRiskText(r)).toBe("1 livraison en retard · 1 livraison après le lancement du 15/01 · 1 ligne pas commandée");
});

test("achatsRisk : rien pour un PJ expédié, sans date ou sans achats ; « warn » avant le lancement sans retard", () => {
  expect(achatsRisk(doc, { pj: "PJ900-1", etat: "SHIPPED", debutProd: "2027-01-15" }, "2026-12-01")).toBeNull();
  expect(achatsRisk(doc, { pj: "PJ900-1", etat: "MONTAGE" }, "2026-12-01")).toBeNull();
  expect(achatsRisk(doc, { pj: "PJ901", etat: "MONTAGE", debutProd: "2027-01-15" }, "2026-12-01")).toBeNull();
  const d2 = { ...doc, lignes: { a: doc.lignes.a } };
  const r = achatsRisk(d2, { pj: "PJ900-1", etat: "MONTAGE", debutProd: "2027-01-15" }, "2026-12-01");
  expect(r).toMatchObject({ level: "warn", n: 1, last: "2027-02-10" });
  // lancement lointain : une ligne à commander ne compte pas encore
  const d3 = { ...doc, lignes: { c: doc.lignes.c } };
  expect(achatsRisk(d3, { pj: "PJ900-1", etat: "MONTAGE", debutProd: "2027-06-01" }, "2026-12-01")).toBeNull();
});
