import { homeModel, colOf, gammeImg, lateAchat } from "./passportHome";

const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const data = [
  { pj: "PJ901", etat: "TESTS", gamme: "180LT", depart: day(5), arrivee: day(-60) },
  { pj: "PJ902", etat: "NOT ORDERED", gamme: "40", arrivee: day(4), depart: day(90) },
  { pj: "PJ903", etat: "SHIPPED", gamme: "100", depart: day(-20) },
  { pj: "PJXXX", etat: "TESTS" }, { pj: "PJ904", etat: "SLOT_LIBRE" },
];
const doc = { pass: { PJ901: { closed: { appro: { by: "x", at: "2026-12-01" }, design: { by: "x", at: "2026-12-01" } } } } };

test("v673 : l'accueil compte les machines, les étapes clôturées et ce qui est à traiter", () => {
  const M = homeModel({ data, old: [{ pj: "SAV12", legacy: true, nomProjet: "Client" }], doc, achatsDoc: null });
  expect(M.k).toMatchObject({ open: 2, ship: 1, old: 1, closed: 2, steps: 16, launched: 0 });
  expect(M.total).toBe(4);
  const t = M.todo.map(x => x.key);
  expect(t).toContain("rai:PJ901"); // départ à J-5, RAI pas acceptée
  expect(t).toContain("fab:PJ902"); // arrivée à J-4, fiche de lancement de fab pas lancée
  expect(M.todo.find(x => x.key === "rai:PJ901").t).toBe("bad");
  expect(M.cols.tests.map(r => r.pj)).toEqual(["PJ901"]);
  expect(M.cols.old.map(r => r.pj)).toEqual(["SAV12"]);
  expect(M.featured[0].r.pj).toBe("PJ901");
});
test("v673 : colonnes, images et achats en retard", () => {
  expect(colOf({ etat: "MONTAGE" })).toBe("fab");
  expect(colOf({ etat: "PACKAGING" })).toBe("depart");
  expect(colOf({ legacy: true })).toBe("old");
  expect([gammeImg("20LTV3"), gammeImg("180LT"), gammeImg("1000"), gammeImg("")]).toEqual(["10", "180", "1mw", ""]);
  const a = { projets: { f: { id: "f", machine: "PJ901" } }, lignes: { l: { projetId: "f", poId: "p" } }, po: { p: { statut: "commande", dateLivraison: "2026-01-01" } } };
  expect(lateAchat(a, "PJ901", "2026-02-01")).toBe(true);
  expect(lateAchat(a, "PJ902", "2026-02-01")).toBe(false);
});
