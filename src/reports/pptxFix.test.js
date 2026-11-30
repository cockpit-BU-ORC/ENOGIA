import { fixSlideXml } from "./pptxFix";

const P = '<a:pPr indent="0" marL="0"><a:buNone/></a:pPr>';
const R = t => "<a:r><a:rPr/><a:t>" + t + "</a:t></a:r>";

test("un seul a:pPr par paragraphe, en tête", () => {
  const xml = "<a:p>" + P + R("a") + P + R("b") + "<a:endParaRPr/></a:p>";
  expect(fixSlideXml(xml)).toBe("<a:p>" + P + R("a") + R("b") + "<a:endParaRPr/></a:p>");
});

test("deux a:pPr à la suite (morceau vide) et a:pPr auto-fermant", () => {
  expect(fixSlideXml("<a:p>" + P + P + R("x") + "</a:p>")).toBe("<a:p>" + P + R("x") + "</a:p>");
  expect(fixSlideXml('<a:p><a:pPr algn="ctr"/>' + R("x") + '<a:pPr algn="l"/></a:p>')).toBe('<a:p><a:pPr algn="ctr"/>' + R("x") + "</a:p>");
});

test("un paragraphe déjà en règle ne change pas", () => {
  const ok = "<a:p>" + P + R("a") + R("b") + "</a:p><a:p><a:endParaRPr/></a:p>";
  expect(fixSlideXml(ok)).toBe(ok);
});
