// v592 : émojis de niveau A (titres, statuts, messages de réussite, états vides)
import { pageEmo, statusEmo, startsWithEmo, isSuccessMsg, emptyEmo } from "./emoji";
test("titres et statuts : correspondance exacte seulement", () => {
  expect(pageEmo("Tests")).toBe("⚡"); expect(pageEmo("Gantt")).toBe(""); expect(pageEmo(" SAV / MES ")).toBe("🛠️"); expect(pageEmo("Inconnue")).toBe(""); expect(pageEmo(<b />)).toBe("");
  expect(statusEmo("En cours")).toBe("⏳"); expect(statusEmo("Réussi")).toBe("✅"); expect(statusEmo("PJ901")).toBe(""); expect(statusEmo(["Fait"])).toBe("");
});
test("messages de réussite", () => {
  expect(isSuccessMsg("Fiche enregistrée")).toBe(true);
  expect(isSuccessMsg("Erreur : fiche non enregistrée")).toBe(false);
  expect(isSuccessMsg("Fiche enregistrée", "error")).toBe(false);
  expect(isSuccessMsg("Retirez d'abord les sujets")).toBe(false);
  expect(startsWithEmo("✅ Fait")).toBe(true); expect(startsWithEmo("Fait")).toBe(false);
});
test("états vides", () => {
  expect(emptyEmo({ tone: "ok" })).toBe("🎉"); expect(emptyEmo({ icon: "search" })).toBe("🔎"); expect(emptyEmo({})).toBe("📭");
});
