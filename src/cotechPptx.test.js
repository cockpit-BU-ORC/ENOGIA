// v591 : PowerPoint d'une séance CoTech (classe PptxGenJS simulée : on compte les slides et on lit les textes)
import { buildSessionDeck, buildTopicDeck } from "./reports/cotechPptx";

class FakeP { constructor() { this.slides = []; }
  addSlide() { const s = { texts: [], tables: [], addText: (t) => s.texts.push(Array.isArray(t) ? t.map(r => r.text).join("") : t), addShape: () => {}, addTable: rows => s.tables.push(rows), addImage: () => {} }; this.slides.push(s); return s; } }
const doc = { sessions: { s2: { id: "s2", n: 2, date: "2026-11-12" }, s3: { id: "s3", n: 3, date: "2026-11-26" } },
  topics: { a: { id: "a", ref: "CT_001", t: "Joint\u000b de bride", type: "Quick win", status: "go", prio: "P1", session: "s3", order: 0, question: "Change-t-on le joint ?", impacts: { cout: "+2 €" } },
    b: { id: "b", ref: "CT_002", t: "Support", type: "Deep stuff", status: "renvoye", session: "s3", order: 1, hist: [{ kind: "renvoi", from: "s2", to: "s3" }] } },
  actions: { x: { id: "x", ref: "ACT-001", topic: "a", t: "Tester", whoName: "Lou", due: "2026-11-20", status: "encours" } } };
test("séance : garde, ordre du jour, actions, une slide par sujet", () => {
  const { pptx, name } = buildSessionDeck(FakeP, doc, "s3");
  expect(pptx.slides).toHaveLength(5);
  expect(name).toBe("BU_ORC - CoTech n°3 - 26-11.pptx");
  expect(pptx.slides[0].texts.join(" ")).toMatch(/renvoyé du CoTech n°2/);
  const agenda = pptx.slides[1].tables[0].map(r => r.map(c => c.text).join("|"));
  expect(agenda[3]).toBe("Quick win|CT_001 · Joint de bride||4 min|GO"); // caractère de contrôle retiré (safeDeck)
  expect(pptx.slides[3].texts.join(" ")).toMatch(/Change-t-on le joint/);
});
test("un sujet : une slide", () => {
  expect(buildTopicDeck(FakeP, doc, "b").pptx.slides).toHaveLength(1);
});
