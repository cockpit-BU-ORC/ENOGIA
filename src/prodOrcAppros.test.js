import { approsByPj } from "./prodOrcAppros";

test("v630 : lignes d'achat par machine, délai de l'article sinon du fournisseur, PO et livraison", () => {
  const doc = {
    fournisseurs: { f1: { nom: "Alfa", ltJ: 60 }, f2: { nom: "Würth", ltJ: 5 } },
    composants: { c1: { ref: "E100", version: "A", designation: "Échangeur", fournisseurId: "f1", delaiJ: "" }, c2: { ref: "E200", designation: "Variateur", fournisseurId: "f2", delaiJ: 84 } },
    projets: { p1: { machine: "PJ901-1" } },
    po: { o1: { numero: "PO 1", statut: "livre", dateLivraison: "2026-11-18T00:00:00Z" } },
    lignes: { l1: { projetId: "p1", ref: "E100-A", poId: "o1" }, l2: { projetId: "p1", ref: "E200" }, l3: { pj: "pj902", ref: "X" } },
  };
  const A = approsByPj(doc);
  expect(A["PJ901-1"]).toEqual([
    { des: "Échangeur", ref: "E100-A", four: "Alfa", lt: 60, po: "PO 1", livraison: "2026-11-18", statut: "livre", besoin: "" },
    { des: "Variateur", ref: "E200", four: "Würth", lt: 84, po: "", livraison: "", statut: "apasser", besoin: "" }]);
  expect(A.PJ902[0].des).toBe("X");
  expect(approsByPj(null)).toEqual({});
});
