import { renameStep, moveStep, moveChap, addStep, addChap, delStep, setBlock, moveBlock, delBlock, insBlock, blockOf, setKind, kindOf, tableAddRow, tableAddCol, tableCell, tableDelCol, cleanBook, sameBook } from "./bookEdit";

const book = () => ({ title: "Livret", chapters: [
  { id: "prep", title: "Préparation", steps: [{ id: "prep/a", title: "A", path: ["Préparation"], blocks: [{ t: "p", text: "un" }, { t: "p", text: "deux", list: true }] }, { id: "prep/b", title: "B", path: [], blocks: [] }] },
  { id: "run", title: "Mise en route", steps: [{ id: "run/c", title: "C", path: [], blocks: [] }] }] });
const order = b => b.chapters.map(c => c.id + ":" + c.steps.map(s => s.id).join(","));

test("renommer garde l'identifiant et ne touche pas l'original", () => {
  const b0 = book(), b = renameStep(b0, "prep/a", "Mise sous tension");
  expect(b.chapters[0].steps[0]).toMatchObject({ id: "prep/a", title: "Mise sous tension" });
  expect(b0.chapters[0].steps[0].title).toBe("A");
});

test("déplacer une étape, y compris vers le chapitre voisin", () => {
  expect(order(moveStep(book(), "prep/a", 1))).toEqual(["prep:prep/b,prep/a", "run:run/c"]);
  expect(order(moveStep(book(), "prep/b", 1))).toEqual(["prep:prep/a", "run:prep/b,run/c"]);
  expect(order(moveStep(book(), "run/c", -1))).toEqual(["prep:prep/a,prep/b,run/c", "run:"]);
  expect(moveStep(book(), "prep/a", -1).chapters[0].steps[0].id).toBe("prep/a");
  expect(order(moveChap(book(), "run", -1))).toEqual(["run:run/c", "prep:prep/a,prep/b"]);
});

test("ajouter et supprimer des étapes et chapitres", () => {
  const r = addStep(book(), "run"); expect(r.book.chapters[1].steps).toHaveLength(2); expect(r.id).toMatch(/^e-/);
  const c = addChap(book()); expect(c.book.chapters).toHaveLength(3); expect(c.book.chapters[2].steps[0].id).toBe(c.id);
  expect(order(delStep(book(), "prep/b"))).toEqual(["prep:prep/a", "run:run/c"]);
});

test("blocs : modifier, changer de type, déplacer, insérer, supprimer", () => {
  let b = setBlock(book(), "prep/a", 0, { text: "Fermer Q0" });
  b = setBlock(b, "prep/a", 1, x => setKind(x, "warn"));
  expect(b.chapters[0].steps[0].blocks).toEqual([{ t: "p", text: "Fermer Q0" }, { t: "p", text: "deux", warn: true }]);
  b = moveBlock(b, "prep/a", 1, -1); expect(b.chapters[0].steps[0].blocks[0].text).toBe("deux");
  b = insBlock(b, "prep/a", null, blockOf("table")); expect(kindOf(b.chapters[0].steps[0].blocks[2])).toBe("table");
  b = delBlock(b, "prep/a", 0); expect(b.chapters[0].steps[0].blocks).toHaveLength(2);
});

test("tableaux en lignes { c } (Firestore)", () => {
  let t = blockOf("table"); t = tableAddRow(tableAddCol(t)); t = tableCell(t, 2, 2, "50 Hz");
  expect(t.rows).toHaveLength(3); expect(t.rows[2].c).toEqual(["", "", "50 Hz"]); expect(t.rows.every(r => Array.isArray(r.c))).toBe(true);
  expect(tableDelCol(t, 0).rows[0].c).toEqual(["Valeur", ""]);
});

test("nettoyage avant enregistrement et comparaison", () => {
  const b = insBlock(renameStep(book(), "prep/b", "  "), "prep/b", null, { t: "p", text: "  " });
  const c = cleanBook(b); expect(c.chapters[0].steps[1]).toMatchObject({ title: "Sans titre", blocks: [] });
  expect(sameBook(book(), book())).toBe(true); expect(sameBook(book(), c)).toBe(false);
});

// v796 : titres sans numéro
import { stepNums, withNum, setNoNum, sameBook as same796 } from "./bookEdit";
import { snapOf as snap796, bookDiff as diff796, diffWords as words796 } from "./bookVersions";
test("numéros des étapes : affichés par défaut, retirés avec noNum", () => {
  const b = { chapters: [{ id: "c1", steps: [{ id: "a" }, { id: "b" }] }, { id: "c2", steps: [{ id: "c" }] }] };
  expect(stepNums(b)).toEqual({ a: "1.1", b: "1.2", c: "2.1" });
  const off = setNoNum(b, true);
  expect(stepNums(off)).toEqual({ a: "", b: "", c: "" });
  expect(withNum("", "Titre")).toBe("Titre"); expect(withNum("2.1", "Titre", " · ")).toBe("2.1 · Titre");
  expect(same796(b, off)).toBe(false); expect(setNoNum(off, false).noNum).toBeUndefined();
  expect(snap796(off).noNum).toBe(true); expect("noNum" in snap796(b)).toBe(false);
  expect(words796(diff796(b, off))).toBe("numéros des titres retirés");
});
