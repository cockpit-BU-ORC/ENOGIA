import { taskWhen } from "./GanttOps";

describe("taskWhen (v761)", () => {
  const T0 = "2026-12-08";
  test("finie, en cours, à venir", () => {
    expect(taskWhen({ a: "2026-10-19", b: "2026-11-25" }, T0)).toBe("✓ fini le 25 nov");
    expect(taskWhen({ a: "2026-12-05", b: "2026-12-10" }, T0)).toBe("jusqu’au 10 déc");
    expect(taskWhen({ a: "2026-12-11", b: "2026-12-12" }, T0)).toBe("11 déc → 12 déc");
  });
  test("une tâche qui finit aujourd'hui est en cours", () => {
    expect(taskWhen({ a: "2026-12-01", b: T0 }, T0)).toBe("jusqu’au 8 déc");
  });
});
