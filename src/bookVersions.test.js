import { curVersion, nextVersion, snapOf, pushLog, bookDiff, diffWords, pinnedOf, versionOfPj, pinPlan, saveSteps } from "./bookVersions";

const B = (steps, chapTitle = "Chap") => ({ title: "Livret", chapters: [{ id: "c1", title: chapTitle, steps }] });
const S = (id, text, title = id) => ({ id, title, blocks: [{ t: "p", text }] });

test("numéros : un livret sans version est la V1, le suivant dépasse aussi les versions propres à un PJ", () => {
  expect(curVersion({})).toBe(1);
  expect(nextVersion({})).toBe(2);
  expect(nextVersion({ v: 3 })).toBe(4);
  expect(nextVersion({ v: 3, top: 6 })).toBe(7);
});

test("instantané : le texte seulement, sans journal ni n° de version", () => {
  const s = snapOf({ title: "T", ref: "R", chapters: [1], images: { a: "k" }, v: 4, log: [1], at: "x" });
  expect(s).toEqual({ title: "T", ref: "R", chapters: [1], images: { a: "k" } });
});

test("journal : ajouté à la fin, borné", () => {
  expect(pushLog(null, { v: 1 })).toEqual([{ v: 1 }]);
  expect(pushLog([{ v: 1 }, { v: 2 }], { v: 3 }, 2)).toEqual([{ v: 2 }, { v: 3 }]);
});

test("écart : étapes modifiées, ajoutées, supprimées, ou seulement l'ordre", () => {
  const a = B([S("a", "1"), S("b", "2"), S("c", "3")]);
  const b = B([S("a", "1 bis"), S("c", "3"), S("d", "4")]);
  const d = bookDiff(a, b);
  expect(d).toMatchObject({ changed: 1, added: 1, removed: 1 });
  expect(diffWords(d)).toBe("1 étape modifiée, 1 étape ajoutée, 1 étape supprimée");
  expect(diffWords(bookDiff(a, B([S("b", "2"), S("a", "1"), S("c", "3")])))).toBe("ordre ou titres des chapitres changés");
  expect(diffWords(bookDiff(a, a))).toBe("aucun changement de contenu");
  expect(diffWords({ changed: 3, added: 0, removed: 0 })).toBe("3 étapes modifiées");
});

test("PJ sur leur propre version, version suivie, réglage du PJ", () => {
  const plans = { PJ12: { book: { v: 5, rows: {} } }, PJ3: { book: { rows: {} } }, PJ2: { book: { v: 4 } }, PJ9: null };
  expect(pinnedOf(plans)).toEqual([{ pj: "PJ2", v: 4 }, { pj: "PJ12", v: 5 }]);
  expect(versionOfPj({ v: 3 }, plans.PJ12)).toBe(5);
  expect(versionOfPj({ v: 3 }, plans.PJ3)).toBe(3);
  const p = pinPlan(plans.PJ3, 7);
  expect(p.book).toEqual({ rows: {}, v: 7 });
  expect(pinPlan(p, null).book).toEqual({ rows: {} });
  expect(pinPlan(undefined, 2)).toEqual({ book: { v: 2 } });
});

test("enregistrement : version commune (avec la version d'origine gardée) ou propre à un PJ", () => {
  const cur = { title: "L", chapters: [{ id: "c1", title: "C", steps: [S("a", "1")] }], at: "t0", by: "A" };
  const nb = { ...cur, chapters: [{ id: "c1", title: "C", steps: [S("a", "2")] }] };
  const s = saveSteps(cur, nb, {}, "t1", "B");
  expect(s.v).toBe(2); expect(s.pj).toBe(null);
  expect(s.origin).toMatchObject({ at: "t0", by: "A", note: "Version d'origine" });
  expect(s.next).toMatchObject({ v: 2, top: 2, at: "t1", by: "B" });
  expect(s.next.log).toEqual([{ v: 2, at: "t1", by: "B", note: "1 étape modifiée" }]);
  const p = saveSteps(s.next, cur, { pj: "PJ7" }, "t2", "C");
  expect(p.v).toBe(3); expect(p.origin).toBe(null); expect(p.snap.pj).toBe("PJ7");
  expect(p.next.v).toBe(2); expect(p.next.chapters).toBe(s.next.chapters);
  expect(p.patch).toEqual({ top: 3, log: p.next.log });
  expect(saveSteps(p.next, nb, { note: "Rétablie depuis V2" }, "t3", "D").v).toBe(4);
});
