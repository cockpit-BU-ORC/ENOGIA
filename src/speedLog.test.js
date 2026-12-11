import { emptySpeedLog, addFreeze, speedPages, speedTotal, speedText } from "./speedLog";

test("v825 : gels rangés par page et par action, du plus lent au plus rapide", () => {
  const log = emptySpeedLog(0);
  addFreeze(log, { page: "Calendrier", act: "défilement", ms: 120, at: 1 });
  addFreeze(log, { page: "Calendrier", act: "défilement", ms: 80, at: 2 });
  addFreeze(log, { page: "Liste", act: "clic sur « Filtres »", ms: 60, at: 3 });
  const pages = speedPages(log);
  expect(pages.map(p => p.page)).toEqual(["Calendrier", "Liste"]);
  expect(pages[0]).toMatchObject({ n: 2, ms: 200, max: 120 });
  expect(pages[0].acts["défilement"]).toEqual({ n: 2, ms: 200 });
  expect(speedTotal(log)).toEqual({ n: 3, ms: 260 });
  expect(log.worst[0].ms).toBe(120);
  const txt = speedText(log, 120000);
  expect(txt).toContain("Calendrier : 2 gels");
  expect(txt).toContain("120 ms · Calendrier · défilement");
});

test("v825 : les plus longs gardent 25 gels au plus", () => {
  const log = emptySpeedLog(0);
  for (let i = 0; i < 40; i++) addFreeze(log, { page: "P", act: "a", ms: 51 + i, at: i });
  expect(log.worst).toHaveLength(25);
  expect(log.worst[0].ms).toBe(90);
});
