import { snapOf, setsOf, sameSnap, activeFilters, DEFAULT_SNAP, addView, removeView, loadViews, saveViews, loadFilters, saveFilters, CLOSED } from "./listViews";

const base = () => ({ ...setsOf(DEFAULT_SNAP) });
const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; } }; };

test("l'affichage de départ : slots libres et machines expédiées décochés, rien d'autre", () => {
  const f = base();
  expect(f.selEtats.has("SHIPPED")).toBe(false); expect(f.selEtats.has("TESTS")).toBe(true); expect(f.selPJs).toBeNull();
  expect(sameSnap(snapOf(f), DEFAULT_SNAP)).toBe(true);
  expect(activeFilters(snapOf(f))).toEqual([]);
});

test("aller-retour : on range ce qui est décoché et les choix ouverts, puis on retrouve les mêmes filtres", () => {
  const f = base(); f.selEtats = new Set(["TESTS"]); f.selPays = new Set(["Italie", "France"]); f.onlyDrift = true;
  const snap = snapOf(f), back = setsOf(JSON.parse(JSON.stringify(snap)));
  expect([...back.selEtats]).toEqual(["TESTS"]); expect([...back.selPays].sort()).toEqual(["France", "Italie"]); expect(back.onlyDrift).toBe(true); expect(back.selChefs).toBeNull();
  expect(activeFilters(snap)).toEqual(["état", "pays", "en dérive seulement"]);
  expect(sameSnap(snap, snapOf({ ...back }))).toBe(true);
});

test("un état ajouté plus tard n'est pas masqué par une vue enregistrée avant", () => {
  const snap = { off: { selEtats: ["SHIPPED"] }, inc: {}, drift: false };
  const all = CLOSED.selEtats, back = setsOf(snap);
  expect(back.selEtats.size).toBe(all.length - 1); // tout ce qui n'était pas décoché est affiché, quel que soit le nombre d'états connus
});

test("vues : ajout en tête, même nom remplacé, suppression, rangement", () => {
  let L = addView([], "Mes retards", { off: {}, inc: {}, drift: true });
  L = addView(L, "Italie", { off: {}, inc: { selPays: ["Italie"] }, drift: false });
  L = addView(L, "mes retards", DEFAULT_SNAP);
  expect(L.map(v => v.name)).toEqual(["mes retards", "Italie"]);
  expect(addView(L, "   ", DEFAULT_SNAP)).toBe(L);
  expect(removeView(L, "Italie").map(v => v.name)).toEqual(["mes retards"]);
  const s = mem(); saveViews(L, s); expect(loadViews(s).length).toBe(2);
  saveFilters(snapOf(base()), s); expect(sameSnap(loadFilters(s), DEFAULT_SNAP)).toBe(true);
  expect(loadViews({ getItem() { throw new Error("bloqué"); } })).toEqual([]); // stockage refusé : pas de vue, pas d'erreur
});
