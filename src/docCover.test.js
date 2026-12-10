// v800 : couleur et puissance d'une gamme pour la couverture des documents de tests
import { gammeColorOf, powerOf } from "./components/DocCover";
import { GAMME_COLORS } from "./pjMeta";
test("gammeColorOf : nom exact, préfixe, sinon même puissance", () => {
  expect(gammeColorOf("100MT")).toBe(GAMME_COLORS["100MT"]);
  expect(gammeColorOf("180LTV3")).toBe(GAMME_COLORS["180LTV3"]);
  expect(gammeColorOf("20LTV2")).toBe(GAMME_COLORS["20LTV3"]);
  expect(gammeColorOf("")).toBe("");
  expect(powerOf("100MT")).toBe(100); expect(powerOf("CONTENEUR")).toBe(0);
});
