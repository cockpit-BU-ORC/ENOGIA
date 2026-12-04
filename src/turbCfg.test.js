// v667 : la page Turbines est l'unique vérité de la configuration turbine (roue, injecteur, bouchages)
import { turbCfgOf, mountedOf } from "./turbCfg";
import { machineColumns } from "./passportConfigs";

test("Turbines monté › Turbines prévu › ancienne saisie de la fiche de lancement de fab", () => {
  const L = { inj: { roue: "R-old", injecteur: "I-old", plugs: [true, true, false, false] } };
  const meta = { turbRoue: "R-prevu", turbInj: "I-prevu", turbInjB: 3 };
  const mounted = mountedOf({ slots: [{ roue: "R-monte", injRef: "I-monte", bouches: 4 }] });
  expect(turbCfgOf(L, meta, mounted)).toEqual({ roue: { v: "R-monte", src: "tur" }, injecteur: { v: "I-monte", src: "tur" }, bouchages: { v: 4, src: "tur" } });
  expect(turbCfgOf(L, meta, mountedOf(null))).toEqual({ roue: { v: "R-prevu", src: "fp" }, injecteur: { v: "I-prevu", src: "fp" }, bouchages: { v: 3, src: "fp" } });
  expect(turbCfgOf(L, {}, {})).toEqual({ roue: { v: "R-old", src: "old" }, injecteur: { v: "I-old", src: "old" }, bouchages: { v: 2, src: "old" } });
  expect(turbCfgOf(null, {}, {}).roue).toEqual({ v: "", src: "" });
});

test("Configurations : roue, injecteur et bouchages en lecture seule, sans écriture dans la fiche", () => {
  const cols = machineColumns({});
  ["roue", "injecteur", "bouchages"].forEach(id => { const c = cols.find(x => x.el === id); expect(c && c.ro).toBe(true); expect(c.fabPath).toBe(""); });
  expect(cols.find(x => x.el === "tension").ro).toBe(false);
});

test("v694 : prévu et monté séparés", () => {
  const { turbPlanMount, turbPmText } = require("./turbCfg");
  const pm = turbPlanMount({ inj: { roue: "W0350" } }, { turbInj: "I0350", turbInjB: 2 }, { roue: "W0400", inj: "", bouches: null });
  expect(pm.roue).toMatchObject({ prevu: { v: "W0350", src: "old" }, monte: "W0400", st: "diff" });
  expect(pm.injecteur.st).toBe("wait");
  expect(pm.bouchages).toMatchObject({ prevu: { v: "2" }, st: "wait" });
  expect(turbPmText(pm.injecteur)).toMatch(/pas encore monté/);
  expect(turbPlanMount({}, {}, {}).roue.st).toBe("none");
});
