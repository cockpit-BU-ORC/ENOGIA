import * as K from "./stockModel";

const L = [
  { id: "a", ref: "J150", designation: "Joint plat DN150", qty: 0, seuil: 6, fournisseur: "F1", emplacement: "A2" },
  { id: "b", ref: "V20", designation: "Vis M20x90", qty: 10, seuil: 32, seuilMax: 64, moq: 50, fournisseur: "F1", emplacement: "A1" },
  { id: "c", ref: "TT", designation: "Sonde TT BSPP 1/2", qty: 8, seuil: 2, parMachine: 2, emplacement: "B1" },
  { id: "d", ref: "LOC", designation: "Loctite 272", qty: null },
  { id: "e", ref: "FX", designation: "Flexible WF8", qty: 3, seuil: 1, commande: true, fournisseur: "F2" }];

test("v577 : familles, statuts, quantités à commander", () => {
  expect(K.guessCat("Vis CHC M6x40")).toBe("Visserie"); expect(K.guessCat("Té égal 1/2")).toBe("Raccords"); expect(K.guessCat("Ecrou tournant 20F")).toBe("Raccords");
  expect(K.catOf(L[2])).toBe("Sondes & capteurs");
  expect(K.toOrder(L[0])).toBe(12); expect(K.toOrder(L[1])).toBe(54); // seuil MAX 64 − 10 = 54 > MOQ 50
  expect(K.stockCover(L[2])).toBe(4);
  expect(K.stockCounts(L)).toEqual({ rupture: 1, a_commander: 1, ok: 1, inv: 1, commande: 1 });
  expect(K.stockSorted(L, { k: "stat", dir: 1 }).map(a => a.id)).toEqual(["a", "b", "e", "d", "c"]);
  expect(K.stockFiltered(L, { q: "a2" }).map(a => a.id)).toEqual(["a"]);
});

test("v577 : vue « À commander », copie de commande, fiche article", () => {
  const g = K.orderGroups(L, {}); expect(g.order).toEqual(["F1"]); expect(g.groups.F1.map(a => a.id)).toEqual(["a", "b"]); expect(g.onOrder.map(a => a.id)).toEqual(["e"]);
  expect(K.orderText(L, "F1").split("\n")[1]).toBe("J150\tJoint plat DN150\tQté : 12");
  expect(K.articleFromForm(null, { designation: " " }).error).toMatch(/désignation/);
  const { a } = K.articleFromForm(null, { designation: "Joint", qty: "", seuil: "3", parMachine: "1,5" }); expect(a).toMatchObject({ qty: null, seuil: 3, parMachine: 1.5, aReferencer: false });
  expect(K.dupArticle(L[0])).toMatchObject({ id: "", designation: "Joint plat DN150 (copie)", ref: "J150-2", qty: null });
  expect(K.seedArticles([["Vis M8", "V8", 4]])[0]).toMatchObject({ designation: "Vis M8", cat: "Visserie", seuil: 4, parMachine: 4, qty: null });
});

test("v577 : bac (pavé, bac vide), flux machine, conditionnement", () => {
  expect(K.binKeyApply("0", "5")).toBe("5"); expect(K.binKeyApply("12", "⌫")).toBe("1"); expect(K.binKeyApply("123456", "7")).toBe("123456");
  expect(K.binEmptyPatch({ qty: 4 }, "n")).toMatchObject({ forceOrder: true, commande: false });
  expect(K.binDefaultMode({ qty: null })).toBe("inv");
  expect(K.flowOf({ id: 1 }, {})).toBe("test"); expect(K.flowOf({ id: 1 }, { 1: { flow: "cond" } })).toBe("cond");
  expect(K.flowDoc({ flow: "test", testAt: "x" }, "cond")).toMatchObject({ flow: "cond", testAt: "x" });
  const f = K.condBlank("Camille"); expect(f.rows).toHaveLength(2); expect(f.resp).toBe("Camille");
  expect(K.condSummary({ ...f, proj: "PJ1", checks: { a: true } }, [{ items: [1, 2] }])).toMatch(/Contrôles validés : 1\/2/);
});
