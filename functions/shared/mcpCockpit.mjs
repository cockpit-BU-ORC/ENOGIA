// Copie générée par scripts/sync-functions.js depuis src/ — ne pas modifier ici.
// v826 (note maquettes-design/mcp-cockpit-note.md, choix de Gabriel A3 · B2 · C1) : connecteur MCP du Cockpit — logique pure, partagée
// avec la fonction serveur mcpCockpit (copie dans functions/shared par scripts/sync-functions.js) : aucune API du navigateur.
// Lecture seule (C1 : jamais d'écriture). Aucun droit nouveau : chaque outil exige le niveau Lecture sur sa page (planning/access,
// comme canRead des règles Firestore) ; la fiche d'un PJ suit ficheAccess ; les montants seulement avec Finance (canCash, B2).
// Onboarding RH n'est jamais exposé. Les dates s'écrivent en mots, les états comme sur le site.
import { chefOf, etatNameOf, etatIdOf, nomProjetOf, metaOf } from "./cdpWeekly.mjs";

export const MCP_OWNER = "gabriel.vincent@enogia.com";
export const MCP_MAX = 50;
const lc = s => String(s || "").trim().toLowerCase();
const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const day = v => (v ? String(v).slice(0, 10) : "");
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
// date en mots (« 29 déc. », l'année seulement hors année en cours) — même écriture que dateWords, sans dépendre du fuseau du serveur
export const dw = (iso, today) => { const d = day(iso); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return "—"; const y = d.slice(0, 4), s = +d.slice(8, 10) + " " + MOIS[+d.slice(5, 7) - 1]; return y === String(today || "").slice(0, 4) ? s : s + " " + y; };
const diff = (a, b) => Math.round((Date.parse(day(b) + "T12:00:00Z") - Date.parse(day(a) + "T12:00:00Z")) / 864e5);
const sgn = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n) + " j";
const userKey = e => lc(e).replace(/[.#$[\]/]/g, "_");

// ── la personne qui demande : rôle (planning/profiles), niveau par page (planning/access), comme les règles Firestore
export function mcpUser({ email, profiles, access }) {
  const mail = lc(email), owner = mail === MCP_OWNER, p = (profiles && profiles.byEmail && profiles.byEmail[userKey(mail)]) || null;
  const removed = !!(p && p.removed), role = (p && p.role) || "autre", levels = (access && access.levels) || {};
  const lv = page => (owner ? "a" : ((levels[page] || {})[role] || "n"));
  const can = page => ["r", "w", "a"].includes(lv(page));
  const admin = owner || ["w", "a"].includes(lv("projets")); // = canEditMeta du site (fiche complète des admins)
  return { email: mail, name: (p && p.name) || "", role, owner, admin, removed, known: owner || !!p, lv, can, cash: owner || can("finance") };
}

// vue de la fiche d'un PJ : même règle que src/ficheAccess.js (full / atl / liste)
export function ficheView(user, meta) {
  const me = lc(user.name), chefs = [meta.chefProjet, ...(Array.isArray(meta.chefsExtra) ? meta.chefsExtra : [])].map(lc).filter(Boolean);
  const orc = meta.epc ? [lc(meta.chefOrc)].filter(Boolean) : chefs;
  if (user.owner || user.admin || (me && orc.includes(me))) return "full";
  if (user.role === "cdp") return "full";
  if (user.role === "atelier") return "atl";
  return "liste";
}

const ctxOf = data => ({ base: data.base || {}, sync: data.sync || {}, over: data.over || {}, etat: data.etat || {}, etatEdits: data.etatEdits || {}, customEtats: data.customEtats || [] });
const rowsOf = data => (data.rows || []).filter(r => r && r.pj);
const initDep = data => { const m = {}; (data.initial || []).forEach(r => { if (r && r.pj && r.depart) m[r.pj] = day(r.depart); }); return m; };
const shipped = (r, ctx) => etatIdOf(r.pj, ctx, r) === "SHIPPED";
function lineOf(r, data, today) {
  const ctx = ctxOf(data), m = metaOf(r.pj, ctx), nom = nomProjetOf(r.pj, ctx, r);
  return r.pj + (nom ? " · " + nom : "") + (m.pays && m.pays !== "—" ? " · " + m.pays : "") + (r.gamme ? " · " + r.gamme : "") + " · " + etatNameOf(r.pj, ctx, r) + (r.depart ? " · départ " + dw(r.depart, today) : "");
}
const cap = (list, n = MCP_MAX) => (list.length > n ? [...list.slice(0, n), "… et " + (list.length - n) + " autres"] : list);
const link = data => (data.appUrl ? "\nDans le Cockpit : " + data.appUrl : "");

// ── les outils (V1 : lecture seule) ─────────────────────────────────────────────────────────────────────────────────────────────
export const MCP_TOOLS = [
  { name: "chercher_pj", page: "planning", title: "Chercher un PJ",
    description: "Cherche des PJ (machines ORC) par numéro, nom de projet, client, pays ou gamme. Renvoie au plus 50 PJ avec leur état et leur date de départ.",
    inputSchema: { type: "object", properties: { texte: { type: "string", description: "Numéro (PJ411), nom de projet, pays ou gamme" }, expedies: { type: "boolean", description: "Inclure les machines déjà expédiées (non par défaut)" } }, required: ["texte"] },
    run: (a, data, user, today) => {
      const q = fold(a.texte), ctx = ctxOf(data);
      const hit = rowsOf(data).filter(r => (a.expedies || !shipped(r, ctx)) && fold([r.pj, nomProjetOf(r.pj, ctx, r), metaOf(r.pj, ctx).pays, r.gamme, chefOf(r.pj, ctx)].join(" ")).includes(q));
      if (!hit.length) return "Aucun PJ ne correspond à « " + a.texte + " »" + (a.expedies ? "" : " (machines expédiées exclues)") + ".";
      return hit.length + " PJ trouvé" + (hit.length > 1 ? "s" : "") + " :\n" + cap(hit.map(r => "- " + lineOf(r, data, today))).join("\n");
    } },
  { name: "fiche_pj", page: "planning", title: "Fiche d'un PJ",
    description: "Fiche d'un PJ : état, dates (arrivée, tests, départ, départ initial), décalage, et selon les droits de la personne : chef de projet, retards déclarés, dernier commentaire.",
    inputSchema: { type: "object", properties: { pj: { type: "string", description: "Numéro du PJ, par exemple PJ411 ou PJ337-2" } }, required: ["pj"] },
    run: (a, data, user, today) => {
      const want = lc(a.pj).replace(/\s+/g, ""), all = rowsOf(data), r = all.find(x => lc(x.pj) === want) || all.find(x => lc(x.pj).startsWith(want + "-"));
      if (!r) return "Le PJ « " + a.pj + " » n'est pas dans le planning publié.";
      const ctx = ctxOf(data), m = metaOf(r.pj, ctx), view = ficheView(user, m), ini = initDep(data)[r.pj];
      const out = [r.pj + " — " + (nomProjetOf(r.pj, ctx, r) || "projet sans nom"), "État : " + etatNameOf(r.pj, ctx, r)];
      if (m.pays && m.pays !== "—") out.push("Pays : " + m.pays);
      if (r.gamme) out.push("Gamme : " + r.gamme);
      out.push("Arrivée : " + dw(r.arrivee, today) + " · Tests : " + dw(r.tests, today) + " · Départ : " + dw(r.depart, today));
      if (view === "full") {
        if (ini && r.depart) { const d = diff(ini, r.depart); out.push("Départ initial : " + dw(ini, today) + (d ? " (décalage " + sgn(d) + ")" : " (à l'heure)")); }
        const chef = chefOf(r.pj, ctx); if (chef) out.push("Chef de projet : " + chef);
        const dl = ((data.delays || {})[r.pj] || []).filter(d => d && d.type), decl = dl.reduce((s, d) => s + (Number(d.days) || 0), 0);
        if (dl.length) { const drift = ini && r.depart ? diff(ini, r.depart) : null, rest = drift == null ? null : Math.max(0, drift - decl);
          out.push("Retards déclarés : " + decl + " j (" + dl.map(d => d.type + " " + (Number(d.days) || 0) + " j").join(", ") + ")" + (rest ? " · reste " + rest + " j à expliquer" : "")); }
        const com = ((data.comments || {})[r.pj] || []).filter(c => c && !c.private && c.text).sort((x, y) => String(y.date).localeCompare(String(x.date)))[0];
        if (com) out.push("Dernier commentaire (" + (com.author || "?") + ", " + dw(com.date, today) + ") : « " + String(com.text).replace(/\s+/g, " ").slice(0, 300) + " »");
      }
      return out.join("\n") + link(data);
    } },
  { name: "departs", page: "planning", title: "Départs à venir",
    description: "Machines dont le départ (expédition) tombe dans une période. Sans dates : les 30 prochains jours.",
    inputSchema: { type: "object", properties: { du: { type: "string", description: "Date de début AAAA-MM-JJ (aujourd'hui par défaut)" }, au: { type: "string", description: "Date de fin AAAA-MM-JJ (30 jours après le début par défaut)" } } },
    run: (a, data, user, today) => {
      const from = /^\d{4}-\d{2}-\d{2}$/.test(a.du || "") ? a.du : today;
      const to = /^\d{4}-\d{2}-\d{2}$/.test(a.au || "") ? a.au : new Date(Date.parse(from + "T12:00:00Z") + 30 * 864e5).toISOString().slice(0, 10);
      const ctx = ctxOf(data), L = rowsOf(data).filter(r => day(r.depart) >= from && day(r.depart) <= to).sort((x, y) => day(x.depart).localeCompare(day(y.depart)));
      const head = "Départs du " + dw(from, today) + " au " + dw(to, today) + " : ";
      if (!L.length) return head + "aucun.";
      const done = L.filter(r => shipped(r, ctx)).length;
      return head + L.length + (done ? " (dont " + done + " déjà expédiée" + (done > 1 ? "s" : "") + ")" : "") + "\n" + cap(L.map(r => "- " + dw(r.depart, today) + " · " + lineOf(r, data, today).replace(/ · départ .*$/, ""))).join("\n");
    } },
  { name: "retards", page: "planning", title: "PJ en retard",
    description: "PJ non expédiés dont le départ a glissé par rapport au planning initial : décalage, jours déclarés et reste à expliquer. Option : seulement ceux qui ont un retard pas encore expliqué.",
    inputSchema: { type: "object", properties: { a_expliquer: { type: "boolean", description: "Seulement les PJ dont une partie du retard n'est pas encore déclarée" } } },
    run: (a, data, user, today) => {
      const ctx = ctxOf(data), ini = initDep(data);
      const L = rowsOf(data).filter(r => !shipped(r, ctx) && ini[r.pj] && r.depart).map(r => {
        const drift = diff(ini[r.pj], r.depart), decl = ((data.delays || {})[r.pj] || []).filter(d => d && d.type).reduce((s, d) => s + (Number(d.days) || 0), 0);
        return { r, drift, decl, rest: Math.max(0, drift - decl) }; }).filter(x => x.drift > 0 && (!a.a_expliquer || x.rest > 0)).sort((x, y) => y.drift - x.drift);
      if (!L.length) return a.a_expliquer ? "Aucun retard à expliquer." : "Aucun PJ en retard sur son départ initial.";
      const full = user.owner || user.admin || user.role === "cdp";
      return L.length + " PJ en retard" + (a.a_expliquer ? " avec une part à expliquer" : "") + " :\n" + cap(L.map(x => "- " + x.r.pj + " · " + (nomProjetOf(x.r.pj, ctx, x.r) || "") + " · départ " + dw(x.r.depart, today) + " (" + sgn(x.drift) + ")" +
        (full ? " · déclarés " + x.decl + " j" + (x.rest ? " · reste " + x.rest + " j à expliquer" : "") : ""))).join("\n");
    } },
];

// outils que la personne peut voir (niveau Lecture sur la page source, compte connu et non retiré)
export const toolsFor = user => (!user || !user.known || user.removed ? [] : MCP_TOOLS.filter(t => user.can(t.page)));

// appel d'un outil → { text, isError }
export function callTool(name, args, data, user, today) {
  const t = MCP_TOOLS.find(x => x.name === name);
  if (!t) return { text: "Outil inconnu : " + name, isError: true };
  if (!toolsFor(user).includes(t)) return { text: "Vous n'avez pas accès à cette information dans le Cockpit.", isError: true };
  try { return { text: t.run(args || {}, data, user, today), isError: false }; }
  catch (e) { return { text: "Erreur pendant la lecture : " + String(e && e.message || e).slice(0, 200), isError: true }; }
}
