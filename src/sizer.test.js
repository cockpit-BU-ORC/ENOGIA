import { readSizer, sizerName, putSizer, sizerChanges, sizerGaps, sizerCmp } from "./sizer";

// feuilles fictives à la forme du sizer ENOGIA (libellé en colonne C, valeur à droite, « par ORC » six colonnes plus loin)
const out = [
  [], [null, "ID", "Site - Client", "Customer :", "Client"],
  [null, null, null, "Document ID :", "PJ999-041-DC002"],
  [null, "TYP", "Product type", "ENO_100LTV3", "ORC units :", 2],
  [null, null, "Working fluid", "R1233zde"],
  [null, "EXT", null, "Tin (°C)", "Tout (°C)", "Q (t/h)", "Pth (kW)"],
  [null, null, "Hot Loop", 110, 90, 120, 2800, null, 1400],
  [null, null, "Cold Loop", 30, 42, 190, 2600],
  [null, "HEAT EXC", null, "Evaporator", "Condenser"],
  [null, null, "Inlet temperature (°C)", 45, 70], [null, null, "Outlet temperature (°C)", 100, 46],
  [null, null, "Pressure (Bar)", 9.5, 3], [null, null, "Flowrate (kg/s)", 13, 13], [null, null, "Power (kWth)", 2800, 2600],
  [null, "PUMP", "Pump Delta P", 6.5, "bar"], [null, null, "Pump electrical power", 14, "kWel", null, null, null, 7],
  [null, "TURBINE", "Pratio", 3.1], [null, null, "Recommended section (mm²)", 3300, "mm2", null, null, null, 1650],
  [null, null, "Max amount of injectors", 12], [null, null, "Number of open injectors", 8],
  [null, null, "Recommended Injector ", "Injecteur_min"], [null, null, "Recommended wheel", "ROUE100LT"],
  [null, "PERF", "Sortie réel turbine", 200, "kW", 0.0702], [null, null, "Consommation interne", 16, "kW"],
  [null, null, "Puissance de sortie net", 184, "kW", 0.0645, null, null, 92],
];
const sheets = [{ name: "Pricing Tool", rows: [["Prix", 123456]] }, { name: "Output Projet", rows: out },
  { name: "Main Inlet", rows: [[], [null, null, null, null, null, null, null, null, null, null, "Pump recommended", "CRN 20-5"]] }];

test("v835 : le sizer se lit dans « Output Projet », l'indice dans le nom du fichier", () => {
  expect(sizerName("Z:/x/PJ999-041-DC002-B-Sizer Projet.xlsm")).toMatchObject({ ref: "PJ999-041-DC002", idx: "B" });
  const r = readSizer(sheets, "PJ999-041-DC002-B-Sizer Projet.xlsm");
  expect(r.idx).toBe("B");
  expect(r.v).toMatchObject({ product: "ENO_100LTV3", units: 2, hot: { tin: 110, tout: 90, q: 120, p: 2800 }, net: 184, netOrc: 92, netPct: 6.45,
    wheel: "ROUE100LT", injector: "Injecteur_min", plugs: 4, pump: "CRN 20-5", sectionOrc: 1650, evap: { p: 9.5 } });
  expect(JSON.stringify(r)).not.toContain("123456"); // jamais les prix
  expect(readSizer([{ name: "Autre", rows: [] }]).error).toBeTruthy();
});

test("v835 : un nouvel indice garde l'ancien et dit ce qui a changé ; écarts avec le prévu", () => {
  const A = readSizer(sheets, "PJ999-041-DC002-A-Sizer.xlsm");
  const P1 = putSizer({ cfg: { x: 1 } }, A, { by: "Camille", at: "2026-11-12" });
  const B = { ...A, idx: "B", v: { ...A.v, net: 190, hot: { ...A.v.hot, tin: 115 } } };
  const P2 = putSizer(P1, B, { by: "Sam", at: "2026-12-04" });
  expect(P2.cfg).toEqual({ x: 1 });
  expect(P2.sizer.cur.idx).toBe("B");
  expect(P2.sizer.hist[0]).toMatchObject({ idx: "A", by: "Camille" });
  expect(P2.sizer.hist[0].changes).toEqual(expect.arrayContaining(["puissance nette +6 kWe", "entrée boucle chaude +5 °C"]));
  expect(putSizer(P2, B).sizer.hist.length).toBe(1); // réimport du même indice
  expect(sizerChanges(A.v, A.v)).toEqual([]);
  expect(sizerCmp("CRN 20-5", "crn20-5")).toBe("same");
  const g = sizerGaps(A.v, el => ({ roue: "W0400", bouchages: "4", pompeCycle: "CRN 20-12" })[el]);
  expect(g.map(x => x.el).sort()).toEqual(["pompeCycle", "roue"]);
});

test("v836 : le PDF du sizer se lit ligne par ligne", () => {
  const { readSizerText } = require("./sizer");
  const L = ["PJ999-041-DC002-C-Sizer 100MT Customer : Client Démarrage :", "Product type ENO_100MT ORC units : 2", "Working fluid R1233zde Regen eff : 0",
    "Tin (°C) Tout (°C) Q (t/h) Pth (kW)", "Hot Loop 176,00 173,00 230,23 1682,00 841,00 kWth", "Cold Loop 45,00 55,00 63,12 1466,12 733,06 kWth",
    "Inlet temperature (°C) 109,35 74,49 52,72 143,58", "Outlet temperature (°C) 175,66 52,72 109,35 74,49", "Pressure (Bar) 14,65 1,36 14,65 1,36",
    "Flowrate (kg/s) 6,79 6,79 6,79 6,79 3,40 kg/s", "Power (kWth) 1682,00 1466,12 0,00 0,00", "Pump Delta P 13,30 bar", "Pump electrical power 24,84 kWel", "12,42 kWel",
    "Pump flowrate 32,28 m3/h 16,14 m3/h", "Pratio 10,81", "Recommended section (mm²) 1648 mm2 824 mm²", "Max amount of injectors 11 Real section 840 mm²", "Number of open injectors 9",
    "Recommended Injector Injecteur_EDP", "Recommended wheel 0", "Sortie réel turbine 215,88 kW 12,83% Production brute", "107,94 kW", "Consommation interne 27,04 kW 12,52% du brut",
    "Puissance de sortie net 188,84 kW 11,23% Sortie net", "94,42 kW ORC 13,31 kPa", "Hot Loop 317,19 kPa"];
  const r = readSizerText(L, "sizer.pdf");
  expect(r).toMatchObject({ ref: "PJ999-041-DC002", idx: "C" });
  expect(r.v).toMatchObject({ product: "ENO_100MT", units: 2, fluid: "R1233zde", hot: { tin: 176, tout: 173, q: 230.23, p: 1682 }, cond: { tin: 74.49, p: 1.36 },
    pumpKwOrc: 12.42, section: 1648, sectionOrc: 824, maxInj: 11, openInj: 9, plugs: 2, injector: "Injecteur_EDP", wheel: "", gross: 215.88, grossPct: 12.83, net: 188.84, netPct: 11.23, netOrc: 94.42 });
  expect(readSizerText(["Bonjour"]).error).toBeTruthy();
  const { linesOf } = require("./sizerPdf");
  expect(linesOf([{ str: "Pratio", transform: [0, 0, 0, 0, 0, 100] }, { str: "3,14", transform: [0, 0, 0, 0, 0, 100], hasEOL: true }, { str: "Suite", transform: [0, 0, 0, 0, 0, 80] }])).toEqual(["Pratio 3,14", "Suite"]);
});
