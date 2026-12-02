import { withTestVedette, testSteps } from "./components/TableView";
import { PJ_META_OVERRIDES } from "./pjMeta";

test("v648 : la Liste met en avant le test choisi parmi les tâches de tests publiées", () => {
  const r = { pj: "PJT648", tests: "2026-12-15", testsFin: "2026-12-16", steps: [
    { k: "tests", l: "Tests", ph: "tests", ms: false, from: "2026-12-15", to: "2026-12-16" },
    { k: "x5", l: "Tests FAT", ph: "tests", ms: false, from: "2027-01-06", to: "2027-01-07" },
    { k: "finProd", l: "Packing", ph: "finProd", ms: false, from: "2027-01-08", to: "2027-01-11" }] };
  expect(testSteps(r).map(x => x.l)).toEqual(["Tests", "Tests FAT"]);
  expect(withTestVedette(r)).toBe(r); // sans choix : la tâche « Tests »
  PJ_META_OVERRIDES.PJT648 = { testVedette: "x5" };
  expect(withTestVedette(r)).toMatchObject({ tests: "2027-01-06", testsFin: "2027-01-07", testVedette: "Tests FAT" });
  delete PJ_META_OVERRIDES.PJT648;
});
