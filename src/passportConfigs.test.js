import { configColumns, configRows, distribution } from "./passportConfigs";

describe("Configurations des PJ (v547)", () => {
  const doc = {
    standards: { "180MT": { roue: "R-MT11", injecteur: "INJ-7" } },
    components: [{ id: "ech", label: "Échangeur", refs: { "180MT": "Alfa" } }, { id: "po", label: "Achat", kind: "achat" }],
    launch: {
      PJ1: { elec: { tension: "400 V" }, inj: { roue: "R-MT11", injecteur: "INJ-7", plugs: [true, true] }, comps: { ech: "Alfa 12" } },
      PJ2: { elec: { tension: "415 V" }, inj: { roue: "R-MT9" }, comps: { ech: "Kelvion" } },
    },
  };
  const rows = [{ pj: "PJ1", gamme: "180MTV3", etat: "MONTAGE" }, { pj: "PJ2", gamme: "180MTV3", etat: "TESTS" }, { pj: "PJ3", gamme: "180MTV3", etat: "NOT ORDERED" }, { pj: "S", etat: "SLOT_LIBRE" }];
  test("colonnes : électrique, turbine, composants (hors achats), logiciel", () => {
    const ks = configColumns(doc).map(c => c.k);
    ["m_tension", "m_roue", "m_injecteur", "m_bouchages", "m_pompeCycle", "m_vprop", "c_ech", "m_software", "fab"].forEach(k => expect(ks).toContain(k)); expect(ks).not.toContain("c_po");
  });
  test("v632 : fiche de lancement de fab = nécessaire ; un choix différent de la référence est un choix propre, pas un écart", () => {
    const L = configRows(rows, doc);
    expect(L.map(x => x.r.pj)).toEqual(["PJ1", "PJ2", "PJ3"]);
    expect(L[0].offs).toBe(0);
    expect(L[1].cells.m_roue.st).toMatchObject({ need: "R-MT9", needSrc: "fab", ref: "", own: false }); // pas de référence turbine par gamme (V415)
    expect(L[1].cells.c_ech.st).toMatchObject({ need: "Kelvion", ref: "Alfa", own: true, state: "ok" }); expect(L[1].offs).toBe(0);
    expect(L[0].cells.m_bouchages.v).toBe("2"); expect(L[0].cells.m_tension.st.needSrc).toBe("fab");
    expect(L[2].filled).toBe(0);
  });
  test("répartition", () => {
    const d = distribution(configRows(rows, doc), "m_tension");
    expect(d.values).toEqual([["400 V", 1], ["415 V", 1]]); expect(d.empty).toBe(1);
  });
});

test("v620 : configuration machine par familles (réel, voulu, fiche de fab, référence)", () => {
  const doc = {
    standards: { "180LT": { volute: "100-V2", elecPuissance: "Inovance" } },
    launch: { PJ1: { comps: { choke: "0,1 mH" } } },
    pass: { PJ1: { cfg: { volute: "100-V1" }, real: { connecteurs: { v: "WAGO" } } } },
  };
  const cols = configColumns(doc), ks = cols.map(c => c.k);
  ["m_volute", "m_jacket", "m_elecPuissance", "m_schaffner", "m_connecteurs", "m_flexibleLub", "m_aerotherme", "m_pompeLub", "m_mitrFluide", "m_mitrEau"].forEach(k => expect(ks).toContain(k));
  expect(ks).not.toContain("c_choke"); // le choke de la fiche de fab est repris dans sa famille
  const [x] = configRows([{ pj: "PJ1", gamme: "180LTV3", etat: "MONTAGE" }], doc, cols);
  // v633 : une configuration voulue différente de la référence est un choix propre, pas un écart
  expect(x.cells.m_volute).toMatchObject({ v: "100-V1", off: false }); expect(x.cells.m_volute.st).toMatchObject({ need: "100-V1", needSrc: "cfg", own: true, state: "ok" });
  expect(x.cells.m_elecPuissance).toMatchObject({ v: "Inovance", off: false }); expect(x.cells.m_elecPuissance.st).toMatchObject({ needSrc: "ref", actSet: false, state: "ok" });
  expect(x.cells.m_connecteurs.v).toBe("WAGO");
  expect(x.cells.m_choke.v).toBe("0,1 mH");
  expect(cols.find(c => c.k === "m_volute").fam).toBe("Turbine et volute");
});

test("v633 : installé = nécessaire par défaut ; « pas le bon composant » crée l'écart, « modification faite » le résout", () => {
  const base = { standards: { "180LT": { volute: "100-V2" } }, pass: {} };
  const st = doc => configRows([{ pj: "PJ1", gamme: "180LTV3", etat: "MONTAGE" }], doc, configColumns(doc))[0].cells.m_volute.st;
  expect(st(base)).toMatchObject({ need: "100-V2", act: "100-V2", actSet: false, state: "ok" });
  const wrong = { ...base, pass: { PJ1: { real: { volute: { v: "100-V1", src: "Passeport" } } } } };
  expect(st(wrong)).toMatchObject({ need: "100-V2", act: "100-V1", actSet: true, state: "diff" });
  const fixed = { ...base, pass: { PJ1: { real: { volute: { v: "100-v2" } } } } };
  expect(st(fixed).state).toBe("ok");
  expect(st({ standards: {}, pass: {} }).state).toBe("undef");
});
