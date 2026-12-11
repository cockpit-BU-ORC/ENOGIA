import { assistUser, docReadable, docsFor, pagesOf, answerOf, paragraphsOf, pageWord, readersWord, isAssistFile, textPages, NOT_FOUND } from "./assistantModel";

const profiles = { byEmail: { "lou_martin@enogia_com": { name: "Lou Martin", role: "testeur" }, "ana_roux@enogia_com": { name: "Ana Roux", role: "atelier" }, "old_x@enogia_com": { role: "testeur", removed: true } } };
const access = { levels: { assistant: { testeur: "r", atelier: "a" } } };
const U = email => assistUser({ email, profiles, access });

test("droits : Lecture pose des questions, Admin gère les documents, le propriétaire tout", () => {
  expect(U("lou.martin@enogia.com")).toMatchObject({ ask: true, manage: false, role: "testeur" });
  expect(U("ana.roux@enogia.com")).toMatchObject({ ask: true, manage: true });
  expect(U("inconnu@enogia.com")).toMatchObject({ ask: false, manage: false, role: "autre" });
  expect(U("old.x@enogia.com").ask).toBe(false);
  expect(U("gabriel.vincent@enogia.com")).toMatchObject({ ask: true, manage: true });
});

test("lecteurs d'un document : vide = tous, sinon les rôles ; les admins voient tout ; ordre fixe", () => {
  const docs = { b2: { name: "P&ID", state: "ok", fileId: "f2" }, a1: { name: "Tarifs", state: "ok", fileId: "f1", readers: ["direction"] }, c3: { name: "En cours", state: "wait" } };
  expect(docReadable(docs.a1, U("lou.martin@enogia.com"))).toBe(false);
  expect(docsFor(docs, U("lou.martin@enogia.com")).map(d => d.id)).toEqual(["b2"]);
  expect(docsFor(docs, U("ana.roux@enogia.com")).map(d => d.id)).toEqual(["a1", "b2"]);
  expect(pagesOf([{ pages: 9 }, {}])).toBe(10);
  expect(readersWord([], [])).toBe("Tout le monde");
  expect(readersWord(["testeur", "x"], [["testeur", "Testeur"]])).toBe("Testeur, x");
});

test("fichiers acceptés et pages d'un texte", () => {
  expect(isAssistFile("Plan.PDF")).toBe(true);
  expect(isAssistFile("note.docx")).toBe(true);
  expect(isAssistFile("photo.jpg")).toBe(false);
  expect(textPages("a".repeat(6001))).toBe(3);
});

test("réponse : sources numérotées par document et page, paragraphes, « introuvable »", () => {
  const docs = [{ id: "d1", name: "P&ID ENO-180LTV3" }, { id: "d2", name: "Définition des défauts" }];
  const content = [
    { type: "text", text: "TT03 mesure la température en entrée de turbine.", citations: [{ type: "page_location", document_index: 0, start_page_number: 3, end_page_number: 4, cited_text: "ENO-TT-03A" }] },
    { type: "text", text: "\n\nUn avertissement s'affiche à 3 °C du seuil.", citations: [{ type: "page_location", document_index: 1, start_page_number: 4, end_page_number: 6, cited_text: "TT-03A within 3 °C" }, { type: "page_location", document_index: 0, start_page_number: 3, end_page_number: 4, cited_text: "autre passage" }] },
  ];
  const a = answerOf(content, docs);
  expect(a.found).toBe(true);
  expect(a.sources.map(s => [s.n, s.title, s.where])).toEqual([[1, "P&ID ENO-180LTV3", "p. 3"], [2, "Définition des défauts", "p. 4–5"]]);
  expect(a.sources[0].quotes).toEqual(["ENO-TT-03A", "autre passage"]);
  expect(a.parts[1].cites).toEqual([2, 1]);
  const P = paragraphsOf(a.parts);
  expect(P.length).toBe(2);
  expect(P[1][0].cites).toEqual([2, 1]);
  expect(pageWord(7, 8)).toBe("p. 7");
  const n = answerOf([{ type: "text", text: NOT_FOUND + " Aucun document ne donne le couple de serrage." }], docs);
  expect(n.found).toBe(false);
  expect(n.parts[0].text).toBe("Aucun document ne donne le couple de serrage.");
});

test("texte d'un document Word", () => {
  const { docxText } = require("./assistantFiles");
  expect(docxText("<w:p><w:r><w:t>TT03 &amp; PT02</w:t></w:r></w:p><w:p><w:r><w:t>Sonde</w:t><w:tab/><w:t>PT1000</w:t></w:r></w:p>")).toBe("TT03 & PT02\nSonde\tPT1000");
});
