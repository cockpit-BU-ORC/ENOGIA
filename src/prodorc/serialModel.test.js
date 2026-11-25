import * as N from "./serialModel";

test("v582 : n° de série — candidats, correction d'après l'historique, ressemblance", () => {
  const S = [{ steps: [{ snData: { Turbine: "TB-2026-0412" } }, { snData: { Turbine: "x" } }] }, { steps: [{ snData: { Turbine: "tb-2026-0398" } }] }];
  const hist = N.snHistory(S, "Turbine"); expect(hist).toEqual(["TB-2026-0412", "TB-2026-0398"]);
  expect(N.lev("ABCD", "ABXD")).toBe(1);
  expect(N.snCandidates("MODEL X\nS/N: TB-2026-0415\nMADE IN FRANCE")[0]).toBe("TB-2026-0415");
  expect(N.snFixWithHistory("T8-2O26-O4I5", hist)).toBe("TB-2026-0415"); // chiffres et lettres confondus remis d'après le gabarit
  expect(N.snCandidates("T8-2O26-O4I5", hist)[0]).toBe("TB-2026-0415");
  expect(N.snCandidates("ABC")).toEqual([]); // trop court, sans chiffre
  expect(N.snSimilar(["TB-2026-0413"], hist)).toEqual(["TB-2026-0412"]);
  expect(N.snClean("  tb 2026   x ")).toBe("TB 2026 X");
});
