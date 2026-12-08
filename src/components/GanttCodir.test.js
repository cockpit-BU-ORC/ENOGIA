import { codirSpan, codirStats, codirDone } from "./GanttCodir";

const TODAY = "2026-12-08";
const rows = [
  { pj: "PJ906", a: "2026-09-01", b: "2026-11-13" },
  { pj: "PJ903-2", a: "2026-09-20", b: "2026-12-10" },
  { pj: "PJ901", a: "2026-11-01", b: "2026-12-29" },
  { pj: "PJ907", a: "2026-12-20", b: "2027-01-27" },
  { pj: "PJ904", a: "2027-01-10", b: "2027-03-02" },
];

describe("codirSpan (v760)", () => {
  test("de novembre à un mois après le dernier départ", () => {
    const s = codirSpan(rows, TODAY);
    expect(s.g0.getMonth()).toBe(10);
    expect(s.n).toBe(6); // nov. → avr.
  });
  test("6 mois au moins, 12 au plus", () => {
    expect(codirSpan([], TODAY).n).toBe(6);
    expect(codirSpan([{ a: "2027-01-01", b: "2027-10-20" }], TODAY).n).toBe(12);
  });
});

describe("codirStats (v760)", () => {
  test("une machine partie ne compte pas dans les départs à venir", () => {
    const s = codirStats(rows, TODAY);
    expect(s.ahead).toBe(4);
    expect(s.depQ).toBe(2);
    expect(s.goneQ).toBe(1);
    expect(s.inFab).toBe(2);
    expect(s.last).toBe("2027-03-02");
  });
});

describe("codirDone (v760)", () => {
  test("partie = 1, pas commencée = 0, sinon entre les deux", () => {
    expect(codirDone(rows[0], TODAY)).toBe(1);
    expect(codirDone(rows[3], TODAY)).toBe(0);
    const k = codirDone(rows[2], TODAY);
    expect(k).toBeGreaterThan(0.6);
    expect(k).toBeLessThan(0.7);
  });
});
