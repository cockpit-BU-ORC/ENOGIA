// v294 : synchronisation Odoo → page Achats / Appro du Cockpit BU ORC (Cloud Functions Firebase, 2e génération).
// Lit les commandes d'achat dans Odoo (lecture seule) et écrit les PO dans planning/achats (production) et planning/beta_achats (bêta).
// La clé API est dans Secret Manager (secret ODOO_API_KEY) : jamais dans Firestore, dans la page ni dans le dépôt.
// Mode d'emploi : functions/LISEZMOI.md. Contrat des données : en tête de src/components/Achats.js.
"use strict";

const { setGlobalOptions } = require("firebase-functions/v2");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onDocumentUpdated, onDocumentWritten } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { readPurchases, clean } = require("./odoo");
const { buildPo, plan, summary } = require("./convert");

// Région : doit correspondre à l'emplacement de la base Firestore (eur3 → europe-west1). À changer ici si le déploiement le demande.
const REGION = "europe-west1";
const DOCS = ["achats", "beta_achats"];
const ODOO_KEY = defineSecret("ODOO_API_KEY");
const AUTHOR = "Synchronisation Odoo";
const LOCK_MS = 10 * 60 * 1000;      // une synchro « en cours » depuis moins de 10 min bloque la suivante
const MAX_DOC = 900 * 1024;          // Firestore : 1 Mio par document

setGlobalOptions({ region: REGION, maxInstances: 1, memory: "256MiB", timeoutSeconds: 300 });
initializeApp();
const db = getFirestore();

async function syncDoc(docId, why) {
  const ref = db.collection("planning").doc(docId), debut = new Date().toISOString();
  // verrou : pas deux synchronisations en même temps sur le même document
  const go = await db.runTransaction(async tx => {
    const s = await tx.get(ref); if (!s.exists) return null;
    const cur = (s.data() || {}).odooSync || {};
    if (cur.etat === "en_cours" && cur.debut && Date.now() - Date.parse(cur.debut) < LOCK_MS) return null;
    tx.update(ref, { odooSync: { ...cur, etat: "en_cours", debut, cle: !!ODOO_KEY.value() } });
    return s.data();
  });
  if (!go) { logger.info("Synchro ignorée (document absent ou déjà en cours)", { docId, why }); return; }
  const key = ODOO_KEY.value();
  const fin = (etat, extra) => ref.update({ odooSync: { etat, debut, fin: new Date().toISOString(), nb: 0, ajoutees: 0, maj: 0, annulees: 0, message: "", cle: !!key, ...extra } });
  try {
    const odoo = (go.params && go.params.odoo) || {};
    if (!key) return await fin("erreur", { message: "Clé API absente du serveur (secret ODOO_API_KEY)." });
    if (!odoo.domaine || !odoo.base || !odoo.login) return await fin("erreur", { message: "Connexion Odoo incomplète : renseigner le domaine, la base et l'identifiant dans Réglages." });
    const depuis = /^\d{4}-\d{2}-\d{2}$/.test(String(odoo.depuis || "")) ? odoo.depuis : "";
    const data = await readPurchases({ ...odoo, depuis, key });
    // lecture fraîche juste avant d'écrire (les achats ont pu affecter des PO pendant la lecture Odoo)
    const doc = (await ref.get()).data() || {};
    const fiches = odoo.seulementFiches ? new Set(Object.values(doc.projets || {}).map(f => String((f && f.projet) || "").trim()).filter(Boolean)) : null;
    const built = buildPo(data.orders, data.lines, data.products, { champProjet: odoo.champProjet, projetNames: data.projetNames, projetsFiches: fiches, now: new Date().toISOString() });
    const p = plan(doc, built, depuis);
    const after = { ...(doc.po || {}) }; Object.assign(after, p.set); p.del.forEach(id => delete after[id]);
    if (Buffer.byteLength(JSON.stringify({ ...doc, po: after }), "utf8") > MAX_DOC)
      return await fin("erreur", { message: "Trop de lignes de PO pour la page (limite de taille du document) : restreindre « Commandes depuis » ou cocher « Seulement les projets ayant une fiche machine »." });
    const writes = [...Object.entries(p.set).map(([id, v]) => ["po." + id, v]), ...p.del.map(id => ["po." + id, FieldValue.delete()])];
    for (let i = 0; i < writes.length; i += 400) await ref.update({ ...Object.fromEntries(writes.slice(i, i + 400)), updatedAt: new Date().toISOString(), updatedBy: AUTHOR });
    await fin("ok", { ...p.stats, message: summary(data, built, { depuis, fiches, champProjet: odoo.champProjet }) });
    logger.info("Synchro Odoo terminée", { docId, why, ...p.stats });
  } catch (e) {
    // v690 : limite Firestore de 40 000 entrées d'index par document (planning/achats = un seul document) → message utile
    const raw = clean(e && e.message, key), message = /too many index entries/i.test(raw) ? "Document Achats trop indexé pour Firestore (limite de 40 000 entrées d'index) : déployer les exemptions d'index (firestore.indexes.json) ou restreindre « Commandes depuis ». Détail : " + raw : raw;
    logger.error("Synchro Odoo en erreur", { docId, why, message });
    await fin("erreur", { message });
  }
}

// « Synchroniser maintenant » : la page écrit params.odooDemande ; on lance si la demande est nouvelle et plus récente que la dernière fin.
const onDemand = docId => onDocumentUpdated({ document: "planning/" + docId, secrets: [ODOO_KEY] }, async ev => {
  const before = (ev.data.before.data() || {}).params || {}, afterDoc = ev.data.after.data() || {}, after = afterDoc.params || {};
  const ask = after.odooDemande, last = (afterDoc.odooSync || {}).fin || "";
  if (!ask || ask === before.odooDemande || (last && String(last) >= String(ask))) return;
  await syncDoc(docId, "demande");
});
exports.odooSyncDemandeProd = onDemand("achats");
exports.odooSyncDemandeBeta = onDemand("beta_achats");

// Chaque nuit à 2 h (heure de Paris), pour chaque document dont « Synchronisation automatique chaque nuit » est cochée.
exports.odooSyncNuit = onSchedule({ schedule: "0 2 * * *", timeZone: "Europe/Paris", secrets: [ODOO_KEY] }, async () => {
  for (const id of DOCS) {
    const s = await db.collection("planning").doc(id).get();
    const odoo = s.exists && s.data().params && s.data().params.odoo;
    if (odoo && odoo.auto !== false && odoo.domaine) await syncDoc(id, "nuit");
  }
});

// ── v374 : fiche du lundi du Cash in ─────────────────────────────────────────────────────────────────────────
// Chaque lundi à 7 h (heure de Paris) si « Envoi automatique » est coché, et à la demande (« M'envoyer un test », « Envoyer maintenant »).
// Lit planning/cashin et planning/cashinWeekly (beta_ en bêta), calcule la fiche avec functions/shared/cashWeekly.mjs (copie de
// src/cashWeekly.js : mêmes chiffres que l'aperçu du site), envoie le mail (Google Workspace, SMTP) avec la courbe et le PDF de 3 pages.
// Secrets : MAIL_USER (adresse d'envoi @enogia.com) et MAIL_PASS (mot de passe d'application de ce compte) — jamais dans le dépôt.
const MAIL_USER = defineSecret("MAIL_USER"), MAIL_PASS = defineSecret("MAIL_PASS");
const APP_URL = "https://cockpit-bu-orc.github.io/ENOGIA";
const { buildPdf, curvePng, sendMail } = require("./weekly");
const parisToday = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());
const hideSecrets = (m, ...keys) => keys.reduce((s, k) => (k ? s.split(k).join("•••") : s), String(m || "Erreur inconnue")).slice(0, 300);

async function sendWeekly(pfx, kind, ask) {
  const wref = db.collection("planning").doc(pfx + "cashinWeekly"), at = ask ? ask.at : new Date().toISOString(), debut = new Date().toISOString();
  const w = await db.runTransaction(async tx => {
    const s = await tx.get(wref); const d = s.exists ? s.data() : {}; const cur = d.sent || {};
    if (cur.etat === "en_cours" && cur.debut && Date.now() - Date.parse(cur.debut) < LOCK_MS) return null;
    tx.set(wref, { sent: { ask: at, etat: "en_cours", debut } }, { merge: true }); return d;
  });
  if (!w) { logger.info("Fiche du lundi : envoi déjà en cours", { pfx, kind }); return; }
  const user = MAIL_USER.value(), pass = MAIL_PASS.value(), test = kind === "test";
  const M = await import("./shared/cashWeekly.mjs");
  const to = M.cleanRecipients(test ? (ask && ask.to) : w.recipients);
  const finish = async (ok, message, extra = {}) => {
    const history = (Array.isArray(w.history) ? w.history : []).concat([{ at: new Date().toISOString(), kind, n: to.length, ok, ...(ok ? {} : { err: message }) }]).slice(-30);
    await wref.set({ sent: { ask: at, etat: ok ? "ok" : "erreur", debut, fin: new Date().toISOString(), message, n: to.length }, history, ...extra }, { merge: true });
  };
  try {
    if (!user || !pass) return await finish(false, "Secrets MAIL_USER / MAIL_PASS absents du serveur.");
    if (!to.length) return await finish(false, "Aucun destinataire @enogia.com.");
    const cs = await db.collection("planning").doc(pfx + "cashin").get();
    if (!cs.exists) return await finish(false, "Cash in introuvable.");
    const rep = M.weeklyReport(cs.data(), parisToday(), w.last);
    const html = M.mailHtml(rep, { img: "cid:courbe", appUrl: APP_URL + (pfx ? "/beta" : "") + "/?p=cashin", beta: !!pfx });
    const pdf = await buildPdf(rep, M), png = curvePng(rep, M);
    await sendMail({ user, pass, to, subject: (test ? "[Test] " : "") + (pfx ? "[Bêta] " : "") + M.subject(rep), html, text: M.mailText(rep), png, pdf, pdfName: "Cash-in_S" + rep.week.w + "_" + rep.year + ".pdf" });
    await finish(true, "Envoyé à " + to.length + " destinataire" + (to.length > 1 ? "s" : ""), test ? {} : { last: M.snapshotOf(rep) });
    logger.info("Fiche du lundi envoyée", { pfx, kind, n: to.length });
  } catch (e) {
    const message = hideSecrets(e && e.message, pass);
    logger.error("Fiche du lundi en erreur", { pfx, kind, message });
    await finish(false, message);
  }
}
// Lundi 7 h : production seulement (la bêta s'essaie avec « M'envoyer un test »)
exports.cashWeeklyLundi = onSchedule({ schedule: "0 7 * * 1", timeZone: "Europe/Paris", memory: "512MiB", secrets: [MAIL_USER, MAIL_PASS] }, async () => {
  const s = await db.collection("planning").doc("cashinWeekly").get();
  if (s.exists && s.data().on) await sendWeekly("", "auto", null);
});
// À la demande : la page écrit ask = { at, by, test, to } ; on envoie si la demande est nouvelle et pas encore traitée
const weeklyOnDemand = pfx => onDocumentWritten({ document: "planning/" + pfx + "cashinWeekly", memory: "512MiB", secrets: [MAIL_USER, MAIL_PASS] }, async ev => {
  const before = ev.data.before && ev.data.before.exists ? ev.data.before.data() : {}, after = ev.data.after && ev.data.after.exists ? ev.data.after.data() : null;
  const ask = after && after.ask; if (!ask || !ask.at) return;
  if (before.ask && before.ask.at === ask.at) return;
  if (after.sent && after.sent.ask === ask.at) return;
  await sendWeekly(pfx, ask.test ? "test" : "manuel", ask);
});
exports.cashWeeklyDemandeProd = weeklyOnDemand("");
exports.cashWeeklyDemandeBeta = weeklyOnDemand("beta_");

// ── v448 : résumé du matin ───────────────────────────────────────────────────────────────────────────────────
// Du lundi au vendredi à 7 h 30 (heure de Paris) si « Résumé du matin » est activé (planning/digest.on, réglé par le propriétaire) :
// un mail par personne de Personnes et rôles qui a au moins une demande ouverte (commentaire avec échéance, action de RAI), avec
// les débuts de tests et les départs de la semaine. Calcul : functions/shared/digest.mjs (copie de src/digest.js). Mêmes secrets
// que la fiche du lundi. « M'envoyer un test » : la page écrit planning/digest.ask = { at, to } ; le test part même sans demande.
async function sendDigest(pfx, ask) {
  const P = db.collection("planning"), ref = P.doc(pfx + "digest"), today = parisToday(), user = MAIL_USER.value(), pass = MAIL_PASS.value();
  const fin = (ok, message, n) => ref.set({ sent: { at: new Date().toISOString(), day: today, ok, message, n: n || 0, ...(ask ? { ask: ask.at } : { auto: today }) } }, { merge: true });
  try {
    if (!user || !pass) return await fin(false, "Secrets MAIL_USER / MAIL_PASS absents du serveur.");
    const D = await import("./shared/digest.mjs");
    const get = async id => { const s = await P.doc(pfx + id).get(); return s.exists ? s.data() : {}; };
    const [profiles, com, mach, cur] = await Promise.all([get("profiles"), get("comments"), get("machines"), get("current")]);
    const ctx = { comments: com.byPj || {}, rai: mach.rai || {}, rows: cur.rows || [], today }, appUrl = APP_URL + (pfx ? "/beta" : "");
    const all = D.digestPeople(profiles), people = ask ? all.filter(p => p.email === String(ask.to || "").trim().toLowerCase()) : all;
    if (ask && !people.length) return await fin(false, "Adresse absente de Personnes et rôles.");
    const nodemailer = require("nodemailer"), tr = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    let n = 0;
    for (const p of people) { const d = D.digestFor(p, ctx); if (!d.dem.length && !ask) continue;
      await tr.sendMail({ from: { name: "Cockpit BU ORC", address: user }, to: p.email, subject: (ask ? "[Test] " : "") + (pfx ? "[Bêta] " : "") + D.digestSubject(d), html: D.digestHtml(d, { appUrl, beta: !!pfx }), text: D.digestText(d, { appUrl }) }); n++; }
    await fin(true, n ? "Envoyé à " + n + " personne" + (n > 1 ? "s" : "") : "Aucune demande ouverte : rien envoyé", n);
    logger.info("Résumé du matin", { pfx, n, test: !!ask });
  } catch (e) { const message = hideSecrets(e && e.message, pass); logger.error("Résumé du matin en erreur", { pfx, message }); await fin(false, message); }
}
// production seulement (la bêta s'essaie avec « M'envoyer un test ») ; un seul envoi automatique par jour
exports.resumeMatin = onSchedule({ schedule: "30 7 * * 1-5", timeZone: "Europe/Paris", secrets: [MAIL_USER, MAIL_PASS] }, async () => {
  const s = await db.collection("planning").doc("digest").get(), d = s.exists ? s.data() : {};
  if (d.on && !(d.sent && d.sent.auto === parisToday())) await sendDigest("", null);
});
const digestOnDemand = pfx => onDocumentWritten({ document: "planning/" + pfx + "digest", secrets: [MAIL_USER, MAIL_PASS] }, async ev => {
  const before = ev.data.before && ev.data.before.exists ? ev.data.before.data() : {}, after = ev.data.after && ev.data.after.exists ? ev.data.after.data() : null;
  const ask = after && after.ask; if (!ask || !ask.at || (before.ask && before.ask.at === ask.at) || (after.sent && after.sent.ask === ask.at)) return;
  await sendDigest(pfx, ask);
});
exports.resumeMatinDemandeProd = digestOnDemand("");
exports.resumeMatinDemandeBeta = digestOnDemand("beta_");

// ── v774 : mail à chaque demande ─────────────────────────────────────────────────────────────────────────────────
// (demandé : « quand il y a une demande pour une personne dans Cockpit, lui envoyer un mail pour qu'il l'ait dans sa boîte Gmail ENOGIA »)
// Une écriture des commentaires (demande = commentaire avec échéance) ou des machines (action de RAI nommée) envoie tout de suite un
// mail à chaque adresse @enogia.com nouvellement citée, ou relancée. Calcul : functions/shared/askMail.mjs (copie de src/askMail.js).
// Production : actif sauf si planning/digest.instant === false ; bêta : seulement si planning/beta_digest.instant === true (la copie
// production → bêta ne doit pas écrire aux gens). Une demande créée il y a plus de 3 jours n'envoie rien (restauration, reprise).
const askMailOf = (pfx, docId) => onDocumentWritten({ document: "planning/" + pfx + docId, secrets: [MAIL_USER, MAIL_PASS] }, async ev => {
  const after = ev.data && ev.data.after && ev.data.after.exists ? ev.data.after.data() : null; if (!after) return;
  const before = ev.data.before && ev.data.before.exists ? ev.data.before.data() : {};
  const P = db.collection("planning"), set = await P.doc(pfx + "digest").get(), on = set.exists ? set.data().instant : undefined;
  if (pfx ? on !== true : on === false) return;
  const M = await import("./shared/askMail.mjs");
  const pick = d => (docId === "comments" ? { comments: (d && d.byPj) || {} } : { rai: (d && d.rai) || {} });
  const mails = M.newAskMails(pick(before), pick(after), { now: new Date().toISOString() });
  if (!mails.length) return;
  const user = MAIL_USER.value(), pass = MAIL_PASS.value();
  if (!user || !pass) { logger.error("Mail des demandes : secrets MAIL_USER / MAIL_PASS absents", { pfx }); return; }
  try {
    const prof = await P.doc(pfx + "profiles").get(), D = await import("./shared/digest.mjs");
    const names = new Map(D.digestPeople(prof.exists ? prof.data() : {}).map(p => [p.email, p.name]));
    const tr = require("nodemailer").createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    const today = parisToday(), appUrl = APP_URL + (pfx ? "/beta" : "");
    for (const m of mails.slice(0, 20)) { const o = { name: names.get(m.to) || "", appUrl, today, beta: !!pfx };
      await tr.sendMail({ from: { name: "Cockpit BU ORC", address: user }, to: m.to, subject: (pfx ? "[Bêta] " : "") + M.askSubject(m), html: M.askHtml(m, o), text: M.askText(m, o) }); }
    logger.info("Mail des demandes", { pfx, docId, n: Math.min(mails.length, 20) });
  } catch (e) { logger.error("Mail des demandes en erreur", { pfx, message: hideSecrets(e && e.message, pass) }); }
});
exports.mailDemandesCommentairesProd = askMailOf("", "comments");
exports.mailDemandesCommentairesBeta = askMailOf("beta_", "comments");
exports.mailDemandesRaiProd = askMailOf("", "machines");
exports.mailDemandesRaiBeta = askMailOf("beta_", "machines");

// ── v614 : synthèse du lundi des chefs de projet ─────────────────────────────────────────────────────────
// Chaque lundi à 10 h (heure de Paris), sauf si planning/cdpWeekly.off : un mail au propriétaire (ou à planning/cdpWeekly.to) avec,
// pour chaque chef de projet suivi (cdpWeekly.chefs, défaut Emmy et Clément), ce qui a changé sur ses projets depuis le lundi précédent :
// dates et état (face à la photo enregistrée après l'envoi précédent, cdpWeekly.last), retards déclarés, commentaires, point de la
// semaine, livrables produit, finance. Calcul : functions/shared/cdpWeekly.mjs (copie de src/cdpWeekly.js). Mêmes secrets que la
// fiche du lundi. « M'envoyer un test » : la page écrit cdpWeekly.ask = { at } ; un test ne change pas la photo.
const CDP_TO = "gabriel.vincent@enogia.com";
async function sendCdpWeekly(pfx, ask) {
  const P = db.collection("planning"), ref = P.doc(pfx + "cdpWeekly"), user = MAIL_USER.value(), pass = MAIL_PASS.value(), today = parisToday();
  const fin = (ok, message, extra = {}) => ref.set({ sent: { at: new Date().toISOString(), day: today, ok, message, ...(ask ? { ask: ask.at } : { auto: today }) }, ...extra }, { merge: true });
  try {
    if (!user || !pass) return await fin(false, "Secrets MAIL_USER / MAIL_PASS absents du serveur.");
    const get = async id => { const x = await P.doc(pfx + id).get(); return x.exists ? x.data() : {}; };
    const [cfg, cur, ini, ov, sync, over, del, com, liv, cash] = await Promise.all(["cdpWeekly", "current", "initial", "overrides", "pjMetaSync", "pjMetaOverrides", "delays", "comments", "livrables", "cashin"].map(get));
    const W = await import("./shared/cdpWeekly.mjs"), B = await import("./shared/pjMetaBase.mjs");
    const to = String(cfg.to || CDP_TO).trim().toLowerCase();
    if (!/^[^@\s]+@enogia\.com$/.test(to)) return await fin(false, "Destinataire invalide (adresse @enogia.com attendue).");
    const ctx = { today, chefs: Array.isArray(cfg.chefs) && cfg.chefs.length ? cfg.chefs : W.CDP_DEFAULT, base: B.PJ_META, sync: sync.meta || {}, over: over.meta || {},
      rows: cur.rows || [], initial: ini.rows || [], etat: ov.etatChoice || {}, etatEdits: ov.etatEdits || {}, customEtats: ov.customEtats || [],
      delays: del.byPj || {}, comments: com.byPj || {}, livrables: Object.values(liv.items || {}), cashin: cash, prev: cfg.last || null };
    const rep = W.cdpWeeklyReport(ctx), appUrl = APP_URL + (pfx ? "/beta" : "");
    const tr = require("nodemailer").createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    await tr.sendMail({ from: { name: "Cockpit BU ORC", address: user }, to, subject: (ask ? "[Test] " : "") + (pfx ? "[Bêta] " : "") + W.cdpSubject(rep), html: W.cdpHtml(rep, { appUrl, beta: !!pfx }), text: W.cdpText(rep, { appUrl }) });
    await fin(true, "Envoyé à " + to, ask ? {} : { last: { at: new Date().toISOString(), snap: W.snapshotOf(ctx) } });
    logger.info("Synthèse du lundi envoyée", { pfx, test: !!ask });
  } catch (e) { const message = hideSecrets(e && e.message, pass); logger.error("Synthèse du lundi en erreur", { pfx, message }); await fin(false, message); }
}
// production seulement (la bêta s'essaie avec « M'envoyer un test ») ; un seul envoi automatique par lundi
exports.syntheseCdpLundi = onSchedule({ schedule: "0 10 * * 1", timeZone: "Europe/Paris", memory: "512MiB", secrets: [MAIL_USER, MAIL_PASS] }, async () => {
  const x = await db.collection("planning").doc("cdpWeekly").get(), d = x.exists ? x.data() : {};
  if (!d.off && !(d.sent && d.sent.auto === parisToday())) await sendCdpWeekly("", null);
});
const cdpOnDemand = pfx => onDocumentWritten({ document: "planning/" + pfx + "cdpWeekly", memory: "512MiB", secrets: [MAIL_USER, MAIL_PASS] }, async ev => {
  const before = ev.data.before && ev.data.before.exists ? ev.data.before.data() : {}, after = ev.data.after && ev.data.after.exists ? ev.data.after.data() : null;
  const ask = after && after.ask; if (!ask || !ask.at || (before.ask && before.ask.at === ask.at) || (after.sent && after.sent.ask === ask.at)) return;
  await sendCdpWeekly(pfx, ask);
});
exports.syntheseCdpDemandeProd = cdpOnDemand("");
exports.syntheseCdpDemandeBeta = cdpOnDemand("beta_");

// ── v413 : demandes de transport ClickUp → planning/transports et planning/beta_transports (accueil du Cockpit), toutes les 15 minutes
// Secret à créer par Gabriel : firebase functions:secrets:set CLICKUP_TOKEN (jeton personnel ClickUp, lecture de la liste SCCM › LOGISTIQUE V2)
const CLICKUP_TOKEN = defineSecret("CLICKUP_TOKEN");
const { buildTransports, readTasks: readClickup, LIST_URL: CLICKUP_LIST_URL } = require("./clickup");
exports.clickupTransports = onSchedule({ schedule: "every 15 minutes", timeZone: "Europe/Paris", secrets: [CLICKUP_TOKEN] }, async () => {
  const at = new Date().toISOString(), token = CLICKUP_TOKEN.value();
  let out;
  try {
    if (!token) throw new Error("Jeton absent du serveur (secret CLICKUP_TOKEN)");
    const items = buildTransports(await readClickup(token, at), at);
    out = { items, at, etat: "ok", message: Object.keys(items).length + " demande(s) lue(s)", liste: CLICKUP_LIST_URL };
  } catch (e) {
    logger.error("ClickUp : lecture impossible", { message: e && e.message });
    out = { at, etat: "erreur", message: String((e && e.message) || e).slice(0, 200) };
  }
  // en cas d'erreur, on garde les demandes déjà connues (merge sans « items »)
  for (const id of ["transports", "beta_transports"]) await db.collection("planning").doc(id).set(out, { merge: out.etat === "erreur" });
});

// ── v713 (audit §7 n° 6) : sauvegarde quotidienne de toute la base Firestore → Cloud Storage (sauvegardes/cockpit-AAAA-MM-JJ.json.gz),
// chaque nuit à 3 h (après la synchro Odoo de 2 h). 30 jours + 1 par mois sur 12 mois. Résultat dans planning/backupStatus
// (lu par le propriétaire) ; e-mail au propriétaire seulement en cas d'échec. Mode d'emploi : LISEZMOI.md › Sauvegarde quotidienne.
const { runBackup } = require("./backup");
const BACKUP_TO = "gabriel.vincent@enogia.com";
exports.sauvegardeNuit = onSchedule({ schedule: "0 3 * * *", timeZone: "Europe/Paris", memory: "1GiB", timeoutSeconds: 540, secrets: [MAIL_USER, MAIL_PASS] }, async () => {
  const day = parisToday(), status = db.collection("planning").doc("backupStatus");
  try {
    const { getStorage } = require("firebase-admin/storage");
    const project = process.env.GCLOUD_PROJECT || "";
    const r = await runBackup({ db, bucket: getStorage().bucket(), day, project });
    logger.info("Sauvegarde quotidienne", r);
    await status.set({ last: { at: new Date().toISOString(), day, ok: true, ...r } }, { merge: true });
  } catch (e) {
    const message = String((e && e.message) || e).slice(0, 300);
    logger.error("Sauvegarde quotidienne en erreur", { message });
    try { await status.set({ last: { at: new Date().toISOString(), day, ok: false, message } }, { merge: true }); } catch (e2) { /* rien de plus */ }
    try {
      const user = MAIL_USER.value(), pass = MAIL_PASS.value();
      if (user && pass) await require("nodemailer").createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } })
        .sendMail({ from: { name: "Cockpit BU ORC", address: user }, to: BACKUP_TO, subject: "Sauvegarde du Cockpit en échec (" + day + ")",
          text: "La sauvegarde quotidienne de la base n'a pas pu se faire cette nuit.\n\nMessage : " + hideSecrets(message, pass) + "\n\nVoir les journaux de la fonction sauvegardeNuit dans la console Firebase." });
    } catch (e3) { logger.error("Sauvegarde : e-mail d'alerte impossible", { message: e3 && e3.message }); }
  }
});

// ── v715 (audit S5) : garde des commentaires — une écriture d'un compte qui réécrit le texte (auteur, date…) d'un commentaire existant,
// ou qui en supprime un sans être admin, est défaite : la liste d'origine revient. Trace dans planning/commentGuard (propriétaire).
// Les écritures du serveur (dont cette remise) ne sont pas contrôlées : pas de boucle.
const { onDocumentWrittenWithAuthContext } = require("firebase-functions/v2/firestore");
const { FieldPath } = require("firebase-admin/firestore");
const { guardComments, isAdminEmail } = require("./commentGuard");
const guardOf = pfx => onDocumentWrittenWithAuthContext({ document: "planning/" + pfx + "comments" }, async ev => {
  if (ev.authType !== "user" || !ev.data || !ev.data.before || !ev.data.before.exists) return;
  const before = (ev.data.before.data() || {}).byPj || {}, after = ev.data.after && ev.data.after.exists ? ((ev.data.after.data() || {}).byPj || {}) : {};
  let email = "";
  try { const { getAuth } = require("firebase-admin/auth"); email = ((await getAuth().getUser(ev.authId)) || {}).email || ""; } catch (e) { logger.warn("Garde des commentaires : compte introuvable", { authId: ev.authId }); }
  if (email.toLowerCase() === BACKUP_TO) return; // propriétaire : copie production → bêta, reprises
  const P = db.collection("planning");
  const get = async id => { const s = await P.doc(pfx + id).get(); return s.exists ? s.data() : {}; };
  const [acc, prof] = await Promise.all([get("access"), get("profiles")]);
  const { patch, events } = guardComments(before, after, isAdminEmail(email, acc, prof));
  if (!events.length) return;
  const args = []; Object.entries(patch).forEach(([pj, list]) => args.push(new FieldPath("byPj", pj), list));
  await P.doc(pfx + "comments").update(...args);
  const at = new Date().toISOString(), log = events.slice(0, 20).map(e => ({ ...e, at, by: email || "inconnu" }));
  logger.warn("Garde des commentaires : écriture défaite", { pfx, email, events: log });
  await P.doc(pfx + "commentGuard").set({ events: FieldValue.arrayUnion(...log), last: at }, { merge: true });
});
exports.gardeCommentairesProd = guardOf("");
exports.gardeCommentairesBeta = guardOf("beta_");

// ── v826 / v827 : connecteur MCP du Cockpit (lecture seule ; connexion Google ou jeton personnel) : functions/mcp.js, outils et droits dans functions/shared/mcpCockpit.mjs.
// Adresse : https://europe-west1-<projet>.cloudfunctions.net/mcpCockpit (bêta : mcpCockpitBeta, données planning/beta_*).
const { onRequest } = require("firebase-functions/v2/https");
const { makeMcp } = require("./mcp");
const loadShared = name => import("./shared/" + name + ".mjs");
const mcpOf = pfx => onRequest({ memory: "512MiB", timeoutSeconds: 60, cors: false, invoker: "public" }, // public : la porte est le jeton (mcp.js)
  makeMcp({ db, logger, pfx, fn: pfx ? "mcpCockpitBeta" : "mcpCockpit", appUrl: APP_URL + (pfx ? "/beta" : ""), today: parisToday, loadShared,
    verifyIdToken: t => require("firebase-admin/auth").getAuth().verifyIdToken(t) })); // v827 : connexion Google (OAuth)
exports.mcpCockpit = mcpOf("");
exports.mcpCockpitBeta = mcpOf("beta_");

// ── v832 : « Demander au Cockpit » — assistant documentaire (Claude lit les documents déposés par les admins et répond avec ses sources).
// functions/assistant.js ; droits et mise en forme dans functions/shared/assistantModel.mjs (copie de src/assistantModel.js, testé).
// Clé : secret ANTHROPIC_API_KEY (firebase functions:secrets:set ANTHROPIC_API_KEY), jamais dans la page ni le dépôt.
const ANTHROPIC_KEY = defineSecret("ANTHROPIC_API_KEY");
const { makeAssistant } = require("./assistant");
let anthropic = null;
const assistantOf = pfx => onRequest({ memory: "1GiB", timeoutSeconds: 300, cors: false, invoker: "public", secrets: [ANTHROPIC_KEY] }, // public : la porte est le jeton Firebase (assistant.js)
  (req, res) => {
    const A = require("@anthropic-ai/sdk");
    return makeAssistant({ db, logger, pfx, bucket: require("firebase-admin/storage").getStorage().bucket(), loadShared, FieldValue, toFile: A.toFile,
      getClient: () => (anthropic = anthropic || new A.default({ apiKey: String(ANTHROPIC_KEY.value() || "").trim(), authToken: null, maxRetries: 2, timeout: 280 * 1000 })),
      verifyIdToken: t => require("firebase-admin/auth").getAuth().verifyIdToken(t) })(req, res);
  });
exports.assistantCockpit = assistantOf("");
exports.assistantCockpitBeta = assistantOf("beta_");
