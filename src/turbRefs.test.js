import { turbRefsFrom } from "./turbRefs";

test("v619 : roues et injecteurs = références du stock de Production turbines, sans doublon", () => {
  const tiles = { roues: [{ ref: "R-100A" }, { ref: "R-100B" }], injs: [{ ref: "INJ-11", bouches: null }, { ref: "INJ-11", bouches: 2 }, { ref: "INJ-14" }] };
  expect(turbRefsFrom(tiles)).toEqual({ roue: ["R-100A", "R-100B"], injecteur: ["INJ-11", "INJ-14"] });
  expect(turbRefsFrom(null)).toEqual({ roue: [], injecteur: [] });
  // la valeur déjà choisie reste proposée
  expect(turbRefsFrom(tiles, { roue: "W0350" }).roue).toEqual(["R-100A", "R-100B", "W0350"]);
});
