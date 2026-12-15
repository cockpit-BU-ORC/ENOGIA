import { RAI_SECTIONS, RAI_SIGNERS, raiItems, raiSection, raiVerdict, compSn, setRow, addAction, setAction, sign, raiHtml, setCompLabel, raiSections, oldSns, snToRai } from "./rai";

test("v394 : modèle du RAI repris du fichier Excel (4 sections cochées, 2 signataires depuis la V519 : Perf. industrielle et chef d'atelier, identifiants uniques)", () => {
  expect(RAI_SECTIONS.map(s => s.id)).toEqual(["comps", "docs", "qual", "visu"]);
  expect(RAI_SIGNERS.map(s => s[0])).toEqual(["Perf. industrielle", "PROD"]);
  const ids = raiItems().map(x => x.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(raiItems().length).toBe(21 + 9 + 9 + 26);
});

test("v394 : verdict — non acceptée (bloquant, signatures), avec réserves, acceptée", () => {
  let R = {};
  expect(raiVerdict(R)).toMatchObject({ k: "no", signed: 0 });
  RAI_SIGNERS.forEach(([s]) => { R = sign(R, s, "Quelqu'un"); });
  expect(raiVerdict(R).k).toBe("reserve"); // contrôles pas faits
  raiItems().forEach(x => { R = setRow(R, x.id, { ok: "OK" }, "Quelqu'un"); });
  expect(raiVerdict(R).k).toBe("ok");
  R = addAction(R, "Flexible mal positionné", true, "PROD", "Quelqu'un");
  expect(raiVerdict(R)).toMatchObject({ k: "no", blocking: 1 });
  R = setAction(R, R.actions[0].id, { done: "2026-12-11" });
  expect(raiVerdict(R).k).toBe("ok");
  R = setRow(R, "v-ce", { ok: "NOK", c: "plaque absente" }, "Quelqu'un");
  expect(raiVerdict(R)).toMatchObject({ k: "reserve", nok: 1 });
  expect(raiSection(R, RAI_SECTIONS[3])).toMatchObject({ nok: 1 });
});

test("v394 : S/N d'un composant — passeport d'abord, sinon saisi dans le RAI", () => {
  const ev = raiItems().find(x => x.id === "c-evap"), turb = raiItems().find(x => x.id === "c-turb");
  // v843 : la valeur montée du passeport est une désignation ; seul un S/N écrit par la RAI d'avant (source « RAI ») se relit
  const pass = { real: { evaporateur: { v: "EV-1", src: "RAI" } } };
  expect(compSn({}, pass, ev)).toMatchObject({ v: "EV-1", from: "passport" });
  expect(compSn({}, { real: { evaporateur: { v: "Alfa Laval T5", src: "PO 12" } } }, ev)).toMatchObject({ v: "", from: "" });
  const R = setRow({}, "c-turb", { sn: "T-0141" }, "Quelqu'un");
  expect(compSn(R, pass, turb)).toMatchObject({ v: "T-0141", from: "rai" });
  expect(setRow(R, "c-turb", { sn: "" }, "Quelqu'un").rows["c-turb"]).toBeUndefined();
});

test("v394 : PDF du RAI — toute valeur saisie est échappée", () => {
  let R = setRow({}, "v-ce", { ok: "NOK", c: "<img src=x onerror=alert(1)>" }, "x");
  R = addAction(R, "<script>alert(1)</script>", true, "PROD", "x");
  const h = raiHtml({ R, pass: {}, info: { ref: "PJ900-741-RA001-A", pj: "PJ900", client: "<b>c</b>" } });
  expect(h).not.toMatch(/<img src=x/);
  expect(h).not.toMatch(/<script>alert/);
  expect(h).toMatch(/&lt;b&gt;c&lt;\/b&gt;/);
});

test("v625 : S/N doublés selon la gamme (180 LT : turbines ; 180 MT : turbines, pompe cycle, drives)", () => {
  const ids = g => raiItems(g).filter(x => x.sec === "comps").map(x => x.id);
  expect(ids("100LTV3")).not.toContain("c-turb-2");
  expect(ids("180LTV3")).toEqual(expect.arrayContaining(["c-turb", "c-turb-2"]));
  expect(ids("180LTV3")).not.toContain("c-pcyc-2");
  expect(ids("180MTV3")).toEqual(expect.arrayContaining(["c-turb-2", "c-pcyc-2", "c-dpc-2", "c-dturb-2"]));
  const t2 = raiItems("180MTV3").find(x => x.id === "c-turb-2");
  expect(t2.label).toBe("Turbine 2"); expect(t2.el).toBeUndefined();
  expect(raiItems("180MTV3").find(x => x.id === "c-turb").label).toBe("Turbine 1");
  // verdict : le 2e composant compte (gamme passée ou gardée dans la RAI)
  let R = {}; raiItems("180MTV3").forEach(x => { if (x.id !== "c-dpc-2") R = setRow(R, x.id, { ok: "OK" }, "Q"); });
  expect(raiVerdict(R, "180MTV3").todo).toBe(1);
  expect(raiVerdict({ ...R, gamme: "180MTV3" }).todo).toBe(1);
});

test("v768 : un S.O. sort du total et des faits ; signer à la place d'un absent", () => {
  const { raiSection, sign, raiVerdict } = require("./rai"), { raiTileStats } = require("./raiTiles");
  const sec = { id: "x", groups: [["G", [{ id: "a" }, { id: "b" }, { id: "c" }]]] };
  const R = { rows: { a: { ok: "OK" }, b: { ok: "SO" } } };
  expect(raiSection(R, sec)).toEqual({ total: 2, done: 1, nok: 0, so: 1 });
  expect(raiSection({ rows: { a: { ok: "SO" }, b: { ok: "SO" }, c: { ok: "SO" } } }, sec)).toEqual({ total: 0, done: 0, nok: 0, so: 3 });
  const T0 = raiTileStats({}, "20LT").by.comps, T1 = raiTileStats({ rows: { "c-evap": { ok: "SO" } } }, "20LT").by.comps;
  expect(T1.n).toBe(T0.n - 1); expect(T1.so).toBe(1);
  const S = sign({}, "PROD", "Camille", "", true, "2026-12-08T10:00:00Z", "c@x.fr", { why: "congés" });
  expect(S.signs.PROD).toMatchObject({ by: "Camille", email: "c@x.fr", proxy: { why: "congés" } });
  expect(raiVerdict(S).signed).toBe(1);
  expect(sign({}, "PROD", "A", "").signs.PROD.proxy).toBeUndefined();
});

test("v843 : nom d'un composant changé dans la RAI d'un PJ (R.labels)", () => {
  const R = setCompLabel({}, "c-evap", "Évaporateur à plaques", "Évaporateur");
  const ev = raiSections("", R).find(s => s.id === "comps").groups.flatMap(([, L]) => L).find(x => x.id === "c-evap");
  expect(ev).toMatchObject({ label: "Évaporateur à plaques", label0: "Évaporateur" });
  expect(setCompLabel(R, "c-evap", "Évaporateur", "Évaporateur").labels).toEqual({});
  expect(setCompLabel(R, "c-evap", "  ", "Évaporateur").labels).toEqual({});
});

test("v844 : S/N de la RAI d'avant restés dans le passeport, remis dans la RAI", () => {
  const items = raiItems().filter(x => ["c-evap", "c-cond", "c-pcyc"].includes(x.id));
  const pass = { real: { evaporateur: { v: "EV-9", src: "RAI" }, condenseur: { v: "Alfa T5", src: "PO 3" }, pompeCycle: { v: "PC-1", src: "RAI" } } };
  const R = setRow({}, "c-pcyc", { sn: "PC-2" }, "Quelqu'un");
  expect(oldSns(R, pass, items).map(o => [o.x.id, o.keep])).toEqual([["c-evap", false], ["c-pcyc", true]]);
  const out = snToRai(R, pass, items, "Quelqu'un");
  expect(out.els).toEqual(["evaporateur", "pompeCycle"]);
  expect(out.R.rows["c-evap"].sn).toBe("EV-9");
  expect(out.R.rows["c-pcyc"].sn).toBe("PC-2");
  expect(oldSns(out.R, {}, items)).toEqual([]);
});

// v858 : étapes de l'inspection visuelle ajoutées / retirées / renommées, propositions, copie entre machines, modifications
import { newCompId, nameHints, addHints, copyAdds, addMod, setMod, delMod } from "./rai";
test("inspection visuelle : ajout, retrait et nom propres au PJ", () => {
  const id = newCompId({}, "visu"); expect(id).toBe("vx-1");
  const R = { compAdd: [{ id, label: "Fixation capot · présence", group: "Skid", sec: "visu" }, { id: "cx-2", label: "Pompe de relevage", group: "Skid" }], compOff: ["v-multi"], labels: { "v-propre": "Propreté du skid" } };
  const S = raiSections("", R), visu = S.find(s => s.id === "visu").groups.find(g => g[0] === "Skid")[1], comps = S.find(s => s.id === "comps").groups.find(g => g[0] === "Skid")[1];
  expect(visu.some(x => x.id === "vx-1")).toBe(true); expect(visu.some(x => x.id === "v-multi")).toBe(false);
  expect(visu.find(x => x.id === "v-propre").label).toBe("Propreté du skid");
  expect(comps.some(x => x.id === "vx-1")).toBe(false); expect(comps.some(x => x.id === "cx-2")).toBe(true);
  expect(newCompId(R, "comps")).toBe("cx-3");
});
test("nameHints : désignations des autres RAI, même gamme d'abord", () => {
  const all = { PJ1: { gamme: "LT20", rows: { "c-pcyc": { nm: "Grundfos CR10" } } }, PJ2: { gamme: "LT40", rows: { "c-pcyc": { nm: "KSB Etanorm" } } },
    PJ3: { gamme: "LT40", rows: { "c-pcyc": { nm: "KSB  etanorm" } } }, PJ9: { rows: { "c-pcyc": { nm: "Moi" } } } };
  expect(nameHints(all, { id: "c-pcyc", label: "Pompe cycle" }, "PJ9", "LT20")).toEqual([{ v: "Grundfos CR10", n: 1 }, { v: "KSB Etanorm", n: 2 }]);
  expect(addHints({ PJ1: { compAdd: [{ id: "vx-1", label: "Capot", group: "Skid", sec: "visu" }] } }, "visu", "Skid", ["capot"], "PJ9")).toEqual([]);
  expect(addHints({ PJ1: { compAdd: [{ id: "vx-1", label: "Capot", group: "Skid", sec: "visu" }] } }, "visu", "Skid", [], "PJ9")).toEqual(["Capot"]);
});
test("copyAdds : recopie sans remplacer", () => {
  const src = { compAdd: [{ id: "cx-1", label: "Pompe de relevage", group: "Skid" }, { id: "vx-2", label: "Capot", group: "Skid", sec: "visu" }], compOff: ["c-flush", "vx-2"], labels: { "c-evap": "Évapo 2", "cx-1": "Pompe relevage" } };
  const dst = { compAdd: [{ id: "cx-1", label: "Autre", group: "Bypass" }], labels: { "c-evap": "Mien" }, rows: { a: 1 } };
  const { next, n } = copyAdds(src, dst, "T");
  expect(n).toEqual({ add: 2, off: 2, ren: 1 });
  expect(next.compAdd.map(a => a.id)).toEqual(["cx-1", "cx-2", "vx-3"]);
  expect(next.compOff).toEqual(["c-flush", "vx-3"]); expect(next.labels).toEqual({ "c-evap": "Mien", "cx-2": "Pompe relevage" }); expect(next.rows).toEqual({ a: 1 });
  expect(copyAdds(src, next).n).toEqual({ add: 0, off: 0, ren: 0 });
});
test("modifications : ajouter, changer, retirer", () => {
  let R = addMod({}, "  Vanne déplacée ", "Léa", "A"); R = addMod(R, "Câble", "Léa", "B");
  expect(R.mods.map(m => m.id)).toEqual(["mod-1", "mod-2"]); expect(R.mods[0].t).toBe("Vanne déplacée");
  R = setMod(R, "mod-1", "Vanne déplacée à gauche", "C"); expect(R.mods[0].t).toBe("Vanne déplacée à gauche");
  expect(delMod(R, "mod-1").mods.map(m => m.id)).toEqual(["mod-2"]);
});
