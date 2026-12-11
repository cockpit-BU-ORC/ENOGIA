import { capFill, oneModel, gammeModel, monthShares, machinesOfYear, autoModels, effective, capCalc, pricesFromFinance, workWeeks, leverGain, CAP_LEVERS, stopCosts } from "./capacite";

// planning fictif
const ROWS = [
  { pj: "PJ901", gamme: "20LTV3", etat: "MONTAGE", arrivee: "2027-01-01", finProd: "2027-01-31", depart: "2027-02-10", heuresAtelier: 180 },
  { pj: "PJ902-1", gamme: "180LTV3", etat: "MONTAGE", arrivee: "2026-12-01", finProd: "2027-01-31", depart: "2027-02-05", heuresAtelier: 1000 },
  { pj: "PJ902-2", gamme: "180LTV3", etat: "MONTAGE", arrivee: "2027-11-01", finProd: "2028-01-31", depart: "2028-02-05", heuresAtelier: 1000 },
  { pj: "PJ903", gamme: "100LTV3", etat: "SHIPPED", arrivee: "2025-01-01", finProd: "2025-02-01", heuresAtelier: 600 },
];
const CASH = [{ pj: "PJ901", montant: 100000 }, { pj: "PJ901", montant: 20000 }, { pj: "PJ902", montant: 1500000 }];

test("répartit une production sur les mois de l'année", () => {
  const s = monthShares("2026-12-01", "2027-01-31", 2027);
  expect(s[0]).toBeCloseTo(31 / 62, 5);
  expect(s.slice(1).every(x => x === 0)).toBe(true);
  expect(monthShares("2027-03-01", "2027-03-31", 2027)[2]).toBeCloseTo(1, 5);
});

test("machines de l'année, prix de Finance, valeurs auto par configuration", () => {
  const price = pricesFromFinance(CASH, ROWS);
  expect(price("PJ901")).toBe(120);
  expect(price("PJ902-1")).toBe(750); // projet partagé entre ses deux machines
  const M = machinesOfYear(ROWS, 2027, price);
  expect(M.map(x => x.pj)).toEqual(["PJ902-1", "PJ901", "PJ902-2"]);
  expect(M.find(x => x.pj === "PJ901")).toMatchObject({ cfg: "20LT", caMonth: 1 });
  expect(M.find(x => x.pj === "PJ902-2").caMonth).toBe(-1); // départ en 2028 : pas de CA en 2027
  const A = autoModels(ROWS, price);
  expect(A["180LT"]).toMatchObject({ h: 1000, p: 750, hn: 2 });
  expect(A["100LT"].h).toBe(600);
});

test("capacité, charge, CA et place libre comme l'artefact", () => {
  const price = pricesFromFinance(CASH, ROWS), M = machinesOfYear(ROWS, 2027, price);
  const E = effective({ R: { start: 5, startS: "fix", wy: 44, wyS: "fix" }, pipe: { "100LT": 2 }, mod: { "180LT": { hs: "fix", h: 1000 } } }, autoModels(ROWS, price), { start: 9, wy: 50 });
  expect(E.R.start).toBe(5);
  const C = capCalc(E, M);
  expect(C.cap).toBeCloseTo(5 * 35 * 44 + 15 * 44, 5);
  expect(C.caSig).toBe(120 + 750); // PJ902-2 part en 2028
  expect(C.nS).toBe(3);
  expect(C.nU).toBe(2);
  expect(C.lS).toBeCloseTo(180 + 1000 * 31 / 62 + 1000 * 61 / 92, 3); // heures du modèle (auto = moyenne) × part dans l'année
  const off = capCalc({ ...E, off: { PJ901: true } }, M);
  expect(off.nS).toBe(2);
  const g = leverGain(E, M, C, CAP_LEVERS[0][1]);
  expect(g.dm).toBeGreaterThan(0);
  expect(stopCosts(E, C)).toHaveLength(7);
  expect(workWeeks(2027, [])).toBe(52);
  expect(workWeeks(2027, [{ start: "2027-08-02", end: "2027-08-27" }])).toBe(48);
});

// v699 : prix par machine, pas par contrat
test("machinePrice : part de la machine dans chaque jalon, sans EPC", () => {
  const { machinePrice } = require("./capacite");
  expect(machinePrice([{ share: 0.5, rows: [{ montant: 400000 }, { montant: 200000 }, { montant: 100000, epc: true }] }])).toBe(300);
  expect(machinePrice([{ share: 0.5, rows: [{ montant: 100000, _share: 1 }] }])).toBe(100);
  expect(machinePrice([])).toBe(null);
});

// v829 : gammes, place libre remplie plus grosses d'abord (artefact)
test("gammeModel lit la gamme du planning", () => {
  expect(gammeModel("180LTV3")).toBe("180LT");
  expect(gammeModel("100LT V2R")).toBe("100LT");
  expect(gammeModel("100mt")).toBe("100MT");
  expect(gammeModel("CONTENEUR")).toBe(null);
  expect(gammeModel("")).toBe(null);
});

test("capFill : plus grosses machines d'abord, puis les plus petites", () => {
  const mod = [{ h: 200 }, { h: 350 }, { h: 950 }];
  expect(capFill(mod, 2300)).toEqual([0, 1, 2]); // 2 × 950 = 1900, reste 400 → 1 × 350, reste 50
  expect(capFill(mod, 2150)).toEqual([1, 0, 2]);
  expect(capFill(mod, -10)).toEqual([0, 0, 0]);
  expect(oneModel({ h: 350 }, 1000)).toBe(2);
  expect(oneModel({ h: 350 }, -5)).toBe(0);
});

test("CA possible = planning + pipe + place libre", () => {
  const price = pricesFromFinance(CASH, ROWS), M = machinesOfYear(ROWS, 2027, price);
  const E = effective({ R: { start: 5, startS: "fix", wy: 44, wyS: "fix" }, pipe: { "100LT": 1 } }, autoModels(ROWS, price), { start: 5, wy: 44 });
  const C = capCalc(E, M);
  expect(C.caPipeSig).toBe(C.caSig + C.caPipe);
  expect(C.caPot).toBeCloseTo(C.caSig + C.caPipe + C.caLibre, 5);
  expect(C.add).toBe(C.fill.reduce((a, x) => a + x, 0));
  expect(C.add).toBeGreaterThan(0);
});
