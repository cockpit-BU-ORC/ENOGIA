import { safeOrc, okOrcId, readOrcExport, planOrcImport, referenceDoc, orcCollName , encOrc, decOrc } from "./prodOrcSafe";

test("v574 : collections et identifiants de Production ORC", () => {
  expect(orcCollName("sessions")).toBe("orc_sessions");
  expect(orcCollName("sessions", "beta_")).toBe("beta_orc_sessions");
  expect(safeOrc("inconnue", "1", { a: 1 }).error).toMatch(/Collection refusée/);
  expect(okOrcId("1732541234567")).toBe(true);
  expect(okOrcId("eno180ltv3_cycleLub_v3_12")).toBe(true);
  expect(okOrcId("a/b")).toBe(false);
  expect(okOrcId("..")).toBe(false);
  expect(okOrcId("__x__")).toBe(false);
  expect(safeOrc("sessions", "1", { steps: [] }).value).toEqual({ steps: [] });
  expect(safeOrc("sessions", "1", [1, 2]).error).toMatch(/objet/);
  expect(safeOrc("sessions", "1", { big: "x".repeat(1000001) }).error).toMatch(/trop gros/);
});

test("v574 : import de la sauvegarde — mêmes identifiants, aperçu sans doublon", () => {
  expect(readOrcExport("pas du json").error).toMatch(/illisible/);
  expect(readOrcExport(JSON.stringify({ withImages: false, collections: {} })).error).toMatch(/sans images/);
  const { exp } = readOrcExport(JSON.stringify({ project: "enogia-checklist", withImages: true, collections: {
    sessions: { "1": { serie: "A" }, "2": { serie: "B" }, "3": { serie: "C" } }, inconnue: { x: {} }, photos: { "a/b": { d: 1 } } } }));
  const p = planOrcImport(exp, { sessions: { "1": { serie: "A" }, "2": { serie: "ancien" } } });
  const s = p.rows.find(r => r.c === "sessions");
  expect([s.n, s.add, s.same, s.change]).toEqual([3, 1, 1, 1]);
  expect(s.write.map(w => w[0]).sort()).toEqual(["2", "3"]); // l'identique n'est pas réécrit, aucun nouvel identifiant inventé
  expect(p.unknown).toEqual(["inconnue"]);
  expect(p.refused).toHaveLength(1);
  // relancer l'import après écriture : plus rien à écrire
  const p2 = planOrcImport(exp, { sessions: { "1": { serie: "A" }, "2": { serie: "B" }, "3": { serie: "C" } } });
  expect(p2.toWrite).toBe(0);
});

test("v574 : données de référence", () => {
  expect(referenceDoc({ data: {} }).error).toMatch(/incomplet/);
  expect(referenceDoc({ data: { MODELS: {}, STEPS_180LTV3: [] } }).value.MODELS).toEqual({});
});

test("v627 : tableaux imbriqués enregistrés en texte (Firestore les refuse) et relus à l'identique", () => {
  const ref = { MODELS: { a: { name: "A" } }, START_COMPS: [["turbines", "x", "Turbines"], ["pompes", "y", "Pompes"]] };
  const e = encOrc(ref);
  expect(Object.keys(e)).toEqual(["_json"]);
  expect(decOrc(e)).toEqual(ref);
  const plain = { steps: [{ items: [{ actions: [true, false] }] }], n: 1 }; // tableau d'objets contenant un tableau : accepté tel quel
  expect(encOrc(plain)).toBe(plain);
  expect(decOrc(plain)).toBe(plain);
  expect(encOrc({ deep: { list: [1, [2]] } })).toHaveProperty("_json");
});
