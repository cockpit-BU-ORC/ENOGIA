import { betaCopyPlan, fallbackIds } from "./betaCopy";

test("v431 : la copie vers la bêta prend tous les documents de production et retire les restes de la bêta", () => {
  const p = betaCopyPlan(["current", "plan", "testsign_PJ431", "knownUsers", "transports", "cashinWeekly", "backup_12", "beta_current", "beta_vieux", "beta_backup_3"]);
  expect(p.copy).toEqual(["current", "plan", "testsign_PJ431"]);
  expect(p.remove).toEqual(["beta_vieux"]);
});

test("v431 : repli sans liste = noms connus, documents ajoutés depuis et signatures par PJ", () => {
  const ids = fallbackIds(["current"], [{ pj: "PJ431" }, {}]);
  expect(ids).toEqual(expect.arrayContaining(["current", "plan", "savSkills", "testsign_PJ431"]));
});

test("v598 : la liste de secours contient le CoTech et les pages récentes ; copie de Production ORC", () => {
  const { fallbackIds, orcCopyPlan } = require("./betaCopy");
  const ids = fallbackIds(["current"], [{ pj: "PJ901" }]);
  ["cotech", "livrables", "retours", "prodAtelier", "testsign_PJ901"].forEach(x => expect(ids).toContain(x));
  expect(orcCopyPlan(["a", "b"], ["b", "c"])).toEqual({ copy: ["a", "b"], remove: ["c"] });
});
