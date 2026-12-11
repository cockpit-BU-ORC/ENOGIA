// v696 (audit S9) : tests des règles Firestore avec l'émulateur (`npm run test:rules`, Java 11+ requis).
// Projet « demo-cockpit » : l'émulateur n'atteint jamais la vraie base. Adresses fictives, sauf celle du propriétaire (déjà dans firestore.rules).
// Chaque test part d'une base vide remplie sans règles (withSecurityRulesDisabled), puis essaie une lecture ou une écriture avec un compte.
const { test, before, after, beforeEach } = require("node:test");
const fs = require("fs");
const path = require("path");
const { initializeTestEnvironment, assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, addDoc, getDocs } = require("firebase/firestore");

const OWNER = "gabriel.vincent@enogia.com";
const ADMIN = "admin.test@enogia.com"; // v698 : rôle « direction » (Admin sur Planning et Projets), plus de liste managerEmails
const USER = "camille.test@enogia.com";
const OTHER = "lou.test@enogia.com";
const VAL = "valideur.test@enogia.com";
const key = m => m.replace(/[.#$[\]/]/g, "_");

// v698 (audit R1) : un seul système d'accès, le niveau du rôle (planning/access, toujours appliqué)
const PROFILES = { byEmail: { [key(VAL)]: { role: "cdp", cotech: "v" }, [key(USER)]: { role: "cdp" }, [key(ADMIN)]: { role: "direction" } } };
const ACCESS = { levels: { planning: { direction: "a", cdp: "r" }, projets: { direction: "a" }, finance: { direction: "w" }, assistant: { direction: "a", cdp: "r" }, achats: { cdp: "w" }, prodorc: { cdp: "w" }, turbines: { direction: "r" } } };
let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-cockpit", firestore: { rules: fs.readFileSync(path.join(__dirname, "..", "firestore.rules"), "utf8") } });
});
after(async () => { if (env) await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await seed({
    managerEmails: { emails: [OTHER] }, // ancienne liste des admins : ne compte plus (v698)
    access: ACCESS, beta_access: ACCESS, profiles: PROFILES, beta_profiles: PROFILES,
    current: { rows: [] }, cashin: { x: 1 }, retours: { items: {} }, capacite: { years: {} }, assistant: { docs: {}, unanswered: {} },
    comments: { byPj: { PJ901: [{ t: "ok" }] }, meta: 1 },
    machines: { pass: { PJ901: { cfg: {} } }, rai: { PJ901: { signs: { PROD: { by: "Lou", email: OTHER } } } }, photos: { PJ901: [{ id: "p1", email: OTHER }, { id: "p2", email: USER }] } },
    achats: { access: [OTHER], params: { odoo: { domaine: "odoo.exemple", base: "b", login: "l", protocole: "jsonrpc" } }, po: {} },
    cotech: { topics: {}, actions: {} },
    prodAtelier: { access: [OTHER], correcteurs: [] }, prodTurbines: { access: [OTHER] },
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
test("Admin sur Planning : écrit le planning, en production et en bêta", async () => {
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
test("Demander au Cockpit : documents lus par l'Admin de la page, écrits par le serveur seul", async () => {
  await assertFails(getDoc(P(as(USER), "assistant"))); // Lecture : pose des questions, ne voit pas la liste
  await assertSucceeds(getDoc(P(as(ADMIN), "assistant")));
  await assertSucceeds(getDoc(P(as(OWNER), "assistant")));
  await assertFails(setDoc(P(as(ADMIN), "assistant"), { docs: {} }));
  await assertFails(setDoc(P(as(OWNER), "assistant"), { docs: {} }));
});
test("Cash in : niveau sur Finance ; Capacité : propriétaire", async () => {
  await assertFails(getDoc(P(as(USER), "cashin")));
  await assertSucceeds(getDoc(P(as(ADMIN), "cashin")));
  await assertFails(getDoc(P(as(ADMIN), "capacite")));
  await assertSucceeds(getDoc(P(as(OWNER), "capacite")));
});
test("retours (ampoule) : lus par le propriétaire seul", async () => {
  await assertFails(getDoc(P(as(ADMIN), "retours")));
  await assertSucceeds(getDoc(P(as(OWNER), "retours")));
});
test("Production ORC : niveau du rôle, plus la liste « access »", async () => {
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
test("Achats : le niveau du rôle écrit (pas la liste), la connexion Odoo reste au propriétaire", async () => {
  await assertSucceeds(updateDoc(P(as(USER), "achats"), { po: { a: 1 } }));
  await assertFails(updateDoc(P(as(OTHER), "achats"), { po: { a: 1 } }));
  await assertFails(updateDoc(P(as(USER), "achats"), { "params.odoo.domaine": "autre.exemple" }));
  await assertSucceeds(updateDoc(P(as(OWNER), "achats"), { "params.odoo.domaine": "autre.exemple" }));
});

// v698 (audit R1) : les anciennes listes ne donnent plus aucun droit
test("anciennes listes : managerEmails et « access » ne comptent plus", async () => {
  await assertFails(setDoc(P(as(OTHER), "current"), { rows: [1] }));
  await assertFails(getDoc(P(as(OTHER), "cashin")));
  await assertFails(updateDoc(P(as(OTHER), "prodTurbines"), { x: 1 }));
  await assertFails(updateDoc(P(as(OTHER), "achats"), { po: { a: 1 } }));
  await assertFails(getDoc(P(as(OTHER), "prodAtelier")));
});
test("niveaux du rôle : Lecture ne suffit pas pour écrire", async () => {
  await assertSucceeds(getDoc(P(as(USER), "current")));
  await assertFails(setDoc(P(as(USER), "current"), { rows: [1] }));
  await seed({ access: { levels: { ...ACCESS.levels, planning: { cdp: "a" } } } });
  await assertSucceeds(setDoc(P(as(USER), "current"), { rows: [1] }));
  await assertSucceeds(setDoc(P(as(OWNER), "current"), { rows: [2] }));
});

test("journal par PJ : chacun ajoute ses entrées, personne ne les modifie (v712)", async () => {
  const e = { pj: "PJ901", src: "fab", t: "2026-12-06T10:00:00Z", by: "Camille", email: USER, ch: [{ k: "q", a: "1", b: "2" }], n: 1 };
  const ref = await assertSucceeds(addDoc(collection(as(USER), "pjlog"), e));
  await assertSucceeds(addDoc(collection(as(USER), "beta_pjlog"), e));
  await assertFails(addDoc(collection(as(USER), "pjlog"), { ...e, email: OTHER }));
  await assertFails(addDoc(collection(as(USER), "pjlog"), { ...e, src: "planning" }));
  await assertFails(addDoc(collection(as(USER), "pjlog"), { ...e, extra: 1 }));
  await assertFails(addDoc(collection(as("x@gmail.com"), "pjlog"), { ...e, email: "x@gmail.com" }));
  await assertSucceeds(getDocs(collection(as(OTHER), "pjlog")));
  await assertFails(updateDoc(doc(as(USER), "pjlog", ref.id), { n: 2 }));
  await assertFails(deleteDoc(doc(as(USER), "pjlog", ref.id)));
  await assertSucceeds(deleteDoc(doc(as(OWNER), "pjlog", ref.id)));
});

test("sauvegarde quotidienne : son état se lit par le propriétaire seul (v713)", async () => {
  await seed({ backupStatus: { last: { ok: true, file: "sauvegardes/cockpit-2026-12-06.json.gz" } } });
  await assertSucceeds(getDoc(P(as(OWNER), "backupStatus")));
  await assertFails(getDoc(P(as(ADMIN), "backupStatus")));
  await assertFails(getDoc(P(as(USER), "backupStatus")));
  await assertFails(setDoc(P(as(ADMIN), "backupStatus"), { last: {} }));
});

test("garde des commentaires : sa trace se lit par le propriétaire seul (v715)", async () => {
  await seed({ commentGuard: { events: [] } });
  await assertSucceeds(getDoc(P(as(OWNER), "commentGuard")));
  await assertFails(getDoc(P(as(ADMIN), "commentGuard")));
  await assertFails(setDoc(P(as(USER), "commentGuard"), { events: [] }));
});

test("jetons du connecteur MCP : propriétaire seul (v826)", async () => {
  await seed({ mcpTokens: { byHash: { abc: { email: "a@enogia.com" } } } });
  await assertSucceeds(getDoc(P(as(OWNER), "mcpTokens")));
  await assertSucceeds(setDoc(P(as(OWNER), "mcpTokens"), { byHash: {} }));
  await assertFails(getDoc(P(as(ADMIN), "mcpTokens")));
  await assertFails(getDoc(P(as(USER), "mcpTokens")));
  await assertFails(setDoc(P(as(ADMIN), "mcpTokens"), { byHash: {} }));
});

test("connexion du connecteur MCP : collection mcpAuth fermée à tous, propriétaire compris (v827)", async () => {
  await assertFails(getDoc(doc(as(OWNER), "mcpAuth", "tok_abc")));
  await assertFails(getDoc(doc(as(USER), "mcpAuth", "client_x")));
  await assertFails(setDoc(doc(as(OWNER), "mcpAuth", "tok_abc"), { email: "a@enogia.com" }));
  await assertFails(setDoc(doc(as(USER), "mcpAuth", "code_x"), { email: "a@enogia.com" }));
});

test("versions du livret : écrites par le propriétaire ou un admin des tests, lues par tous (v752)", async () => {
  await assertSucceeds(setDoc(P(as(OWNER), "testbook_v3"), { chapters: [] }));
  await assertSucceeds(getDoc(P(as(USER), "testbook_v3")));
  await assertFails(setDoc(P(as(USER), "testbook_v4"), { chapters: [] }));
  await assertFails(setDoc(P(as(OWNER), "testbook_vx"), { chapters: [] }));
  await seed({ access: { levels: { ...ACCESS.levels, tests: { cdp: "a" } } } });
  await assertSucceeds(setDoc(P(as(USER), "testbook_v4"), { chapters: [] }));
});

test("modèle de la RAI : écrit par le propriétaire ou un admin, lu par tous (v769)", async () => {
  await assertSucceeds(setDoc(P(as(OWNER), "raiModel"), { top: 1, log: [] }));
  await assertSucceeds(setDoc(P(as(ADMIN), "raiModel"), { top: 2, log: [] }));
  await assertSucceeds(getDoc(P(as(USER), "raiModel")));
  await assertFails(setDoc(P(as(USER), "raiModel"), { top: 3, log: [] }));
});

test("Onboarding RH : niveau du rôle (Accès par page) en plus de la liste de la page (v755)", async () => {
  await seed({ onboarding: { access: [OTHER], arrivees: {} } });
  await assertFails(getDoc(P(as(USER), "onboarding")));
  await assertSucceeds(getDoc(P(as(OTHER), "onboarding")));
  await seed({ access: { levels: { ...ACCESS.levels, onboarding: { cdp: "r" } } } });
  await assertSucceeds(getDoc(P(as(USER), "onboarding")));
  await assertFails(setDoc(P(as(USER), "onboarding"), { access: [OTHER], arrivees: { a: 1 } }));
  await seed({ access: { levels: { ...ACCESS.levels, onboarding: { cdp: "w" } } } });
  await assertSucceeds(setDoc(P(as(USER), "onboarding"), { access: [OTHER], arrivees: { a: 1 } }));
  await assertFails(setDoc(P(as(USER), "onboarding"), { access: [OTHER, USER], arrivees: { a: 1 } }));
});
