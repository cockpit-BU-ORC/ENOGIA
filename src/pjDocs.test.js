import { bilanHtml, colisageHtml } from "./pjDocs";

const r = { pj: "PJ901", gamme: "180LT", arrivee: "2026-10-01", debutProd: "2026-10-05", tests: "2026-11-02", testsFin: "2026-11-06", finProd: "2026-11-10", depart: "2026-11-20", drift: 6 };
const meta = { nomProjet: "Papeterie <Nord>", pays: "France", chefProjet: "Camille Durand", numSerie: "2026-041-180" };

test("bilan : dérive, retards par cause, jours non expliqués, valeurs échappées", () => {
  const h = bilanHtml({ r, meta, today: "2026-11-21", delays: [{ type: "Retard fournisseur", days: 3, note: "armoire <b>", author: "A", date: "2026-10-20T08:00:00Z" }, { type: "NC interne", days: 1 }],
    tests: { total: 6, ok1: 5, fails: 1, pct: 83 }, verdict: { label: "Acceptée avec réserves", signed: 6, signers: 6, nok: 1, openActs: 1 }, R: { actions: [{ t: "Plaque CE", bloq: true, pole: "PROD", due: "2026-11-17", done: "" }] },
    dem: [{ st: "" }, { st: "fait" }] });
  expect(h).toContain("Papeterie &lt;Nord&gt;");
  expect(h).not.toContain("armoire <b>");
  expect(h).toContain("+6 jours");
  expect(h).toContain("retards déclarés : 4 jours (2 j non expliqués)");
  expect(h).toContain("Retard fournisseur 3 j · NC interne 1 j");
  expect(h).toContain("5 réussis du premier coup (83 %)");
  expect(h).toContain("2 demandes sur ce projet · 1 encore ouverte");
  expect(h).toContain("43, avenue de Boisbaudran, 13015 Marseille");
  expect(bilanHtml({ r: { pj: "PJ1" }, meta: {} })).toContain("Aucun retard déclaré");
});

test("liste de colisage : machine en première ligne avec les dimensions de la gamme, lignes vides, avis si non réglées", () => {
  const h = colisageHtml({ r, meta, dims: { L: "3,0 m", l: "2,2 m", H: "2,4 m", P: "5 600 kg" }, lines: 4 });
  expect(h).toContain("ORC 180LT · S/N 2026-041-180");
  expect(h).toContain("3,0 m × 2,2 m × 2,4 m");
  expect(h).toContain("5 600 kg");
  expect(h.split("<tr><td class=\"num\">").length - 1).toBe(4);
  expect(h).not.toContain("non réglés");
  expect(colisageHtml({ r, meta })).toContain("non réglés");
});
