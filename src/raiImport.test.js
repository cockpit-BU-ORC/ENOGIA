import { readRaiSheets, applyRaiImport, xlDate, okOf, refOfFile, samePj } from "./raiImport";

// v663 : modèle Excel « PJxxx-741-RA001 » (données fictives)
const R = (n, cells) => { const a = []; Object.entries(cells).forEach(([k, v]) => { a[k.charCodeAt(0) - 65] = v; }); return [n, a]; };
const sheet = (name, list) => { const rows = []; list.forEach(([n, a]) => { rows[n - 1] = a; }); return { name, rows }; };
const SHEETS = [
  sheet("Information", [R(10, { B: "Date", C: "Nom du projet", E: "Client", G: "Gamme ORC" }), R(11, { B: 46344, C: "PJ900", E: "CLIENT TEST", G: "100LTV3" }),
    R(12, { B: "Configurtion du produit ", C: "N° de serie" }), R(13, { B: "LT-100-3-X", C: "2026-001-100" })]),
  sheet("N° de serie", [R(4, { B: "Composant", C: "N° série", H: "Validation" }), R(5, { B: "SKID" }),
    R(6, { B: "Evaporateur", C: "B400 // SN : ", H: "NOK" }), R(8, { B: "Pompe Cycle", C: "CRN15 // SN: A-1", H: "OK" }), R(10, { B: "Vanne \"Flush\"", H: "NOK" }),
    R(16, { B: "BYPASS" }), R(17, { B: "Actionneurs de vanne bypass 3 voies ORC", C: "SAL81 // SN : 1", H: "OK" }),
    R(19, { B: "ELECTRICITE" }), R(22, { B: "Drive Pompe Cycle", C: "MD520 // SN : 2", H: "OK" }), R(23, { B: "Pièce inconnue", H: "OK" })]),
  sheet("Documentation", [R(3, { B: "Categorie ", C: "Nom", H: "Validation" }), R(4, { B: "ORC", C: "Manuel utilisateur ORC", D: "PI-007-DC001", H: "OK" }),
    R(8, { B: "ORC", C: "Certificat BV/LRQA", D: "N/A", H: "NOK" }), R(9, { B: "PROCESS", C: "FAT/Protocole Report", D: "FAT-001", H: "OK" })]),
  sheet("Dossier qualité", [R(3, { B: "Categorie ", H: "Validation" }), R(9, { B: "ORC", C: "Rapport des NC Cloturées", D: "VOIR PA", H: "NOK" })]),
  sheet("inspection visuelle", [R(4, { B: "Désignation", C: "Points de vérification", H: "Validation" }), R(5, { B: "SKID" }), R(8, { B: "Propreté", C: "Poussières/Traces", H: "OK" }),
    R(14, { B: "TUYAUTERIE" }), R(15, { B: "Propreté", C: "Poussières/Corps etrangé", D: "à contrôler à la réception", H: "OK" }),
    R(30, { B: "AUXILIAIRES" }), R(31, { B: "Propreté", C: "Poussières/Traces", H: "NOK" })]),
  sheet("Plan d'actions", [R(4, { A: "N°", B: "Actions", C: "Bloquant", D: "Pôle Responsable" }), R(5, { A: 1, B: "Mettre à jour le paramètre du drive", C: "OUI", D: "SAV", E: 46344, F: 46346 }), R(6, { A: 2 })]),
  sheet("Validation", [R(6, { B: "SCCM", C: "Project Manager", D: "NOM" })]),
];

test("lecture du modèle Excel de la RAI", () => {
  const imp = readRaiSheets(SHEETS, "100LTV3", [{ sheet: "N° de serie", row: 7, idx: 0 }, { sheet: "Information", row: 0, idx: 1 }]);
  expect(imp.info).toMatchObject({ date: "2026-11-18", pj: "PJ900", gamme: "100LTV3", config: "LT-100-3-X" });
  const by = Object.fromEntries(imp.items.map(x => [x.id, x.patch]));
  expect(by["c-evap"]).toEqual({ ok: "NOK", sn: "B400" });
  expect(by["c-pcyc"]).toEqual({ ok: "OK", nm: "CRN15", sn: "A-1" }); // v672 : désignation et S/N séparés
  expect(by["c-flush"]).toEqual({ ok: "NOK" });
  expect(by["c-bpact"].ok).toBe("OK");
  expect([by["c-dpc"].nm, by["c-dpc"].sn]).toEqual(["MD520", "2"]); // groupe Électricité : pas la pompe cycle du skid
  expect(by["d-manuel"]).toEqual({ ok: "OK", loc: "PI-007-DC001" });
  expect(by["d-certif"]).toEqual({ ok: "NOK" }); // N/A n'est pas un emplacement
  expect(by["d-fat"].ok).toBe("OK");
  expect(by["q-nc"]).toEqual({ ok: "NOK", loc: "VOIR PA" });
  expect(by["v-propre"].ok).toBe("OK"); expect(by["v-tpropre"]).toEqual({ ok: "OK", c: "à contrôler à la réception" }); expect(by["v-apropre"].ok).toBe("NOK");
  expect(imp.unmatched.map(u => u.text)).toEqual(["Pièce inconnue"]);
  expect(imp.actions).toEqual([{ t: "Mettre à jour le paramètre du drive", bloq: true, pole: "SAV/MES", at: "2026-11-18", done: "2026-11-20" }]);
  expect(imp.photos).toEqual([{ idx: 0, ref: "c-pcyc", shot: "Plaque · Pompe cycle" }]); // le bandeau de la feuille Information est ignoré
});

test("fusion : seulement ce qui est vide, actions sans doublon ; « remplacer » écrase", () => {
  const imp = readRaiSheets(SHEETS, "100LTV3");
  const R0 = { rows: { "c-evap": { ok: "OK", by: "x", at: "t" } }, actions: [{ id: "a1", t: "Mettre à jour le paramètre du drive" }] };
  const a = applyRaiImport(R0, imp, { by: "Moi", ref: "PJ900-741-RA001-A", at: "2026-12-03T10:00:00Z" });
  expect(a.next.rows["c-evap"].ok).toBe("OK"); expect(a.next.rows["c-evap"].sn).toBe("B400");
  expect(a.actions).toBe(0); expect(a.next.ref).toBe("PJ900-741-RA001-A"); expect(a.next.config).toBe("LT-100-3-X");
  const b = applyRaiImport(R0, imp, { by: "Moi", overwrite: true });
  expect(b.next.rows["c-evap"].ok).toBe("NOK");
});

test("petits outils", () => {
  expect(xlDate(46344)).toBe("2026-11-18"); expect(xlDate("03/12/2026")).toBe("2026-12-03"); expect(xlDate("")).toBe("");
  expect([okOf("OK"), okOf(" nok "), okOf("N/A"), okOf("?")]).toEqual(["OK", "NOK", "SO", ""]);
  expect(refOfFile("PJ456-741-RA001-A-Rapport d'acceptation interne.xlsx")).toBe("PJ456-741-RA001-A");
  expect(samePj("PJ456", "PJ456-2")).toBe(true); expect(samePj("PJ456", "PJ457")).toBe(false);
});

test("v664 : point rangé dans un autre groupe, NOK + N/A = sans objet, « RAS » ignoré", () => {
  const imp = readRaiSheets([
    sheet("inspection visuelle", [R(4, { B: "Désignation", H: "Validation" }), R(5, { B: "SKID" }), R(13, { B: "Traits de serrage cycle ORC", C: "Présence", H: "OK" }),
      R(28, { B: "AUXILIAIRES" }), R(29, { B: "Vannes de purge", C: "Bouchons", D: "N/A", H: "NOK" })]),
    sheet("Plan d'actions", [R(4, { B: "Actions" }), R(5, { B: "RAS" })]),
  ], "20LTV3");
  const by = Object.fromEntries(imp.items.map(x => [x.id, x.patch]));
  expect(by["v-serrage"]).toEqual({ ok: "OK" });
  expect(by["v-apurge"]).toEqual({ ok: "SO" });
  expect(imp.actions).toEqual([]);
});
