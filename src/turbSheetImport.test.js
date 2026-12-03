import { parseCsv, readCfgSheet, readPlugs, cfgSheetState, normPj } from "./turbSheetImport";

// données fictives (le vrai tableau reste hors du dépôt)
const CSV = '﻿,PJ,Nom PJ,S/N ORC,ORC,"Nb de \n Turbine/Volute",ACTUEL : Injecteur,ACTUEL : Nb bouchages,ACTUELLE : Roue,TARGET : Injecteur\n'
  + ",PJ901-1,CLIENT A,2025-001-180,180LT,2,DC048,3/12,min,Labat\n"
  + ",PJ902,CLIENT B,,100LT,1,Machine nue a date,,,\n"
  + ",PJ903,CLIENT C,,20LT,1,EDP ,3/11s,EDP,\n"
  + ",PJ904,CLIENT D,,40LT,2,,,,\n";

test("lit le tableau des configurations (colonnes par leur titre, valeurs ACTUEL)", () => {
  const L = readCfgSheet(parseCsv(CSV));
  expect(L.map(x => x.pj)).toEqual(["PJ901-1", "PJ903"]);
  expect(L[0]).toMatchObject({ inj: "DC048", bouch: 3, holes: 12, roue: "min", sn: "2025-001-180" });
  expect(L[1]).toMatchObject({ inj: "EDP", bouch: 3, holes: 11, roue: "EDP" });
  expect(readPlugs("14/22s")).toEqual({ bouch: 14, holes: 22 });
  expect(normPj("pj446-10")).toBe("PJ446-10");
  expect(normPj("SAV206")).toBe("SAV206");
});

test("ne remplit que les cases vides, signale les écarts, suit les références de Production turbines", () => {
  const it = readCfgSheet(parseCsv(CSV))[0];
  const ctx = { meta: () => ({ turbInj: "DC034" }), row: () => ({ pj: "PJ901-1" }), roues: ["Min", "Max"], injs: ["DC048", "DC034"], holes: r => (r === "DC048" ? 12 : 0) };
  const s = cfgSheetState(it, ctx);
  expect(s.patch).toEqual({ turbRoue: "Min", turbInjB: 3 });
  expect(s.doubt).toBe(true);
  expect(cfgSheetState(it, ctx, true).patch).toEqual({ turbRoue: "Min", turbInj: "DC048", turbInjB: 3 });
  const done = cfgSheetState(it, { ...ctx, meta: () => ({ turbRoue: "Min", turbInj: "DC048", turbInjB: 3 }) });
  expect(done.st).toBe("fait");
  expect(cfgSheetState(it, { ...ctx, row: () => null, holes: () => 13 }).why.join(" ")).toMatch(/pas dans le planning.*13/);
});
