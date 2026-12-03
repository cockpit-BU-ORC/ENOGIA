import { turbineOf, achatsOf } from "./pjDossier";
import { buildNeeds } from "./turbineNeeds";

test("v309 : turbine du PJ dans sa fiche", () => {
  const doc = { turbines: { a: { num: "100N1", step: "ok", roue: "R1", besoin: "pj:PJ1" } }, roues: {}, injecteurs: {}, allocs: {} };
  const rows = [{ pj: "PJ1", gamme: "180LTV3", etat: "MONTAGE", arrivee: "2026-12-01" }];
  const t = turbineOf(doc, rows, "PJ1", () => ({}), buildNeeds);
  expect(t).toBeTruthy(); expect(t.slots[0].num).toBe("100N1"); expect(t.slots[0].roue).toBe("R1");
  expect(turbineOf(doc, rows, "PJ9", () => ({}), buildNeeds)).toBeNull();
});

test("v309 : achats du PJ — lignes par statut, commandes et retards", () => {
  const doc = { projets: { f1: { id: "f1", projet: "PJ480", machine: "PJ480-1" } },
    lignes: { l1: { id: "l1", projetId: "f1", statut: "apasser" }, l2: { id: "l2", projetId: "f1", poId: "p1" }, l3: { id: "l3", projetId: "f1", poId: "p2" }, l4: { id: "l4", projetId: "zz" } },
    po: { p1: { numero: "PO1", statut: "attente", dateLivraison: "2026-11-01" }, p2: { numero: "PO2", statut: "livre", dateLivraison: "2026-10-01" } } };
  const a = achatsOf(doc, "PJ480-1", "2026-11-12");
  expect(a.lignes).toBe(3); expect(a.counts.apasser).toBe(1); expect(a.counts.attente).toBe(1); expect(a.counts.livre).toBe(1);
  expect(a.pos.length).toBe(2); expect(a.retards).toBe(1);
  expect(achatsOf(doc, "PJ999", "2026-11-12")).toBeNull();
});

test("v666 : turbines d'un PJ expédié, clos ou hors planning (validées depuis les mails)", () => {
  const doc = { turbines: { a: { num: "100N9", step: "ok", besoin: "pj:PJ2", installee: "2025-04-10", source: "mail" }, b: { num: "100N8", step: "ok", besoin: "pj:PJ7" } }, roues: {}, injecteurs: {}, allocs: {}, clos: { PJ2: { at: "x" } } };
  const rows = [{ pj: "PJ2", gamme: "180LTV3", etat: "SHIPPED", depart: "2025-04-10" }];
  const t = turbineOf(doc, rows, "PJ2", () => ({}), buildNeeds);
  expect(t.slots[0]).toMatchObject({ num: "100N9", installee: "2025-04-10" });
  expect(turbineOf(doc, rows, "PJ7", () => ({}), buildNeeds).slots[0].num).toBe("100N8"); // hors planning
});

test("v666 : injecteur et bouchages relevés dans les mails", () => {
  const doc = { turbines: { a: { num: "100N9", step: "ok", besoin: "pj:PJ7", injRef: "EDP", injB: 3 } } };
  expect(turbineOf(doc, [], "PJ7", () => ({}), buildNeeds).slots[0]).toMatchObject({ injRef: "EDP", bouches: 3 });
});

test("v666 : turbines validées avant (injDemande seul)", () => {
  const doc = { turbines: { a: { num: "100N9", step: "ok", besoin: "pj:PJ7", injDemande: "EDP · 3/11 bouchages" } } };
  expect(turbineOf(doc, [], "PJ7", () => ({}), buildNeeds).slots[0]).toMatchObject({ injRef: "EDP", bouches: 3 });
});
