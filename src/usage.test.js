import { weekKey, usageField, shouldLog, usageTable } from "./usage";

test("semaine ISO", () => {
  expect(weekKey(new Date(2026, 10, 20))).toBe("2026-S47");
  expect(weekKey(new Date(2027, 0, 1))).toBe("2026-S53"); // le 1er janvier 2027 est un vendredi : encore la semaine 53 de 2026
  expect(weekKey(new Date(2026, 0, 5))).toBe("2026-S02");
});

test("champ sans caractère gênant pour Firestore", () => {
  expect(usageField("cdp", "table")).toBe("cdp|table");
  expect(usageField("", "manager.kpi")).toBe("auto|manager.kpi");
  expect(usageField("a.b/c", "x y")).toBe("abc|xy");
});

test("une écriture par page et par jour", () => {
  const m = {}, store = { getItem: k => m[k] || null, setItem: (k, v) => { m[k] = v; } };
  expect([shouldLog("table", store, "2026-11-20"), shouldLog("table", store, "2026-11-20"), shouldLog("gantt", store, "2026-11-20"), shouldLog("table", store, "2026-11-21")]).toEqual([true, false, true, true]);
  expect(shouldLog("table", { getItem() { throw new Error("bloqué"); } })).toBe(false); // stockage refusé : on ne compte pas
});

test("tableau : dernières semaines, pages par total, postes", () => {
  const t = usageTable({ w: { "2026-S45": { "cdp|table": 3 }, "2026-S46": { "cdp|table": 2, "atelier|tests": 4 }, "2026-S47": { "auto|table": 1, "atelier|tests": 1, "cdp|home": 0 } } }, 2);
  expect(t.weeks).toEqual(["2026-S46", "2026-S47"]);
  expect(t.rows.map(r => [r.page, r.total, r.perWeek])).toEqual([["tests", 5, [4, 1]], ["table", 3, [2, 1]]]);
  expect(t.rows[1].byRole).toEqual({ cdp: 2, auto: 1 });
  expect(t.roles).toEqual([{ role: "atelier", total: 5 }, { role: "cdp", total: 2 }, { role: "auto", total: 1 }]);
  expect(usageTable(null).rows).toEqual([]);
});
