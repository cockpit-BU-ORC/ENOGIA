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
