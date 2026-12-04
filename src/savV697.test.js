import { dedupeNames, canonOf, normInters, ticketUpdated, ticketInters, staleTicketLinks, planDays, unassigned, setTicketTypes, typeOf, flowOf, TICKET_TYPES, DEFAULT_TICKET_TYPES, DISPO_KINDS } from "./savModel";

test("v697 : équipe sans doublon de nom (casse, accents)", () => {
  expect(dedupeNames(["MRAKIC", "Mrakic", "Léa  Petit", "lea petit"])).toEqual(["Mrakic", "Léa  Petit"]);
  const c = canonOf(["Mrakic", "Sam"]);
  expect(c("MRAKIC")).toBe("Mrakic"); expect(c("Inconnu")).toBe("Inconnu");
  const I = normInters({ a: { resp: "MRAKIC", who: ["sam", "Mrakic"] }, b: { resp: "Sam", who: [] } }, c);
  expect(I.a).toEqual({ resp: "Mrakic", who: ["Sam"] });
  expect(I.b.resp).toBe("Sam");
});

test("v697 : dernière mise à jour d'un ticket", () => {
  expect(ticketUpdated({ date: "2026-10-01", upd: "2026-11-20T10:00:00Z" })).toBe("2026-11-20");
  expect(ticketUpdated({ date: "2026-10-01", stepNotes: { 1: [{ at: "2026-10-15T08:00:00Z" }] } })).toBe("2026-10-15");
  expect(ticketUpdated({})).toBe("");
});

test("v697 : une intervention passée à un autre ticket quitte l'ancien", () => {
  const inters = { "INT-014": { tk: "TC-26-18" }, "INT-007": { tk: "TC-26-12" }, "INT-064": { tk: "TC-26-18" } };
  const t12 = { inters: ["INT-007", "INT-054", "INT-014"] };
  expect(ticketInters("TC-26-12", t12, inters)).toEqual(["INT-007", "INT-054"]);
  expect(ticketInters("TC-26-18", { inters: ["INT-014"] }, inters)).toEqual(["INT-014", "INT-064"]);
  expect(staleTicketLinks({ "TC-26-12": t12, "TC-26-18": { inters: ["INT-014"] } }, "INT-014", "TC-26-18")).toEqual([["TC-26-12", { inters: ["INT-007", "INT-054"] }]]);
});

test("v697 : planning jusqu'au 31 décembre de l'année suivante, ligne non attribué", () => {
  const D = planDays("2026-12-04");
  expect(D[D.length - 1]).toBe("2027-12-31"); expect(new Date(D[0] + "T12:00:00").getDay()).toBe(1);
  expect(unassigned({ a: { a: "2026-12-01", b: "2026-12-02", resp: "" }, b: { a: "2026-12-01", b: "2026-12-02", resp: "Sam" }, c: { resp: "" } }).map(x => x.id)).toEqual(["a"]);
  expect(DISPO_KINDS.formation).toBe("Formation");
});

test("v697 : types de ticket réglables, retour à la liste par défaut", () => {
  setTicketTypes([["mes", "MES", ["Attente", "Fait", "Terminé"]], ["autre", "Autre", ["En cours", "Terminé"]]]);
  expect(TICKET_TYPES.length).toBe(2); expect(flowOf("mes")).toEqual(["Attente", "Fait", "Terminé"]);
  expect(typeOf("cur")[1]).toBe("Maintenance curative"); // retiré de la liste mais encore porté par un ticket
  setTicketTypes(null); expect(TICKET_TYPES).toBe(DEFAULT_TICKET_TYPES);
});

// v697 : radar des auto-évaluations
test("selfScore : niveau d'après l'auto-évaluation, null sans réponse", () => {
  const { selfScore } = require("./savSkillsModel");
  const cat = { id: "c", levels: [{ skills: [{ id: "a" }, { id: "b" }] }, { skills: [{ id: "d" }] }] };
  const S = { people: [{ id: "p" }], selfBy: {}, assess: { p: { self: { a: 2, b: 2, d: 1 } } } };
  expect(selfScore(S, "p", cat)).toBe(1.5);
  expect(selfScore({ ...S, assess: {} }, "p", cat)).toBe(null);
});
