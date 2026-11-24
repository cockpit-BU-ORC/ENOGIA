// v534 : la page 1 du rapport chef de projet = le point de la semaine ; un projet multi-ORC à point commun n'en a qu'une
import { buildCdpDeck, slidesForPj } from "./cdpPptx";
test("page 1 point de la semaine, une seule par projet à point commun", () => {
  const calls = []; const slide = () => ({ background: null, addText: t => calls.push(typeof t === "string" ? t : t.map(x => x.text).join("")), addShape: () => {}, addImage: () => {}, addTable: () => {}, addChart: () => {} });
  function P() { this.addSlide = slide; this.ShapeType = {}; this.ChartType = {}; }
  const week = { week: 48, prevWeek: 47, feux: { planning: "green", tech: "yellow", risques: "red" }, prevFeux: { planning: "green", tech: "green" }, notes: { risques: "raccords" }, gen: "Méca terminée", decision: { t: "Transport express", due: "2026-11-27" }, pointBy: "CdP", multi: true, base: "PJ903",
    machines: [{ pj: "PJ903-1", etat: "Tests", depart: "2026-12-01" }, { pj: "PJ903-2", etat: "Packaging", depart: "2026-11-26" }], nextDep: "2026-11-26", nextPj: "PJ903-2", drift: 6, dPrev: 3, prod: 62, prevProd: 48, comps: { n: 13, t: 14, late: 1 }, cash: 60,
    actions: [{ text: "Valider", due: "2026-11-20", scope: "" }], risks: [{ risk: "Raccords", measure: "reprise", level: "high", scope: "PJ903-1" }], changes: [{ t: "Départ 11/12 → 14/12", v: "+3 j", bad: true }],
    ini: { arrivee: "2026-10-01", depart: "2026-11-20" }, mad: "2026-12-18", rows: [{ pj: "PJ903-1", arrivee: "2026-10-05", tests: "2026-11-20", depart: "2026-12-01" }, { pj: "PJ903-2", arrivee: "2026-10-05", tests: "2026-11-15", depart: "2026-11-26" }], pays: [{ d: "2026-11-01", pct: 30, done: true }] };
  const item = { pj: "PJ903-1", nom: "Biogaz", chef: "X", feux: {}, notes: {}, actions: [], mitigations: [], comps: [], pay: [], delays: [], delayList: [], comments: [], week, weekSkip: false, annex: false, etatLabel: "Tests", fin: null };
  const second = { ...item, pj: "PJ903-2", weekSkip: true };
  expect(slidesForPj(item)).toBe(1); expect(slidesForPj(second)).toBe(0);
  buildCdpDeck(P, { groups: [{ chef: "X", items: [item, second] }], dateLabel: "x", lastChange: null, assets: {} });
  expect(calls.join("|")).toContain("Point de la semaine 48");
  expect(calls.filter(c => c === "Voyants").length).toBe(1);
  expect(calls.join("|")).toContain("Transport express");
});
test("v535 : les textes sont nettoyés (caractères de contrôle, emoji coupé)", () => {
  const { cleanText } = require("./cdpPptx");
  expect(cleanText("a\u000bb\u0003c")).toBe("a b c");
  expect(cleanText("ok \uD83D")).toBe("ok ");
  expect(cleanText("👍 bien")).toBe("👍 bien");
  expect(cleanText(null)).toBe("");
});
