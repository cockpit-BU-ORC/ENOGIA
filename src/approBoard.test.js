import { approBoard, approLines } from "./approBoard";

const DOC = {
  projets: { f1: { id: "f1", projet: "PJ903", machine: "PJ903-1" }, f2: { id: "f2", projet: "PJ903", machine: "PJ903-2" } },
  po: { o1: { numero: "PO1", statut: "livre", dateLivraison: "2026-11-20" }, o2: { numero: "PO2", statut: "attente", dateLivraison: "2026-12-01" },
    o3: { numero: "PO3", statut: "envoyee", dateLivraison: "2027-01-10" }, o4: { numero: "PO4", statut: "livre", annule: true } },
  lignes: {
    l1: { projetId: "f1", famille: "SKID", designation: "Évaporateur AC1000", poId: "o1" },
    l2: { projetId: "f1", famille: "SKID", designation: "Condenseur", poId: "o2" },
    l3: { projetId: "f1", famille: "ARMOIRE", designation: "Armoire électrique", poId: "o3" },
    l4: { projetId: "f1", famille: "ARMOIRE", designation: "Câbles", poId: "o4" },
    l5: { projetId: "f1", designation: "Divers" },
    l6: { projetId: "f2", famille: "SKID", designation: "Évaporateur", poId: "o1" },
  },
};
const ELS = [{ id: "evaporateur", label: "Évaporateur", achat: true, scope: "SKID" }, { id: "condenseur", label: "Condenseur", achat: true, scope: "SKID" },
  { id: "reservoir", label: "Réservoir", achat: true, scope: "SKID" }, { id: "afe", label: "AFE", achat: true, scope: "AFE" }, { id: "app", label: "Application" }];

test("v688 : lignes d'achat d'une machine, statut par le PO (un PO annulé ne compte pas)", () => {
  const A = approLines(DOC, "PJ903-1", "2026-12-04");
  expect(A.lines).toHaveLength(5);
  expect(A.lines.find(x => x.id === "l4").st).toBe("apasser");
  expect(A.lines.find(x => x.id === "l2").late).toBe(true);
  expect(approLines(DOC, "PJ999", "2026-12-04")).toBeNull();
});

test("v688 : avancement des achats — barre, familles, gros composants, commandes", () => {
  const B = approBoard(DOC, "PJ903-1", ELS, () => "", "2026-12-04");
  expect(B.tot).toMatchObject({ n: 5, livre: 1, attente: 1, envoyee: 1, apasser: 2 });
  expect(B.pct).toBe(20);
  expect(B.retards).toBe(1);
  expect(B.fams.map(f => f.k)).toEqual(["ARMOIRE", "SKID", "SANS FAMILLE"]);
  expect(B.fams.find(f => f.k === "SKID")).toMatchObject({ n: 2, livre: 1, stage: "attente", late: 1 });
  const c = Object.fromEntries(B.comps.map(x => [x.id, x]));
  expect(c.evaporateur).toMatchObject({ stage: "livre", byScope: false, date: "2026-11-20" });
  expect(c.condenseur).toMatchObject({ stage: "attente", late: true });
  expect(c.reservoir).toMatchObject({ byScope: true, n: 2 }); // pas de ligne à son nom : tout le scope
  expect(c.afe).toBeUndefined();                                 // aucune ligne dans son scope
  expect(B.pos[0]).toMatchObject({ numero: "PO2", retard: true });
});
