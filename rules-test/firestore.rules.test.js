// v696 (audit S9) : tests des règles Firestore avec l'émulateur (`npm run test:rules`, Java 11+ requis).
// Projet « demo-cockpit » : l'émulateur n'atteint jamais la vraie base. Adresses fictives, sauf celle du propriétaire (déjà dans firestore.rules).
// Chaque test part d'une base vide remplie sans règles (withSecurityRulesDisabled), puis essaie une lecture ou une écriture avec un compte.
const { test, before, after, beforeEach } = require("node:test");
const fs = require("fs");
const path = require("path");
const { initializeTestEnvironment, assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, updateDoc, deleteDoc } = require("firebase/firestore");

const OWNER = "gabriel.vincent@enogia.com";
const ADMIN = "admin.test@enogia.com";
const USER = "camille.test@enogia.com";
const OTHER = "lou.test@enogia.com";
const VAL = "valideur.test@enogia.com";
const key = m => m.replace(/[.#$[\]/]/g, "_");

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-cockpit", firestore: { rules: fs.readFileSync(path.join(__dirname, "..", "firestore.rules"), "utf8") } });
});
after(async () => { if (env) await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await seed({
    managerEmails: { emails: [ADMIN] }, beta_managerEmails: { emails: [ADMIN] },
    profiles: { byEmail: { [key(VAL)]: { role: "cdp", cotech: "v" }, [key(USER)]: { role: "cdp" } } },
    current: { rows: [] }, cashin: { x: 1 }, retours: { items: {} }, capacite: { years: {} },
    comments: { byPj: { PJ901: [{ t: "ok" }] }, meta: 1 },
    machines: { pass: { PJ901: { cfg: {} } }, rai: { PJ901: { signs: { PROD: { by: "Lou", email: OTHER } } } }, photos: { PJ901: [{ id: "p1", email: OTHER }, { id: "p2", email: USER }] } },
    achats: { access: [USER], params: { odoo: { domaine: "odoo.exemple", base: "b", login: "l", protocole: "jsonrpc" } }, po: {} },
    cotech: { topics: {}, actions: {} },
    prodAtelier: { access: [USER], correcteurs: [] },
  });
});
async function seed(docs) { await env.withSecurityRulesDisabled(async c => { const db = c.firestore(); for (const [id, d] of Object.entries(docs)) await setDoc(doc(db, "planning", id), d); }); }
const as = (email, verified = true) => env.authenticatedContext(email.replace(/\W/g, "_"), { email, email_verified: verified }).firestore();
const anon = () => env.unauthenticatedContext().firestore();
const P = (db, id) => doc(db, "planning", id);

// connexion
test("sans connexion : rien ne se lit", async () => { await assertFails(getDoc(P(anon(), "current"))); });
test("compte hors @enogia.com ou non vérifié : refusé", async () => {
  await assertFails(getDoc(P(as("x@gmail.com"), "current")));
  await assertFails(getDoc(P(as(USER, false), "current")));
});
test("compte ENOGIA : lit le planning, ne l'écrit pas", async () => {
  await assertSucceeds(getDoc(P(as(USER), "current")));
  await assertFails(setDoc(P(as(USER), "current"), { rows: [1] }));
});
test("admin (managerEmails) : écrit le planning, en production et en bêta", async () => {
  await assertSucceeds(setDoc(P(as(ADMIN), "current"), { rows: [1] }));
  await assertSucceeds(setDoc(P(as(ADMIN), "beta_current"), { rows: [1] }));
});
test("réglages du propriétaire : profils et admins", async () => {
  await assertSucceeds(setDoc(P(as(OWNER), "profiles"), { byEmail: {} }));
  await assertFails(setDoc(P(as(ADMIN), "profiles"), { byEmail: {} }));
  await assertFails(setDoc(P(as(USER), "managerEmails"), { emails: [USER] }));
});
test("toute autre collection : refusée", async () => {
  await assertFails(getDoc(doc(as(OWNER), "ailleurs", "x")));
  await assertFails(setDoc(doc(as(OWNER), "ailleurs", "x"), { a: 1 }));
});

// documents réservés
test("Cash in, Capacité : admins seulement", async () => {
  await assertFails(getDoc(P(as(USER), "cashin")));
  await assertSucceeds(getDoc(P(as(ADMIN), "cashin")));
  await assertFails(getDoc(P(as(USER), "capacite")));
  await assertSucceeds(getDoc(P(as(ADMIN), "capacite")));
});
test("retours (ampoule) : lus par le propriétaire seul", async () => {
  await assertFails(getDoc(P(as(ADMIN), "retours")));
  await assertSucceeds(getDoc(P(as(OWNER), "retours")));
});
test("Production ORC : liste « access » de prodAtelier", async () => {
  await assertSucceeds(getDoc(P(as(USER), "prodAtelier")));
  await assertFails(getDoc(P(as(OTHER), "prodAtelier")));
  await assertSucceeds(setDoc(doc(as(USER), "orc_items", "a"), { x: 1 }));
  await assertFails(setDoc(doc(as(OTHER), "orc_items", "a"), { x: 1 }));
  await assertFails(setDoc(doc(as(USER), "orc_timeCorrections", "a"), { x: 1 }));
  await assertFails(updateDoc(P(as(USER), "prodAtelier"), { access: [USER, OTHER] }));
});

// documents partagés (V568)
test("documents partagés : on ajoute, on ne vide ni ne supprime", async () => {
  await assertSucceeds(updateDoc(P(as(USER), "comments"), { "byPj.PJ902": [{ t: "nouveau" }] }));
  await assertFails(setDoc(P(as(USER), "comments"), { byPj: {} }));
  await assertFails(deleteDoc(P(as(ADMIN), "comments")));
  await assertSucceeds(deleteDoc(P(as(OWNER), "comments")));
});
test("accueil personnel : chacun le sien", async () => {
  await assertSucceeds(setDoc(P(as(USER), "homeMe_" + USER), { order: [] }));
  await assertFails(setDoc(P(as(USER), "homeMe_" + OTHER), { order: [] }));
});

// passeport machine : RAI, signatures, photos (V568, V691)
test("RAI : un compte ENOGIA remplit le PJ de lastPj, pas la configuration", async () => {
  await assertSucceeds(updateDoc(P(as(USER), "machines"), { "rai.PJ901.rows": { a: { ok: "OK" } }, lastPj: "PJ901" }));
  await assertFails(updateDoc(P(as(USER), "machines"), { "pass.PJ901.cfg": { x: 1 } }));
  await assertFails(updateDoc(P(as(USER), "machines"), { "rai.PJ901.rows": {}, "rai.PJ902.rows": {}, lastPj: "PJ901" }));
});
test("signatures : seul le signataire pose ou retire la sienne", async () => {
  await assertFails(updateDoc(P(as(USER), "machines"), { "rai.PJ901.signs.PROD": { by: "Camille", email: USER }, lastPj: "PJ901" }));
  const prod = { by: "Lou", email: OTHER };
  await assertSucceeds(updateDoc(P(as(USER), "machines"), { "rai.PJ901.signs": { PROD: prod, "Perf. industrielle": { by: "Camille", email: USER } }, lastPj: "PJ901" }));
  await assertFails(updateDoc(P(as(USER), "machines"), { "rai.PJ901.signs": { PROD: prod, "Perf. industrielle": { by: "Lou", email: OTHER } }, lastPj: "PJ901" }));
  await assertFails(updateDoc(P(as(USER), "machines"), { "rai.PJ901.signs": {}, lastPj: "PJ901" }));
  await assertSucceeds(updateDoc(P(as(ADMIN), "machines"), { "rai.PJ901.signs": {} }));
});
test("photos : on retire seulement la sienne, une à la fois", async () => {
  await assertSucceeds(updateDoc(P(as(USER), "machines"), { "photos.PJ901": [{ id: "p1", email: OTHER }], lastPj: "PJ901" }));
  await seed({ machines: { photos: { PJ901: [{ id: "p1", email: OTHER }, { id: "p2", email: USER }] } } });
  await assertFails(updateDoc(P(as(USER), "machines"), { "photos.PJ901": [{ id: "p2", email: USER }], lastPj: "PJ901" }));
  await assertSucceeds(updateDoc(P(as(USER), "machines"), { "photos.PJ901": [{ id: "p1", email: OTHER }, { id: "p2", email: USER }, { id: "p3", email: USER }], lastPj: "PJ901" }));
});

// CoTech (V573)
test("CoTech : un sujet proposé est « à valider », sans priorité ni séance", async () => {
  const t = { by: USER, status: "avalider", prio: "", session: "" };
  await assertSucceeds(updateDoc(P(as(USER), "cotech"), { "topics.t1": t, lastId: "t1" }));
  await assertFails(updateDoc(P(as(USER), "cotech"), { "topics.t2": { ...t, prio: "haute" }, lastId: "t2" }));
  await assertFails(updateDoc(P(as(USER), "cotech"), { "topics.t3": { ...t, by: OTHER }, lastId: "t3" }));
  await assertSucceeds(updateDoc(P(as(VAL), "cotech"), { "topics.t4": { ...t, by: VAL, status: "valide", prio: "haute" } }));
  await assertFails(deleteDoc(P(as(VAL), "cotech")));
});

// Achats : connexion Odoo (V569)
test("Achats : la liste « access » écrit, la connexion Odoo reste au propriétaire", async () => {
  await assertSucceeds(updateDoc(P(as(USER), "achats"), { po: { a: 1 } }));
  await assertFails(updateDoc(P(as(OTHER), "achats"), { po: { a: 1 } }));
  await assertFails(updateDoc(P(as(USER), "achats"), { "params.odoo.domaine": "autre.exemple" }));
  await assertSucceeds(updateDoc(P(as(OWNER), "achats"), { "params.odoo.domaine": "autre.exemple" }));
});

// accès par page (V305) : une fois activés, les anciennes listes ne comptent plus
test("accès par page activés : le niveau du rôle remplace la liste des admins", async () => {
  await seed({ access: { on: true, levels: { planning: { cdp: "a" }, finance: { cdp: "r" } } } });
  await assertFails(setDoc(P(as(ADMIN), "current"), { rows: [1] }));
  await assertSucceeds(setDoc(P(as(USER), "current"), { rows: [1] }));
  await assertSucceeds(getDoc(P(as(USER), "cashin")));
  await assertFails(setDoc(P(as(USER), "cashin"), { x: 2 }));
  await assertSucceeds(setDoc(P(as(OWNER), "current"), { rows: [2] }));
});
