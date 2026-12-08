import { threadsOf, filterThreads } from "./commentThreads";
import { toggleReaction } from "./mentions";

const comments = {
  PJ1: [{ author: "Thomas", text: "a", date: "2026-11-10T09:00:00Z" }, { author: "Thomas", text: "@Clément ?", date: "2026-11-12T10:00:00Z", mentions: ["clement@enogia.com"] }],
  PJ2: [{ author: "Gabriel", text: "privé", date: "2026-11-11T09:00:00Z", private: true }],
  PJ3: [{ author: "Ben", text: "b", date: "2026-11-01T09:00:00Z" }],
};
const now = Date.parse("2026-11-12T12:00:00Z");

test("un CdP ne voit que ses PJ et les fils où il est cité", () => {
  const t = threadsOf({ comments, pjs: ["PJ1", "PJ2", "PJ3"], me: "clement@enogia.com", myName: "Clément", myPjs: ["PJ3"], seeAll: false, seePrivate: false, now });
  expect(t.map(x => x.pj)).toEqual(["PJ1", "PJ3"]);
  expect(t[0].atMe).toBe(1);
  expect(t[0].newN).toBe(2);
  expect(filterThreads(t, "at").map(x => x.pj)).toEqual(["PJ1"]);
});

test("la direction voit tout, privés compris", () => {
  const t = threadsOf({ comments, pjs: ["PJ1", "PJ2", "PJ3"], me: "g@enogia.com", myName: "Gabriel", myPjs: [], seeAll: true, seePrivate: true, lastSeen: { PJ1: "2026-11-11T00:00:00Z" }, now });
  expect(t.length).toBe(3);
  expect(t.find(x => x.pj === "PJ2").priv).toBe(true);
  expect(t.find(x => x.pj === "PJ2").newN).toBe(0); // son propre commentaire
  expect(t.find(x => x.pj === "PJ1").newN).toBe(1);
  expect(filterThreads(t, "mine").length).toBe(0);
});

test("réaction : ajout puis retrait", () => {
  const l1 = toggleReaction(comments.PJ1, 0, "👍", "A@enogia.com");
  expect(l1[0].reactions).toEqual({ "👍": ["a@enogia.com"] });
  const l2 = toggleReaction(toggleReaction(l1, 0, "👍", "b@enogia.com"), 0, "👍", "a@enogia.com");
  expect(l2[0].reactions).toEqual({ "👍": ["b@enogia.com"] });
  expect(toggleReaction(l1, 0, "👍", "a@enogia.com")[0].reactions).toBeUndefined();
  expect(l1[1]).toBe(comments.PJ1[1]);
});

// v759 : dates en mots et ligne de la demande
import { whenWords, dayWords, waitWords, askLine, myDueOf } from "./commentThreads";
const NOW = new Date("2026-12-08T15:00:00").getTime(); // mardi
test("dates en mots", () => {
  expect(whenWords("2026-12-08T11:15:00", NOW)).toBe("11:15");
  expect(whenWords("2026-12-07T09:00:00", NOW)).toBe("hier");
  expect(whenWords("2026-12-05T09:00:00", NOW)).toBe("samedi");
  expect(whenWords("2026-11-18T09:00:00", NOW)).toBe("18 nov.");
  expect(dayWords("2026-12-07", NOW)).toBe("lundi 7 décembre");
  expect(waitWords("2026-12-07", NOW)).toEqual({ text: "vous attend depuis hier", late: true });
  expect(waitWords("2026-12-10", NOW).text).toBe("vous attend d'ici jeudi");
  expect(waitWords("", NOW).text).toBe("vous attend");
});
test("ligne de la demande sous un message", () => {
  const nameOf = () => "Camille Durand";
  const c = { text: "@Camille ?", mentions: ["c@x.fr"], ask: { to: ["c@x.fr"], due: "2026-12-07", st: "" } };
  expect(askLine(c, nameOf, NOW)).toEqual({ tone: "late", text: "Camille Durand devait répondre d'ici lundi 7 décembre · en retard d'un jour" });
  expect(askLine({ ...c, ask: { ...c.ask, due: "2026-12-10" } }, nameOf, NOW).text).toBe("Camille Durand doit répondre d'ici jeudi 10 décembre");
  expect(askLine({ ...c, reactions: { "👍": ["c@x.fr"] } }, nameOf, NOW)).toEqual({ tone: "done", text: "Bien reçu par Camille Durand" });
  expect(askLine({ ...c, ask: { ...c.ask, st: "fait", by: "Camille" } }, nameOf, NOW).text).toBe("Faite par Camille");
  expect(askLine({ text: "x", mentions: ["c@x.fr"] }, nameOf, NOW).text).toBe("En attente de Camille Durand");
  expect(askLine({ text: "x" }, nameOf, NOW)).toBeNull();
  expect(myDueOf([c, { ...c, ask: { ...c.ask, due: "2026-12-20" } }], "c@x.fr")).toBe("2026-12-07");
});
