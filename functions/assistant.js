// v832 : « Demander au Cockpit » — assistant documentaire (fonction assistantCockpit, bêta : assistantCockpitBeta).
// Le site envoie le jeton Firebase de la personne (Authorization: Bearer) et une action en JSON :
//  - ask { q }                       : question → Claude lit les documents que la personne peut lire et répond avec ses sources
//  - report { q, a, note }           : « Signaler une erreur » sur une réponse
//  - open { id }                     : télécharger un document (s'il est lisible par la personne)
//  - add { name, data, text?, readers?, id? } : déposer (ou remplacer) un document — Admin de la page
//  - meta { id, name?, readers? }    : renommer, changer les lecteurs — Admin
//  - del { id }                      : retirer un document — Admin
//  - dismiss { kind, id }            : ranger une question sans réponse ou un signalement — Admin
// Données : planning/assistant (liste des documents, questions sans réponse, signalements, compteur d'usage sans nom),
// fichiers dans Cloud Storage (assistant/<préfixe>docs/), copie chez Anthropic (Files API, file_id). La clé API est un secret
// (ANTHROPIC_API_KEY) : jamais dans la page, Firestore ni le dépôt. Droits : functions/shared/assistantModel.mjs (testé dans src/).
"use strict";
const crypto = require("crypto");

const SITE_ORIGINS = ["https://cockpit-bu-orc.github.io", "http://localhost:3000"];
const RATE_MAX = 40, RATE_MS = 60 * 60 * 1000; // questions par personne et par heure
const MAX_LIST = 60; // questions sans réponse / signalements gardés
const bearerOf = req => { const m = String((req.headers && (req.headers.authorization || req.headers.Authorization)) || "").match(/^Bearer\s+(\S+)$/i); return m ? m[1] : ""; };
const rid = () => Date.now().toString(36) + crypto.randomBytes(3).toString("hex");
const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
// v832 : détail d'une erreur (sans jamais une clé) pour le journal et l'écran
const why = e => String((e && e.status ? e.status + " " : "") + ((e && e.message) || e)).replace(/sk-ant-[A-Za-z0-9_-]+/g, "sk-ant-…").replace(/\s+/g, " ").slice(0, 300);
const idOk = id => typeof id === "string" && /^[a-z0-9]{6,40}$/.test(id);
// nombre de pages d'un PDF (objets /Type /Page), sinon 1
const pdfPages = buf => { const s = buf.toString("latin1"); const n = (s.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length; return Math.max(1, n); };
const trimMap = (m, n) => Object.fromEntries(Object.entries(m || {}).sort((a, b) => String(b[1].at || "").localeCompare(String(a[1].at || ""))).slice(0, n));

class Fail extends Error { constructor(code, message) { super(message); this.code = code; } }

// makeAssistant({ db, logger, pfx, bucket, getClient, toFile, loadShared, verifyIdToken, FieldValue, now }) → gestionnaire (req, res)
function makeAssistant({ db, logger, pfx = "", bucket, getClient, toFile, loadShared, verifyIdToken, FieldValue, now = () => new Date() }) {
  const ref = db.collection("planning").doc(pfx + "assistant");
  const hits = new Map();
  const tooMany = email => { const t = now().getTime(), L = (hits.get(email) || []).filter(x => t - x < RATE_MS); L.push(t); hits.set(email, L); return L.length > RATE_MAX; };
  const path = (id, ext) => "assistant/" + pfx + "docs/" + id + "." + ext;
  const load = async () => {
    const [a, p, c] = await Promise.all(["assistant", "profiles", "access"].map(k => db.collection("planning").doc(pfx + k).get()));
    return { doc: a.exists ? a.data() || {} : {}, profiles: p.exists ? p.data() : {}, access: c.exists ? c.data() : {} };
  };

  async function ask(M, user, doc, body) {
    const q = str(body.q, M.MAX_Q); if (!q) throw new Fail(400, "Écrivez une question");
    if (tooMany(user.email)) throw new Fail(429, "Trop de questions en une heure : réessayez un peu plus tard");
    const docs = M.docsFor(doc.docs, user);
    if (!docs.length) return { answer: { parts: [{ text: "Aucun document n'est encore disponible pour vous : les admins de la page en déposent dans l'onglet Documents.", cites: [] }], sources: [], found: false, empty: true } };
    if (M.pagesOf(docs) > M.MAX_PAGES) throw new Fail(413, "Les documents dépassent ce que l'assistant peut lire d'un coup (" + M.MAX_PAGES + " pages) : un admin doit en retirer ou réserver certains à un rôle");
    const content = docs.map((d, i) => ({ type: "document", source: { type: "file", file_id: d.fileId }, title: d.name, citations: { enabled: true },
      ...(i === docs.length - 1 ? { cache_control: { type: "ephemeral" } } : {}) }));
    content.push({ type: "text", text: q });
    let msg;
    try {
      msg = await getClient().beta.messages.stream({ model: M.ASSIST_MODEL, max_tokens: 16000, system: M.ASSIST_SYSTEM, messages: [{ role: "user", content }],
        betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }).finalMessage();
    } catch (e) {
      const m = String((e && e.message) || e);
      logger.error("Assistant : appel à Claude en erreur : " + why(e));
      if (e && e.status === 400 && /too long|too many|pages|exceed/i.test(m)) throw new Fail(413, "Les documents dépassent ce que l'assistant peut lire d'un coup : un admin doit en retirer ou réserver certains à un rôle");
      if (e && e.status === 404 && /file/i.test(m)) throw new Fail(502, "Un document n'est plus disponible chez Anthropic : un admin doit le déposer à nouveau");
      throw new Fail(502, "L'assistant ne répond pas (" + why(e) + ")");
    }
    const answer = msg.stop_reason === "refusal"
      ? { parts: [{ text: "Cette question n'a pas pu être traitée. Reformulez-la ou demandez à un admin.", cites: [] }], sources: [], found: false }
      : M.answerOf(msg.content, docs);
    const u = msg.usage || {}, month = now().toISOString().slice(0, 7), at = now().toISOString();
    const upd = { usage: { [month]: { q: FieldValue.increment(1), in: FieldValue.increment((u.input_tokens || 0) + (u.cache_creation_input_tokens || 0)),
      cached: FieldValue.increment(u.cache_read_input_tokens || 0), out: FieldValue.increment(u.output_tokens || 0) } } };
    if (!answer.found && !answer.empty) upd.unanswered = { [rid()]: { q, at, role: user.role } }; // jamais de nom ni d'adresse
    await ref.set(upd, { merge: true });
    if (upd.unanswered && Object.keys(doc.unanswered || {}).length > MAX_LIST) await ref.update({ unanswered: trimMap({ ...doc.unanswered, ...upd.unanswered }, MAX_LIST) });
    return { answer };
  }

  async function add(M, user, doc, body) {
    const name = str(body.name, 160), ext = M.extOf(name), type = M.ASSIST_TYPES[ext];
    if (!type) throw new Fail(400, "Format non lu : PDF, Word (.docx), Excel (.xlsx) ou texte");
    const buf = Buffer.from(String(body.data || ""), "base64"); if (!buf.length) throw new Fail(400, "Fichier vide");
    if (buf.length > M.MAX_FILE) throw new Fail(413, "Fichier trop lourd (20 Mo au plus)");
    const text = ext === "pdf" ? "" : ext === "txt" ? buf.toString("utf8") : String(body.text || "");
    if (ext !== "pdf" && !text.trim()) throw new Fail(400, "Aucun texte lisible dans ce fichier");
    const old = body.id && (doc.docs || {})[body.id], id = old ? body.id : rid();
    if (body.id && !old) throw new Fail(404, "Document introuvable");
    const readers = Array.isArray(body.readers) ? body.readers.map(r => str(r, 40)).filter(Boolean).slice(0, 20) : old ? old.readers || [] : [];
    try { await bucket.file(path(id, ext)).save(buf, { contentType: type, resumable: false, metadata: { metadata: { email: user.email } } }); }
    catch (e) { logger.error("Assistant : stockage impossible : " + why(e)); throw new Fail(502, "Stockage du fichier impossible (" + why(e) + ")"); }
    if (text) await bucket.file(path(id, "txt")).save(Buffer.from(text, "utf8"), { contentType: "text/plain; charset=utf-8", resumable: false });
    let up;
    try { up = await getClient().files.upload({ file: await toFile(ext === "pdf" ? buf : Buffer.from(text, "utf8"), ext === "pdf" ? name : name.replace(/\.[^.]+$/, "") + ".txt", { type: ext === "pdf" ? type : "text/plain" }) }); }
    catch (e) { logger.error("Assistant : dépôt refusé par Claude : " + why(e)); throw new Fail(502, "Claude refuse le document (" + why(e) + ")"); }
    const meta = { name, ext, size: buf.length, pages: ext === "pdf" ? pdfPages(buf) : M.textPages(text), readers, at: now().toISOString(), by: user.name || user.email, state: "ok", fileId: up.id };
    await ref.set({ docs: { [id]: meta } }, { merge: true });
    if (old) {
      if (old.fileId && old.fileId !== up.id) await getClient().files.delete(old.fileId).catch(() => {});
      if (old.ext && old.ext !== ext) await bucket.file(path(id, old.ext)).delete().catch(() => {});
    }
    logger.info("Assistant : document déposé", { id, ext, pages: meta.pages, size: meta.size });
    return { id, doc: meta };
  }

  async function act(action, M, user, doc, body) {
    if (action === "ask") return ask(M, user, doc, body);
    if (action === "report") {
      await ref.set({ reports: { [rid()]: { q: str(body.q, M.MAX_Q), a: str(body.a, 1500), note: str(body.note, 500), at: now().toISOString(), role: user.role } } }, { merge: true });
      return { ok: true };
    }
    if (action === "open") {
      const d = idOk(body.id) && (doc.docs || {})[body.id];
      if (!d || !M.docReadable(d, user)) throw new Fail(404, "Document introuvable");
      const [buf] = await bucket.file(path(body.id, d.ext)).download();
      return { name: d.name, type: M.ASSIST_TYPES[d.ext] || "application/octet-stream", data: buf.toString("base64") };
    }
    if (!user.manage) throw new Fail(403, "Réservé aux admins de la page Demander au Cockpit");
    if (action === "add") return add(M, user, doc, body);
    if (action === "meta") {
      const d = idOk(body.id) && (doc.docs || {})[body.id]; if (!d) throw new Fail(404, "Document introuvable");
      const ch = {}; if (body.name != null && str(body.name, 160)) ch.name = str(body.name, 160);
      if (Array.isArray(body.readers)) ch.readers = body.readers.map(r => str(r, 40)).filter(Boolean).slice(0, 20);
      await ref.set({ docs: { [body.id]: ch } }, { merge: true }); return { ok: true };
    }
    if (action === "del") {
      const d = idOk(body.id) && (doc.docs || {})[body.id]; if (!d) throw new Fail(404, "Document introuvable");
      await ref.update({ ["docs." + body.id]: FieldValue.delete() });
      if (d.fileId) await getClient().files.delete(d.fileId).catch(e => logger.warn("Assistant : fichier Anthropic non supprimé", { message: e && e.message }));
      await Promise.all([path(body.id, d.ext), path(body.id, "txt")].map(p => bucket.file(p).delete().catch(() => {})));
      return { ok: true };
    }
    if (action === "dismiss") {
      const kind = body.kind === "reports" ? "reports" : "unanswered"; if (!idOk(body.id)) throw new Fail(400, "Identifiant invalide");
      await ref.update({ [kind + "." + body.id]: FieldValue.delete() }); return { ok: true };
    }
    throw new Fail(400, "Action inconnue");
  }

  return async (req, res) => {
    const origin = String((req.headers && req.headers.origin) || "");
    if (SITE_ORIGINS.includes(origin)) { res.set("Access-Control-Allow-Origin", origin); res.set("Vary", "Origin"); res.set("Access-Control-Allow-Headers", "Authorization, Content-Type"); res.set("Access-Control-Allow-Methods", "POST, OPTIONS"); }
    if (req.method === "OPTIONS") return res.status(204).send("");
    const send = (code, v) => res.status(code).json(v);
    if (req.method !== "POST") return send(405, { error: "POST seulement" });
    try {
      const tok = bearerOf(req); if (!tok) throw new Fail(401, "Connexion requise");
      let who; try { who = await verifyIdToken(tok); } catch (e) { throw new Fail(401, "Connexion expirée : rechargez la page"); }
      const email = String((who && who.email) || "").toLowerCase();
      if (!who || !who.email_verified || !/@enogia\.com$/.test(email)) throw new Fail(403, "Compte ENOGIA requis");
      const body = req.body && typeof req.body === "object" ? req.body : {}, action = String(body.action || "");
      const M = await loadShared("assistantModel"), { doc, profiles, access } = await load(), user = M.assistUser({ email, profiles, access });
      if (!user.ask) throw new Fail(403, "La page Demander au Cockpit n'est pas ouverte à votre rôle");
      return send(200, await act(action, M, user, doc, body));
    } catch (e) {
      if (e instanceof Fail) return send(e.code, { error: e.message });
      logger.error("Assistant : erreur : " + why(e));
      return send(500, { error: "Erreur du serveur : " + why(e) });
    }
  };
}

module.exports = { makeAssistant, pdfPages };
