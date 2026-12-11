import { quickOk, matchQ, sortRows } from "./ListPhone";

const NOW = new Date("2026-12-11T12:00:00").getTime();
const R = [
  { pj: "PJ903-1", etat: "TESTS", drift: 11, depart: "2026-12-18", gamme: "20LTV3" },
  { pj: "PJ902", etat: "ELEC", drift: 0, depart: "2026-12-23", gamme: "40" },
  { pj: "PJ901", etat: "MONTAGE", drift: 4, depart: "2027-03-01", gamme: "180LTV3" },
  { pj: "PJ800", etat: "SHIPPED", drift: 6, depart: "2026-12-10", gamme: "40" },
];

describe("v839 : la Liste au téléphone", () => {
  test("En retard = écart positif, hors machines expédiées", () => {
    expect(R.filter(r => quickOk("late", r, NOW)).map(r => r.pj)).toEqual(["PJ903-1", "PJ901"]);
  });
  test("Départ 30 j = départ dans les 30 jours, hors expédiées", () => {
    expect(R.filter(r => quickOk("dep30", r, NOW)).map(r => r.pj)).toEqual(["PJ903-1", "PJ902"]);
  });
  test("la recherche ignore casse et accents et lit la gamme", () => {
    expect(R.filter(r => matchQ(r, "180ltv")).map(r => r.pj)).toEqual(["PJ901"]);
    expect(R.filter(r => matchQ(r, "pj90")).length).toBe(3);
  });
  test("tri par écart (le plus en retard d'abord) et par n° de PJ", () => {
    expect(sortRows(R, "ecart").map(r => r.pj)[0]).toBe("PJ903-1");
    expect(sortRows(R, "pj").map(r => r.pj)).toEqual(["PJ800", "PJ901", "PJ902", "PJ903-1"]);
    expect(sortRows(R, "")).toBe(R);
  });
});
