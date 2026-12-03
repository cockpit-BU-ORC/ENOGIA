import { readMailAttribs, mailAttribStates, mailAttribOps, normPj, gammeOfNum } from "./turbMailImport";

// v665 : attributions relevées dans les rapports d'essai (données fictives)
const raw = [
  { num: "100n9990001", pj: "pj 900-2", inj: "EDP", bouch: 3, ouv: 11, date: "2026-11-23", sure: true },
  { num: "100N9990001", pj: "PJ900-1", date: "2026-10-01", sure: true }, // plus ancien : ignoré
  { num: "100N9990002", pj: "PJ901", date: "2026-11-02", sure: false, doute: "deux PJ cités" },
  { num: "20N9990003", pj: "PJ800", date: "2025-03-01", sure: true },
  { num: "100N9990004", pj: "PJ902", date: "2026-11-05", sure: true },
  { num: "100N9990005", sav: "SAV400", date: "2026-11-05", sure: true },
];
const doc = { turbines: { a: { num: "100N9990001", step: "ok" }, b: { num: "100N9990004", step: "ok", besoin: "pj:PJ903" } } };
const rows = [{ pj: "PJ900-2", etat: "TESTS" }, { pj: "PJ901", etat: "TESTS" }, { pj: "PJ800", etat: "SHIPPED", depart: "2025-04-10" }, { pj: "PJ902", etat: "TESTS" }];

test("lecture et état face au site", () => {
  const L = readMailAttribs(raw);
  expect(L.map(x => x.num)).toEqual(["20N9990003", "100N9990001", "100N9990002", "100N9990004", "100N9990005"]);
  const S = Object.fromEntries(mailAttribStates(doc, rows, L).map(x => [x.num, x]));
  expect(S["100N9990001"]).toMatchObject({ pj: "PJ900-2", st: "afaire", exists: true, doubt: false });
  expect(S["100N9990002"].doubt).toBe(true);
  expect(S["100N9990004"]).toMatchObject({ st: "conflit", cur: "PJ903", doubt: true });
  expect(S["100N9990005"].st).toBe("nopj");
  expect(S["20N9990003"]).toMatchObject({ st: "afaire", exists: false, shipped: true, doubt: false });
  const g = mailAttribStates(doc, [{ pj: "PJ900-2", gamme: "20LTV3" }], readMailAttribs(raw)).find(x => x.num === "100N9990001");
  expect(g.doubt).toBe(true); // turbine 100 kW sur un ORC 20 kW
});

test("« Oui » : turbine attribuée, créée si absente, installée si le PJ est expédié, fiche projet complétée si vide", () => {
  const S = Object.fromEntries(mailAttribStates(doc, rows, readMailAttribs(raw)).map(x => [x.num, x]));
  const a = mailAttribOps(doc, S["100N9990001"], { meta: { turbInj: "" } });
  expect(a.writes[0]).toMatchObject({ c: "turbines", id: "a", data: { besoin: "pj:PJ900-2", affaire: "PJ900-2" } });
  expect(a.meta).toEqual({ pj: "PJ900-2", patch: { turbInj: "EDP", turbInjB: 3 } });
  const b = mailAttribOps(doc, S["20N9990003"], { meta: { turbInj: "MT11", turbInjB: 2 } });
  expect(b.writes[0].data).toMatchObject({ num: "20N9990003", gamme: "20", besoin: "pj:PJ800", installee: "2025-04-10", livree: "2025-03-01" });
  expect(b.meta).toBe(null);
  expect(mailAttribOps(doc, S["100N9990005"]).error).toBeTruthy();
});

test("petits outils", () => {
  expect([normPj("PJ 461 - 3"), normPj("pj0420"), normPj("SAV411")]).toEqual(["PJ461-3", "PJ420", ""]);
  expect([gammeOfNum("20R243301001"), gammeOfNum("100N2616002")]).toEqual(["20", "100"]);
});

// v665 : trous de l'injecteur d'après Production turbines
test("bouchages selon l'injecteur", () => {
  const { holesInfo, plugsFor } = require("./turbCfg");
  const prod = { injecteurs: { i1: { ref: "MT EDP", ouvertures: 11 } } };
  expect(holesInfo(prod, "mt edp")).toEqual({ holes: 11, max: 10, known: true });
  expect(holesInfo(prod, "MT11")).toEqual({ holes: 8, max: 8, known: false });
  expect(plugsFor({ inj: { plugs: [true] } }, 3, 11)).toHaveLength(11);
  expect(plugsFor({ inj: { plugs: [true] } }, 3, 11).filter(Boolean)).toHaveLength(3);
});
