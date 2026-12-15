import { relanceProposals, referentProposals, pickProposals, decide, emptyAssist } from "./assistant";

const TODAY = "2026-12-15";
const ask = (pj, due, extra = {}) => ({ text: "Plan de pose " + pj, author: "Camille Durand", date: "2026-12-01", ask: { to: ["lea@enogia.com"], due, ...extra } });

test("relance : mes demandes en retard, sans relance récente", () => {
  const comments = { PJ901: [ask("PJ901", "2026-12-10")], PJ902: [ask("PJ902", "2026-12-20")], PJ903: [ask("PJ903", "2026-12-10", { st: "fait" })],
    PJ904: [ask("PJ904", "2026-12-01", { nudge: "2026-12-14T09:00:00Z" })], PJ905: [ask("PJ905", "2026-12-01", { nudge: "2026-12-12T09:00:00Z" })],
    PJ906: [{ ...ask("PJ906", "2026-12-01"), author: "Autre Personne" }] };
  const L = relanceProposals({ comments, me: "camille@enogia.com", myName: "Camille Durand", today: TODAY, nameOf: e => e });
  expect(L.map(p => p.pj).sort()).toEqual(["PJ901", "PJ905"]);
  const p = L.find(x => x.pj === "PJ901"); expect(p.late).toBe(5); expect(p.why.join(" ")).toMatch(/Jamais relancée/);
});

test("référent : le testeur le moins chargé, seulement sans référent et sous 14 jours", () => {
  const testers = [{ id: "t1", name: "Alex" }, { id: "t2", name: "Bea" }];
  const arrivals = [{ pj: "PJ901", iso: "2026-12-20" }, { pj: "PJ902", iso: "2026-12-22" }, { pj: "PJ903", iso: "2027-01-20" }, { pj: "PJ904", iso: "2026-12-18" }];
  const plans = { PJ902: { ref: "t1" }, PJ904: { ref: "t1" } };
  const L = referentProposals({ arrivals, plans, testers, today: TODAY });
  expect(L.map(p => p.pj)).toEqual(["PJ901"]);
  expect(L[0].tester.id).toBe("t2"); expect(L[0].n).toBe(0);
});

test("tri, réglages, ignorées, journal", () => {
  const list = [{ id: "a", kind: "relance", score: 105, pj: "PJ1", to: "L" }, { id: "b", kind: "referent", score: 195, pj: "PJ2", tester: { name: "Bea" } }, { id: "c", kind: "relance", score: 101, pj: "PJ3" }, { id: "d", kind: "relance", score: 100, pj: "PJ4" }];
  expect(pickProposals(list).shown.map(p => p.id)).toEqual(["b", "a", "c"]);
  expect(pickProposals(list, { off: { referent: true } }).shown.map(p => p.id)).toEqual(["a", "c", "d"]);
  const st = decide(emptyAssist(), list[1], "ignore", "client présent");
  expect(pickProposals(list, st).shown.map(p => p.id)).toEqual(["a", "c", "d"]);
  expect(st.log[0]).toMatchObject({ act: "ignore", why: "client présent", title: "Bea référent des tests de PJ2" });
});
