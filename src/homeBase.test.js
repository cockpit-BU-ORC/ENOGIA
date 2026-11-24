import { homeBase } from "./profiles";

test("v561 : un rôle créé dans Personnes et accès part de l'accueil du rôle le plus proche", () => {
  expect(homeBase("chefdeprojetepc")).toBe("cdp");
  expect(homeBase("cdp")).toBe("cdp");
  expect(homeBase("responsabletests")).toBe("resptest");
  expect(homeBase("technicienmes")).toBe("sav");
  expect(homeBase("comptable")).toBe("daf");
  expect(homeBase("qualite")).toBe("autre");
  expect(homeBase("moi")).toBe("moi");
});

test("v562 : un rôle intégré supprimé dans Personnes et accès ne revient pas", () => {
  const { rolesOf } = require("./access");
  const doc = { roles: [{ id: "direction", name: "Direction" }, { id: "chefdeprojetepc", name: "Chef de projet EPC" }, { id: "autre", name: "Autres personnes" }], removed: ["atelier"] };
  const ids = rolesOf(doc).map(r => r[0]);
  expect(ids).not.toContain("atelier");
  expect(ids).toContain("chefdeprojetepc");
  expect(ids).toContain("daf"); // un rôle intégré jamais supprimé est toujours rajouté
});
