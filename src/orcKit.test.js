// v585 : l'outillage du kit Production ORC (scripts/orc-kit-lib.js, scripts/orc-import.js) reste réversible et les fichiers du site passent ses contrôles
const L = require("../scripts/orc-kit-lib");
const { checkFile, checkBody } = require("../scripts/orc-import");

test("v585 : kit Production ORC — aller-retour exact et fichiers acceptés par l'import", () => {
  const site = L.readSite(), known = new Set(Object.keys(site.files));
  Object.entries(site.files).forEach(([f, t]) => { expect(L.fromKit(L.toKit(t, f).text)).toBe(t); expect(checkFile(f, t, known)).toEqual([]); });
  expect(checkBody(site.body)).toEqual([]);
  expect(checkFile("x.js", "export const a = () => window.alert(1);\n", known).join()).toMatch(/navigateur/);
  expect(checkFile("x.js", "export const a = () => <span>\"</span>;\nexport const b = () => fetch(\"y\");\n", known).join()).toMatch(/appel extérieur/);
  expect(checkFile("x.js", "export const a = orcApi => orcApi.importDocs();\n", known).join()).toMatch(/orcApi/);
  expect(checkFile("x.js", "import { x } from \"../prodOrcSafe\";\nexport const a = 1;\n", known).join()).toMatch(/import refusé/);
});
