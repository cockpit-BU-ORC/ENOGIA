import { dateWords } from "./dateWords";
test("date en mots, année seulement hors année en cours", () => {
  const y = new Date().getFullYear();
  expect(dateWords(y + "-12-29")).toBe(new Date(y, 11, 29, 12).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }));
  expect(dateWords("2019-03-04")).toMatch(/2019/);
  expect(dateWords("")).toBe("—");
  expect(dateWords(null, "")).toBe("");
  expect(dateWords("pas une date")).toBe("—");
});
