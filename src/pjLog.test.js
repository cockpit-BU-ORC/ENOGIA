import { diffOf, makeLogBuffer, achatsPjOfLine, achatsPjsOfPo, labelOf } from "./pjLog";

test("diffOf : champs changés en libellés lisibles, signatures sans nom, images masquées", () => {
  const a = { cfg: { roue: "R1", sn: "" }, signs: {}, updatedAt: "x", img: "data:image/png;base64,AAA" };
  const b = { cfg: { roue: "R2", sn: "S-12" }, signs: { "Chef d'atelier": { email: "a@x.com", name: "Personne A" } }, updatedAt: "y", img: "data:image/png;base64,BBB" };
  const d = diffOf(a, b);
  expect(d.n).toBe(3);
  expect(d.ch).toEqual([
    { k: "Configuration › Roue", a: "R1", b: "R2" },
    { k: "Configuration › N° de série", a: "", b: "S-12" },
    { k: "Signature › Chef d'atelier", a: "", b: "signée" },
  ]);
  expect(JSON.stringify(d)).not.toMatch(/a@x\.com|Personne A/);
  expect(diffOf({ x: 1 }, { x: 1 }).n).toBe(0);
  expect(labelOf("checks.l12.v")).toBe("Validation › l12 › v");
});

test("makeLogBuffer : une entrée par rafale (premier avant, dernier après), rien si retour à l'état initial", () => {
  jest.useFakeTimers();
  const sent = [], buf = makeLogBuffer(e => sent.push(e), () => ({ by: "Personne A", email: "a@x.com" }), 1000);
  buf.add("fab|PJ1", "PJ1", "fab", { q: 1 }, { q: 2 });
  buf.add("fab|PJ1", "PJ1", "fab", { q: 2 }, { q: 3 });
  jest.advanceTimersByTime(999); expect(sent).toHaveLength(0);
  jest.advanceTimersByTime(2);
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ pj: "PJ1", src: "fab", by: "Personne A", email: "a@x.com", n: 1, ch: [{ k: "q", a: "1", b: "3" }] });
  buf.add("fab|PJ1", "PJ1", "fab", { q: 3 }, { q: 4 });
  buf.add("fab|PJ1", "PJ1", "fab", { q: 4 }, { q: 3 });
  buf.flush();
  expect(sent).toHaveLength(1);
  expect(buf.size()).toBe(0);
  jest.useRealTimers();
});

test("achats : PJ d'une ligne par sa fiche machine, PJ d'une commande par ses lignes", () => {
  const doc = { projets: { f1: { machine: "PJ900-1" }, f2: { projet: "PJ901" } }, lignes: { a: { projetId: "f1", poId: "p1" }, b: { projetId: "f2", poId: "p1" }, c: { pj: "PJ902" } } };
  expect(achatsPjOfLine(doc, doc.lignes.a)).toBe("PJ900-1");
  expect(achatsPjOfLine(doc, doc.lignes.c)).toBe("PJ902");
  expect(achatsPjsOfPo(doc, "p1")).toEqual(["PJ900-1", "PJ901"]);
});
