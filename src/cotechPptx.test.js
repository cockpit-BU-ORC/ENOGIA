// v591 : PowerPoint d'une séance CoTech (classe PptxGenJS simulée : on compte les slides et on lit les textes)
// v599 : direction B « la question au centre » (garde = questions, déroulé, actions par urgence, sujet = note de décision)
import { buildSessionDeck, buildTopicDeck } from "./reports/cotechPptx";

class FakeP { constructor() { this.slides = []; }
  addSlide() { const s = { texts: [], tables: [], addText: (t) => s.texts.push(Array.isArray(t) ? t.map(r => r.text).join("") : t), addShape: () => {}, addTable: rows => s.tables.push(rows), addImage: () => {} }; this.slides.push(s); return s; } }
const doc = { sessions: { s2: { id: "s2", n: 2, date: "2026-11-12" }, s3: { id: "s3", n: 3, date: "2026-11-26" } },
  topics: { a: { id: "a", ref: "CT_001", t: "Joint\u000b de bride", type: "Quick win", status: "go", prio: "P1", session: "s3", order: 0, question: "Change-t-on le joint ?", impacts: { cout: "+2 €" }, impactLvl: { cout: "faible" } },
    b: { id: "b", ref: "CT_002", t: "Support", type: "Deep stuff", status: "apresenter", session: "s3", order: 1, hist: [{ kind: "renvoi", from: "s2", to: "s3" }] } },
  actions: { x: { id: "x", ref: "ACT-001", topic: "a", t: "Tester", whoName: "Lou Martin", due: "2026-11-20", status: "encours" } } };
const txt = c => (Array.isArray(c.text) ? c.text.map(r => r.text).join("") : c.text);

test("séance : garde, déroulé, actions, une slide par sujet", () => {
  const { pptx, name } = buildSessionDeck(FakeP, doc, "s3");
  expect(pptx.slides).toHaveLength(5);
  expect(name).toBe("BU_ORC - CoTech n°3 - 26-11.pptx");
  expect(pptx.slides[0].texts.join(" ")).toMatch(/Change-t-on le joint/); // la garde liste les questions de la séance
  const agenda = pptx.slides[1].tables[0].map(r => r.map(txt).join("|"));
  expect(agenda[1]).toBe("CT_001  Joint de bride|—|P1|GO"); // caractère de contrôle retiré (safeDeck) ; décision prise
  expect(agenda[2]).toContain("renvoyé|—|—|☐ GO"); // renvoyé ici, décision à cocher en séance
  expect(pptx.slides[2].texts.join(" ")).toContain("Tester · Lou M. · 20/11"); // en retard
  const sujet = pptx.slides[4].texts.join(" ");
  expect(sujet).toContain("renvoyé du n°2");
  expect(sujet).toContain("à prendre en séance");
  expect(pptx.slides[3].texts.join(" ")).toContain("Coût  +2 €  (faible)");
});
test("un sujet : une slide", () => {
  expect(buildTopicDeck(FakeP, doc, "b").pptx.slides).toHaveLength(1);
});
