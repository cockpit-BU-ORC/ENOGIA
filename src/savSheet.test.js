import { sheetHtml, sheetFilled, SHEET_FIELDS } from "./savSheet";

test("v697 : feuillet d'intervention — champs, préparation cochée, valeurs échappées", () => {
  const i = { pj: "PJ901", obj: "Remplacer la pompe", a: "2026-12-07", b: "2026-12-09", resp: "Sam", who: ["Lou"], prep: ["Réservation"], fe: { contact: "M. Martin <script>" } };
  const h = sheetHtml({ id: "INT-070", i, nom: "Papeterie du Nord", prepItems: ["Réservation", "Ordre de mission"] });
  expect(h).toContain("Feuillet d'intervention"); expect(h).toContain("07/12/2026"); expect(h).toContain("Sam, Lou");
  expect(h).toContain("☑ Réservation"); expect(h).toContain("☐ Ordre de mission");
  expect(h).toContain("M. Martin &lt;script&gt;"); expect(h).not.toContain("<script>");
  expect(sheetFilled(i)).toBe(2); // contact + travaux (repris de l'objectif)
  expect(SHEET_FIELDS.length).toBe(8);
});
