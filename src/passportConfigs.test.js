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

test("v641 : les infos du reste du passeport (Turbines, SAV, Achats) remplissent la configuration", () => {
  const { machineState, liveOfPj, YES_NO, machineColumns } = require("./passportConfigs");
  const x = { doc: { pass: {} }, pj: "PJ1" };
  // rien d'autre : le nécessaire vient de la page qui sait (turbines), installé = même valeur
  expect(machineState(x, "roue", {}, { fab: "", ref: "", live: { act: { v: "W0400", src: "Turbines" } } })).toMatchObject({ need: "W0400", needSrc: "live", act: "W0400", state: "ok", actSrc: "Turbines" });
  // la fiche de lancement de fab dit autre chose que la turbine montée : à modifier
  expect(machineState(x, "roue", {}, { fab: "W0350", ref: "", live: { act: { v: "W0400", src: "Turbines" } } })).toMatchObject({ need: "W0350", act: "W0400", state: "diff" });
  // un article commandé ne sert qu'à remplir un nécessaire vide
  expect(machineState(x, "pompeCycle", {}, { fab: "CNP 32", ref: "", live: { fill: { v: "E1234", src: "Achats" } } })).toMatchObject({ need: "CNP 32", state: "ok" });
  expect(machineState(x, "pompeCycle", {}, { fab: "", ref: "", live: { fill: { v: "E1234", src: "Achats" } } })).toMatchObject({ need: "E1234", needSrc: "live", actSet: false });
  const lv = liveOfPj({ turb: { slots: [{ allouee: true, num: "T1", roue: "W0400", inj: "I0350 · 2 bouchages" }] }, sav: { pompeCycle: { v: "CNP 40", sav: true, src: "SAV · I1" } }, scopes: {}, doc: {} });
  expect(lv.roue.act.v).toBe("W0400"); expect(lv.injecteur.act.v).toBe("I0350"); expect(lv.bouchages.act.v).toBe("2"); expect(lv.pompeCycle.act.v).toBe("CNP 40");
  expect(YES_NO.has("mitrEau")).toBe(true);
  expect(machineColumns({}).find(c => c.el === "mitrEau").opts).toEqual(["Oui", "Non"]);
});

test("v642 : lier les machines d'un projet (même configuration) et tranches des expédiées", () => {
  const { linkPlan, linksOf } = require("./passportConfigs");
  const doc = { pass: { "PJ461-1": { cfg: { roue: "W1" } }, "PJ461-2": { cfg: { volute: "V2" } }, "PJ461-3": {} } };
  const W = linkPlan(doc, "PJ461-1", "PJ461-2", true), P = Object.fromEntries(W.map(([p, x]) => [p, x]));
  expect(P["PJ461-1"].links).toEqual(["PJ461-2"]); expect(P["PJ461-2"].links).toEqual(["PJ461-1"]);
  expect(P["PJ461-2"].cfg).toEqual({ volute: "V2", roue: "W1" }); // reprend la configuration voulue de PJ461-1
  const doc2 = { pass: { ...doc.pass, ...P } };
  const W2 = Object.fromEntries(linkPlan(doc2, "PJ461-3", "PJ461-1", true).map(([p, x]) => [p, x])); // le groupe s'agrandit
  expect(W2["PJ461-2"].links.sort()).toEqual(["PJ461-1", "PJ461-3"]);
  const doc3 = { pass: { ...doc2.pass, ...W2 } };
  const W3 = Object.fromEntries(linkPlan(doc3, "PJ461-1", "PJ461-3", false).map(([p, x]) => [p, x]));
  expect(W3["PJ461-3"].links).toEqual([]); expect(W3["PJ461-1"].links).toEqual(["PJ461-2"]);
  expect(linksOf(doc3, "PJ461-2").sort()).toEqual(["PJ461-1", "PJ461-3"]);
  const { shipBucket } = require("./components/PassportConfigs");
  expect([shipBucket("PJ061"), shipBucket("PJ214"), shipBucket("PJ461-Y34"), shipBucket("SAV12")]).toEqual(["s0", "s200", "s400", "s-"]);
  // v781 : PJ337 et PJ446 ont leur propre tranche
  expect([shipBucket("PJ337-1"), shipBucket("PJ337-40"), shipBucket("PJ446-12"), shipBucket("PJ338"), shipBucket("PJ447")]).toEqual(["s337", "s337", "s446", "s300", "s400"]);
});

test("v643 : la configuration écrit dans la fiche de lancement de fab ; armoire supplémentaire (EPC)", () => {
  const { needWrites, fabPathOf, machineColumns, configRows } = require("./passportConfigs");
  expect(fabPathOf({}, "tension")).toBe("elec.tension"); expect(fabPathOf({}, "tensionSup")).toBe("elecSup.tension");
  expect(fabPathOf({}, "roue")).toBe(""); // v667 : la roue se règle dans Turbines expect(fabPathOf({}, "volute")).toBe("");
  const doc = { pass: { PJ1: { cfg: { tension: "690 V", volute: "V1" } } }, launch: { PJ1: { elec: { tension: "415 V" } } } };
  const cols = machineColumns(doc), cT = cols.find(c => c.el === "tension"), cV = cols.find(c => c.el === "volute");
  // la fiche fait foi pour ses champs (l'ancienne configuration voulue ne masque plus la fiche)
  const row = configRows([{ pj: "PJ1", gamme: "" }], doc, cols)[0];
  expect(row.cells[cT.k].st.need).toBe("415 V");
  const w = needWrites(doc, "PJ1", "", cT, "400 V", "moi");
  expect(w.L.elec.tension).toBe("400 V"); expect((w.P.cfg || {}).tension).toBeUndefined();
  const w2 = needWrites(doc, "PJ1", "", cV, "V2", "moi");
  expect(w2.L).toBeNull(); expect(w2.P.cfg.volute).toBe("V2");
  // armoire supplémentaire : sans objet, sauf armoire sup. = Oui (ou projet EPC)
  const cS = cols.find(c => c.el === "tensionSup");
  expect(configRows([{ pj: "PJ1", gamme: "" }], doc, cols)[0].cells[cS.k].st.state).toBe("na");
  const doc2 = { ...doc, launch: { PJ1: { design: { armoireSup: "Oui" }, elecSup: { tension: "480 V" } } } };
  expect(configRows([{ pj: "PJ1", gamme: "" }], doc2, cols)[0].cells[cS.k].st.need).toBe("480 V");
});

test("v644 : catégories et réponses réglables (Réglages du passeport)", () => {
  const { familiesOf, machineColumns, answersOf, configColumns } = require("./passportConfigs");
  expect(familiesOf({}).map(f => f.id)).toEqual(["elec", "turb", "pow", "ctl", "hyd", "lub", "cool", "comp", "soft"]);
  const doc = { machineFamilies: [{ id: "elec", l: "Électricité", ids: ["tension", "volute"] }, { id: "fx", l: "Châssis", ids: ["xPeint"] }, { id: "soft", l: "Logiciel", ids: ["software"] }],
    elements: [{ id: "xPeint", label: "Peinture", opts: ["RAL 7035"] }], cfgLabels: { tension: "Tension armoire" } };
  const cols = machineColumns(doc);
  expect(cols.filter(c => c.fid === "elec").map(c => c.el)).toEqual(["tension", "volute"]);
  expect(cols.find(c => c.el === "tension").l).toBe("Tension armoire");
  expect(cols.find(c => c.el === "xPeint")).toMatchObject({ fam: "Châssis", opts: ["RAL 7035"] });
  expect(cols.some(c => c.fid === "comp")).toBe(true); // composants de la fiche hors catégorie → « Composants »
  const cc = configColumns(doc); expect(cc[cc.findIndex(c => c.k === "fab") - 1].fid).toBe("soft");
  expect(answersOf({}, "tension").kind).toBe("elec"); expect(answersOf({}, "tensionSup").key).toBe("tension");
  expect(answersOf({}, "roue").kind).toBe("turb"); expect(answersOf({}, "pompeCycle")).toMatchObject({ kind: "comp", key: "pompe" });
  expect(answersOf({}, "volute").kind).toBe("elem");
});

test("v671 : roue, injecteur, bouchages réglés depuis la configuration = prévu de Turbines + fiche de lancement de fab si lancée", () => {
  const { needWrites, machineColumns } = require("./passportConfigs");
  const doc = { pass: {}, launch: { PJ1: { design: { software: "S1" } } } };
  const cols = machineColumns(doc), cR = cols.find(c => c.el === "roue"), cB = cols.find(c => c.el === "bouchages");
  const w = needWrites(doc, "PJ1", "", cR, "MT EDP", "moi");
  expect(w.M).toEqual({ turbRoue: "MT EDP" });
  expect(w.L.inj.roue).toBe("MT EDP"); // fiche déjà lancée : recopiée
  const wb = needWrites(doc, "PJ1", "", cB, "3", "moi");
  expect(wb.M).toEqual({ turbInjB: 3 });
  expect(wb.L.inj.plugs.filter(Boolean)).toHaveLength(3);
  const w2 = needWrites(doc, "PJ2", "", cR, "MT EDP", "moi"); // pas de fiche : seulement le prévu
  expect(w2.L).toBeNull(); expect(w2.M).toEqual({ turbRoue: "MT EDP" });
});

test("v694 : désignations de la RAI, armoire supplémentaire à droite, turbine pas encore montée", () => {
  const { raiNamesOf, machineColumns, configColumns, machineState } = require("./passportConfigs");
  const { hasArmoireSup } = require("./launchFab");
  const doc = { standards: {}, pass: { PJ1: { cfg: { pompeCycle: "CNP 32" }, real: { volute: { v: "100-V2", src: "Configurations" } } } } };
  const n = raiNamesOf(doc, "PJ1", "180 MT", { roue: { act: { v: "W0400", src: "Turbines" } }, condenseur: { fill: { v: "CD-55", src: "Achats · PO1" } } });
  expect(n.pompeCycle.v).toBe("CNP 32");
  expect(n.volute).toMatchObject({ v: "100-V2" });
  expect(n.turbines.v).toBe("roue W0400");
  // l'armoire supplémentaire : en dernier, et un « Non » écrit l'emporte sur le projet EPC
  const cols = machineColumns({}), last = cols.slice(-3);
  expect(last.every(c => c.sup && c.fid === "sup")).toBe(true);
  expect(configColumns({}).slice(-3).every(c => c.sup)).toBe(true);
  expect(hasArmoireSup({ design: { armoireSup: "Non" } }, true)).toBe(false);
  expect(hasArmoireSup({}, true)).toBe(true);
  expect(hasArmoireSup({ design: { armoireSup: "Oui" } }, false)).toBe(true);
  // roue prévue mais pas encore montée par la page Turbines
  const x = { doc: { pass: {} }, pj: "PJ1" };
  expect(machineState(x, "roue", {}, { fab: "W0400", ref: "", track: true, live: {} })).toMatchObject({ state: "ok", wait: true });
  expect(machineState(x, "roue", {}, { fab: "W0400", ref: "", track: true, live: { act: { v: "W0400", src: "Turbines" } } })).toMatchObject({ state: "ok", wait: false });
});

test("v695 : composants ajoutés ou retirés par machine", () => {
  const { addedId, addedOf, addElement, setOff, machineColumns, configRows } = require("./passportConfigs");
  expect(addedId("Pompe de relevage é")).toBe("x_pompe_de_relevage_e");
  let doc = { standards: {}, pass: {} };
  doc = { ...doc, pass: { PJ1: addElement(doc, "PJ1", "Pompe de relevage", "hyd") } };
  expect(addedOf(doc)).toEqual([{ id: "x_pompe_de_relevage", l: "Pompe de relevage", f: "hyd" }]);
  const col = machineColumns(doc).find(c => c.el === "x_pompe_de_relevage");
  expect(col).toMatchObject({ fid: "hyd", added: true });
  doc = { ...doc, pass: { ...doc.pass, PJ1: setOff(doc, "PJ1", "pompeCycle", true) } };
  const rows = configRows([{ pj: "PJ1", gamme: "180 MT" }, { pj: "PJ2", gamme: "180 MT" }], doc);
  const cell = (pj, k) => rows.find(x => x.r.pj === pj).cells[k].st;
  expect(cell("PJ1", col.k).state).toBe("undef");            // ajouté, rien de prévu encore
  expect(cell("PJ2", col.k)).toMatchObject({ state: "na", why: "absent" }); // grisé sur l'autre machine
  const pc = machineColumns(doc).find(c => c.el === "pompeCycle");
  expect(cell("PJ1", pc.k)).toMatchObject({ state: "na", why: "off" });
  expect(cell("PJ2", pc.k).state).not.toBe("na");
  // remettre, et retirer un élément ajouté le rend absent
  expect(setOff(doc, "PJ1", "pompeCycle", false).off).toEqual({});
  expect(setOff(doc, "PJ1", "x_pompe_de_relevage", true).add).toEqual({});
});

// v797 : nom du composant pris dans la désignation Achats (jamais le code article) ; N/A seul mot
test("compName : réponse connue contenue dans la désignation, sinon la désignation", () => {
  const { compName, isNa, naWord } = require("./passportConfigs");
  expect(compName(["POMPE CYCLE GRUNDFOS CRN 45-3 A-F-A-E"], ["CRN45-2", "CRN45-3", "CRN45"])).toBe("CRN45-3");
  expect(compName(["Variateur MD520"], [])).toBe("Variateur MD520");
  expect(compName([], ["CRN45-3"])).toBe("");
  expect(isNa("Non requis")).toBe(true); expect(isNa("n/a")).toBe(true); expect(isNa("Non")).toBe(false);
  expect(naWord("Non requis")).toBe("N/A");
});
test("achatScopes garde la désignation de l'article", () => {
  const { achatScopes } = require("./passport");
  const doc = { projets: { f: { id: "f", machine: "PJ1" } }, composants: { a: { ref: "E01234", designation: "Pompe CRN45-3", famille: "POMPE" } }, lignes: { l: { projetId: "f", composantId: "a" } }, po: {} };
  const s = achatScopes(doc, "PJ1", "2026-12-10");
  expect(s.POMPE.refs).toEqual(["E01234"]); expect(s.POMPE.names).toEqual(["Pompe CRN45-3"]);
});

test("v846 : le PLC se range dans Contrôle-commande, aussi avec des catégories déjà enregistrées", () => {
  const { familiesOf, machineColumns } = require("./passportConfigs");
  expect(familiesOf({}).find(f => f.id === "ctl").ids).toContain("plc");
  const saved = { machineFamilies: [{ id: "ctl", l: "Contrôle", ids: ["connecteurs"] }, { id: "elec", l: "Électrique", ids: ["tension"] }] };
  expect(familiesOf(saved).find(f => f.id === "ctl").ids).toEqual(["plc", "connecteurs"]);
  expect(machineColumns(saved).some(c => c.el === "plc")).toBe(true);
  const moved = { machineFamilies: [{ id: "ctl", l: "Contrôle", ids: ["connecteurs"] }, { id: "elec", l: "Électrique", ids: ["plc"] }] };
  expect(familiesOf(moved).find(f => f.id === "ctl").ids).toEqual(["connecteurs"]);
});
