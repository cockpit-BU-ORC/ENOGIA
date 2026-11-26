import { importPatch, nextTopicRef, nextActionRef, proposeSession, actionFlags, cotechAlerts, editAction, sessionLabel } from "./cotech";

describe("CoTech (v542)", () => {
  const doc = {
    sessions: { s1: { id: "s1", n: 1, date: "2026-10-29" }, s2: { id: "s2", n: 2, date: "2026-11-26" } },
    topics: { a: { ref: "CT_009", status: "go" }, b: { ref: "CT_012", status: "avalider" } },
    actions: { x: { ref: "ACT-002", who: "a@x.fr", due: "2026-11-01", status: "encours", at: "2026-11-20" }, y: { ref: "ACT-010", who: "A@x.fr", status: "afaire", at: "2026-11-01" }, z: { ref: "ACT-003", who: "a@x.fr", status: "fait" } },
  };
  test("numéros suivants", () => {
    expect(nextTopicRef(doc)).toBe("CT_013");
    expect(nextActionRef(doc)).toBe("ACT-011");
    expect(nextTopicRef({})).toBe("CT_001");
  });
  test("séance suivante 14 jours après la dernière", () => {
    expect(proposeSession(doc, "2026-11-24")).toEqual({ n: 3, date: "2026-12-10" });
    expect(proposeSession({}, "2026-11-24")).toEqual({ n: 1, date: "2026-11-24" });
    expect(sessionLabel({ n: 2, date: "2026-11-26" })).toBe("N°2 · 26/11");
  });
  test("drapeaux d'une action", () => {
    expect(actionFlags(doc.actions.x, "2026-11-24")).toEqual(["en retard"]);
    expect(actionFlags(doc.actions.y, "2026-11-24")).toEqual(["sans date", "pas à jour"]);
    expect(actionFlags(doc.actions.z, "2026-11-24")).toEqual([]);
  });
  test("rappels : 3 jours avant la séance, toutes mes actions ouvertes ; valideur : sujets à valider", () => {
    const r = cotechAlerts(doc, "a@x.fr", "2026-11-24", true);
    expect(r.beforeSession.n).toBe(2);
    expect(r.actions.map(a => a.ref).sort()).toEqual(["ACT-002", "ACT-010"]);
    expect(r.toValidate.map(t => t.ref)).toEqual(["CT_012"]);
    expect(cotechAlerts(doc, "b@x.fr", "2026-11-10", false)).toEqual({ actions: [], beforeSession: null, toValidate: [] });
  });
  test("changer la date garde la première et demande un commentaire", () => {
    const a = { due: "2026-11-10", status: "afaire" };
    expect(editAction(a, { due: "2026-11-20" }, "moi", "2026-11-24").error).toBeTruthy();
    const r = editAction(a, { due: "2026-11-20", note: "pièce en retard" }, "moi", "2026-11-24").action;
    expect(r.due).toBe("2026-11-20"); expect(r.due0).toBe("2026-11-10"); expect(r.hist[0]).toMatchObject({ by: "moi", t: "pièce en retard", due: "2026-11-20" });
    expect(editAction(r, { due: "2026-12-01", note: "x" }, "moi", "2026-11-25").action.due0).toBe("2026-11-10");
    expect(editAction({ status: "afaire" }, { due: "2026-11-20" }, "moi", "2026-11-24").action.due).toBe("2026-11-20"); // première date : pas de commentaire
  });
});

describe("import du tableur CoTech (v543)", () => {
  test("n'ajoute que ce qui manque, refuse un autre fichier", () => {
    const doc = { topics: { t1: { id: "t1", t: "modifié" } } };
    const r = importPatch(doc, { kind: "cotech-import", topics: { t1: { id: "t1", t: "ancien" }, t2: { id: "t2", t: "B" } }, actions: { a1: { id: "a1" } }, sessions: {} });
    expect(r.n).toEqual({ sessions: 0, topics: 1, actions: 1, fixed: 0 });
    expect(r.patch.topics).toEqual({ t2: { id: "t2", t: "B" } });
    expect(importPatch(doc, { topics: {} }).error).toBeTruthy();
  });
});

test("v551 : un nouvel import corrige le quoi / qui des actions venues du tableur, sans toucher au reste", () => {
  const doc = { actions: { a1: { id: "a1", by: "Tableur CoTech", t: "Achats", whoName: "Stock carter", who: "x@y", status: "encours" }, a2: { id: "a2", by: "Gab", t: "A", whoName: "B" } }, topics: { t1: { id: "t1", type: "Coût" } } };
  const r = importPatch(doc, { kind: "cotech-import", actions: { a1: { id: "a1", t: "Stock carter", whoName: "Achats" }, a2: { id: "a2", t: "Z", whoName: "Y" } }, topics: { t1: { id: "t1", type: "Quick win" } }, sessions: {} });
  expect(r.patch.actions.a1).toEqual({ t: "Stock carter", whoName: "Achats" });
  expect(r.patch.actions.a2).toBeUndefined();
  expect(r.patch.topics.t1).toEqual({ type: "Quick win" });
  expect(r.n.fixed).toBe(2);
});

test("v555 : une action à plusieurs porteurs apparaît dans « mes actions » de chacun", () => {
  const { withWhos, whosOf, mineOf } = require("./cotech");
  const a = withWhos({ id: "a1", status: "afaire" }, [{ email: "A@x.fr", name: "Alix" }, { email: "b@x.fr", name: "Béa" }]);
  expect(a).toMatchObject({ who: "a@x.fr", whoName: "Alix, Béa", whos: ["a@x.fr", "b@x.fr"] });
  expect(mineOf({ actions: { a1: a } }, "B@x.fr").length).toBe(1);
  expect(whosOf({ who: "c@x.fr" })).toEqual(["c@x.fr"]);
});

describe("CoTech v591 : ordre de passage et renvois", () => {
  const { moveTopic, sessionTopics, lastRenvoi, actionKpis, histText } = require("./cotech");
  const doc = { sessions: { s2: { id: "s2", n: 2, date: "2026-11-12" }, s3: { id: "s3", n: 3, date: "2026-11-26" } },
    topics: { a: { id: "a", ref: "CT_001", status: "go", prio: "P2", session: "s3", order: 0 }, b: { id: "b", ref: "CT_002", status: "go", prio: "P1", session: "s3", order: 1 },
      c: { id: "c", ref: "CT_003", status: "renvoye", prio: "P1", session: "s2" }, d: { id: "d", status: "avalider", session: "" } } };
  test("ordre d'une séance, sujets à valider exclus", () => {
    expect(sessionTopics(doc, "s3").map(t => t.id)).toEqual(["a", "b"]);
    expect(sessionTopics(doc, "").map(t => t.id)).toEqual([]);
  });
  test("renvoi vers une autre séance : historique et nouvel ordre", () => {
    const out = moveTopic(doc, doc.topics.c, "s3", 1, "Moi", "2026-11-20T10:00:00Z");
    expect(out[0]).toMatchObject({ id: "c", session: "s3", order: 1 });
    expect(out[0].hist).toEqual([{ at: "2026-11-20T10:00:00Z", by: "Moi", kind: "renvoi", from: "s2", to: "s3" }]);
    expect(out.slice(1).map(t => [t.id, t.order])).toEqual([["b", 2]]);
    expect(lastRenvoi(out[0]).from).toBe("s2");
    expect(histText(out[0].hist[0], Object.values(doc.sessions))).toBe("🔁 Renvoyé de CoTech N°2 à CoTech N°3");
  });
  test("réordonner dans la même séance : pas d'historique", () => {
    const out = moveTopic(doc, doc.topics.b, "s3", 0, "Moi", "x");
    expect(out.map(t => [t.id, t.order])).toEqual([["b", 0], ["a", 1]]);
    expect(out[0].hist).toBeUndefined();
  });
  test("retirer d'une séance", () => {
    expect(moveTopic(doc, doc.topics.a, "", 0, "Moi", "x")[0].hist[0].kind).toBe("retire");
  });
  test("chiffres des actions", () => {
    const acts = [{ status: "encours", due: "2026-11-01", at: "2026-11-25" }, { status: "afaire", due: "2026-12-01", at: "2026-11-01" },
      { status: "fait", hist: [{ at: "2026-11-10T08:00:00Z", status: "fait" }] }, { status: "fait", hist: [{ at: "2026-10-10T08:00:00Z", status: "fait" }] }];
    expect(actionKpis(acts, "2026-11-26")).toEqual({ open: 2, late: 1, stale: 1, doneMonth: 1 });
  });
});
