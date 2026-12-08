import { resolveModel, sectionsOf, saveModel, addItem, setItem, modelDiff, diffWords, splitLabel, joinLabel, renameGroup, setRaiModelDoc } from "./raiModel";
import { raiOrigin, raiSections, raiSection, sign, RAI_SIGNERS } from "./rai";

afterEach(() => setRaiModelDoc(null));
const O = () => raiOrigin();

test("v769 : modèle suivi — PJ, gamme précise, gamme de base, toutes, origine", () => {
  const m1 = { secs: [] }, m2 = { secs: [{ id: "x" }] }, m3 = { secs: [{ id: "y" }] };
  const doc = { all: { v: 1, m: m1 }, g: { "180LT": { v: 2, m: m2 }, "100MTV3": { v: 3, m: m3 } } };
  expect(resolveModel(doc, "180 LT V3", null, O()).src).toBe("gamme 180LT");
  expect(resolveModel(doc, "100MTV3", null, O()).v).toBe(3);
  expect(resolveModel(doc, "20LT", null, O()).src).toBe("toutes les gammes");
  expect(resolveModel(null, "20LT", null, O()).src).toBe("origine");
  expect(resolveModel(doc, "20LT", { model: { v: 4, m: m2 } }, O()).src).toBe("pj");
});

test("v769 : un point retiré est caché mais garde son identifiant ; un point ajouté a un nouvel identifiant", () => {
  let m = JSON.parse(JSON.stringify(O()));
  m = setItem(m, "visu", "v-multi", { off: true });
  const r = addItem(m, "visu", "Skid", joinLabel("Câble", "repéré"));
  expect(r.id).toBe("mvisu-1");
  const secs = sectionsOf(r.m), visu = secs.find(s => s.id === "visu"), skid = visu.groups.find(g => g[2] === "Skid")[1];
  expect(skid.some(x => x.id === "v-multi")).toBe(false);
  expect(skid[skid.length - 1].label).toBe("Câble · repéré");
  expect(diffWords(modelDiff(O(), r.m))).toBe("1 point ajouté, 1 point retiré");
  expect(splitLabel("A · b · c")).toEqual(["A", "b · c"]);
});

test("v769 : enregistrer pour des gammes, pour toutes, pour un PJ", () => {
  const m = renameGroup(O(), "visu", "Skid", "Skid et châssis");
  const a = saveModel({}, O(), m, { scope: "gammes", gammes: ["180LT", "100 MT"] }, "2026-12-08", "Gabriel");
  expect(a.v).toBe(1); expect(Object.keys(a.next.g)).toEqual(["180LT", "100MT"]); expect(a.next.log[0].scope).toBe("gammes 180LT, 100 MT");
  const b = saveModel(a.next, m, m, { scope: "all" }, "2026-12-09", "Gabriel");
  expect(b.v).toBe(2); expect(b.next.g).toEqual({}); expect(b.next.all.v).toBe(2);
  const c = saveModel(b.next, m, m, { scope: "pj", pj: "PJ901" }, "2026-12-10", "Gabriel");
  expect(c.pjModel.v).toBe(3); expect(c.next.all.v).toBe(2); expect(Object.keys(c.next.snaps).length).toBe(3);
});

test("v769 : la RAI suit le modèle enregistré ; famille renommée, réponses gardées", () => {
  setRaiModelDoc({ all: { v: 1, m: renameGroup(O(), "visu", "Skid", "Skid et châssis") } });
  const visu = raiSections("20LT", {}).find(s => s.id === "visu");
  expect(visu.groups[0][0]).toBe("Skid et châssis");
  expect(visu.groups[0][2]).toBe("Skid");
});

test("v769 : un point qui demande 2 photos reste à faire avec une seule", () => {
  const comps = raiSections("20LT", {}).find(s => s.id === "comps");
  const R = { rows: { "c-res": { ok: "OK" } } };
  expect(raiSection(R, comps).done).toBe(1);
  expect(raiSection(R, comps, { "c-res": 1 }).done).toBe(0);
  expect(raiSection(R, comps, { "c-res": 2 }).done).toBe(1);
});

test("v769 : une RAI entièrement signée fige son modèle ; une signature retirée la libère", () => {
  setRaiModelDoc({ all: { v: 5, m: O() } });
  let R = { gamme: "20LT" };
  RAI_SIGNERS.forEach(([s]) => { R = sign(R, s, "A", "", true, "2026-12-08"); });
  expect(R.model.frozen).toBe(true); expect(R.model.v).toBe(5);
  R = sign(R, RAI_SIGNERS[0][0], "", "", false);
  expect(R.model).toBeUndefined();
});
