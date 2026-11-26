// v589 : demande de MES acceptée → le CdP demande une autre date ; le responsable SAV accepte (intervention déplacée) ou refuse
import { changeOf, askChange, answerChange } from "./savModel";

test("v589 : changement de date d'une demande acceptée", () => {
  const d = { id: "d1", pj: "PJ901", date: "2026-12-07", days: 2, st: "ok", iid: "I12" };
  const a = askChange(d, { date: "2026-12-14", days: "3", note: "client pas prêt" }, "Lou Martin");
  expect(changeOf(a)).toMatchObject({ date: "2026-12-14", days: 3, note: "client pas prêt", by: "Lou Martin", st: "attente" });
  const inter = { a: "2026-12-07", b: "2026-12-08", st: "Planifiée", resp: "Tech 1" };
  const ok = answerChange(a, inter, true, "Resp SAV", "ok pour moi");
  expect(ok.inter).toMatchObject({ a: "2026-12-14", b: "2026-12-16", st: "À planifier", resp: "Tech 1" });
  expect(ok.dem).toMatchObject({ date: "2026-12-14", days: 3 }); expect(changeOf(ok.dem)).toBeNull(); expect(ok.dem.chg).toMatchObject({ st: "ok", answer: "ok pour moi" });
  const ko = answerChange(a, inter, false, "Resp SAV"); expect(ko.inter).toBeUndefined(); expect(ko.dem.date).toBe("2026-12-07"); expect(ko.dem.chg.st).toBe("ko");
  expect(askChange(ko.dem, { date: "2026-12-21", days: 1 }, "x").chgHist).toHaveLength(1); // l'ancien changement reste dans l'historique
});
