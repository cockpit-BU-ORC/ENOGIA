// Copie générée par scripts/sync-functions.js depuis src/ — ne pas modifier ici.
// v614 (maquette maquettes-design/v614-synthese-lundi-cdp.html ; demandé : « une synthèse pour les projets d'Emmy et de Clément chaque
// lundi matin à 10 h… un résumé des modifications entre la semaine n-1 et la semaine actuelle », « que moi ») — synthèse du lundi par
// chef de projet. Logique pure, partagée avec la fonction serveur syntheseCdpLundi (copie dans functions/shared par
// scripts/sync-functions.js) : aucun import hors de ./cashinLink, aucune API du navigateur.
// Comparaison : dates (arrivée, tests, départ) et état face à la photo du lundi précédent (snapshotOf) ; retards, commentaires,
// point de la semaine, livrables produit et finance datés depuis cette photo (à défaut : 7 jours).
import { statusOf, diffDays, addDays } from "./cashinLink.mjs";

export const CDP_DEFAULT = ["Emmy", "Clément"];
const ETATS = { SHIPPED: "Expédiée", MONTAGE: "Montage méca", ELEC: "Montage élec", TESTS: "Tests", PACKAGING: "Packaging", "En fabrication": "Fabrication FNR", STOCKAGE_EXT: "Stockage externe", "NOT ORDERED": "Non commandée", NON_DESIGNEE: "Design en cours", SLOT_LIBRE: "Slot libre", A_DEFINIR: "À définir" };
const FEUX = { planning: "Planning", cash: "Cash in", tech: "Technique", risques: "Risques", com: "Communication client" };
const FEU = { red: "à risque", yellow: "vigilance", green: "bon" };
const DATES = [["arrivee", "Arrivée"], ["tests", "Tests"], ["depart", "Départ"]];

const day = v => (v ? String(v).slice(0, 10) : "");
const fr = iso => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "—");
const x = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const base = pj => String(pj || "").split("-")[0];
const eur = v => Math.round(Number(v) || 0).toLocaleString("fr-FR").replace(/ | /g, " ") + " €";
const cut = (s, n = 110) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
const sgn = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n) + " j";

// clé de semaine « AAAA-SS » (ISO), comme la fiche projet
export function weekKey(iso) {
  if (!iso) return ""; const t = new Date(day(iso) + "T12:00:00Z"), n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n);
  const y = Date.UTC(t.getUTCFullYear(), 0, 1); return t.getUTCFullYear() + "-" + String(Math.ceil(((t - y) / 864e5 + 1) / 7)).padStart(2, "0");
}
// chef de projet d'un PJ : correction du site, puis synchro Suivi ORC, puis base (PJ exact, sinon même préfixe)
export function chefOf(pj, ctx) {
  const o = ((ctx.over || {})[pj] || {}).chefProjet, s = ((ctx.sync || {})[pj] || {}).chefProjet, B = ctx.base || {};
  const b = (B[pj] || B[Object.keys(B).find(k => base(k) === base(pj))] || {}).chefProjet;
  return String(o || s || b || "").trim();
}
const baseOf = (pj, ctx) => { const B = ctx.base || {}; return B[pj] || B[Object.keys(B).find(k => base(k) === base(pj))] || {}; };
const nomOf = (pj, ctx, row) => String(((ctx.over || {})[pj] || {}).nomProjet || ((ctx.sync || {})[pj] || {}).nomProjet || baseOf(pj, ctx).nomProjet || (row && row.nomProjet) || "").replace(/^—$/, "");
const de = n => (/^[aeiouyéèêàâîôûh]/i.test(String(n || "")) ? "d’" : "de ") + n; // « d'Emmy », « de Clément »
const etatOf = (pj, ctx, row) => (ctx.etat || {})[pj] || (row && row.etat) || "A_DEFINIR";
const etatLabel = (id, ctx) => { const e = (ctx.etatEdits || {})[id], c = (ctx.customEtats || []).find(z => z && z.id === id); return (e && e.label) || (c && c.label) || ETATS[id] || id; };
// v826 : partagés avec le connecteur MCP (src/mcpCockpit.js)
export const etatNameOf = (pj, ctx, row) => etatLabel(etatOf(pj, ctx, row), ctx);
export const etatIdOf = (pj, ctx, row) => etatOf(pj, ctx, row);
export const nomProjetOf = (pj, ctx, row) => nomOf(pj, ctx, row);
export const metaOf = (pj, ctx) => ({ ...baseOf(pj, ctx), ...((ctx.sync || {})[pj] || {}), ...((ctx.over || {})[pj] || {}) });

// photo de la semaine : dates et état de chaque PJ (enregistrée après chaque envoi automatique)
export function snapshotOf(ctx) {
  const snap = {};
  (ctx.rows || []).forEach(r => { if (r && r.pj) snap[r.pj] = { arrivee: day(r.arrivee), tests: day(r.tests), depart: day(r.depart), etat: etatOf(r.pj, ctx, r) }; });
  return snap;
}

// ── la synthèse : { from, to, week, chefs: [{ name, n, changed: [{ pj, nom, etat, items: [{ t, html, text, bad }] }], calm: [...] }], nums }
export function cdpWeeklyReport(ctx) {
  const today = ctx.today, prev = ctx.prev && ctx.prev.snap ? ctx.prev : null, from = prev && prev.at ? day(prev.at) : addDays(today, -7);
  const inWeek = iso => { const d = day(iso); return !!d && d >= from && d <= today; };
  const wk = weekKey(today), wkPrev = weekKey(addDays(today, -7));
  const nums = { pushed: 0, delayDays: 0, fin: 0, newLate: 0 }, initDep = {};
  (ctx.initial || []).forEach(r => { if (r && r.pj && r.depart) initDep[r.pj] = day(r.depart); });
  const cash = ((ctx.cashin && ctx.cashin.rows) || []).filter(r => r && !r.epc && !r.payeForce);
  const cashUsed = new Set();
  const chefs = (ctx.chefs && ctx.chefs.length ? ctx.chefs : CDP_DEFAULT).map(name => {
    const rows = (ctx.rows || []).filter(r => r && r.pj && fold(chefOf(r.pj, ctx)).startsWith(fold(name)));
    const changed = [], calm = [];
    rows.forEach(r => {
      const pj = r.pj, items = [], add = (t, html, text, bad, w) => items.push({ t, html, text, bad: !!bad, w: w || 0 });
      const p = prev && prev.snap[pj], etat = etatOf(pj, ctx, r);
      // dates
      if (p) { const parts = [], txt = [];
        DATES.forEach(([k, l]) => { const a = p[k] || "", b = day(r[k]); if (a === b || (!a && !b)) return;
          const g = a && b ? diffDays(a, b) : null; if (k === "depart" && g > 0) nums.pushed++;
          parts.push(l + " " + (a ? "<s style=\"color:#98A2B3\">" + fr(a) + "</s> → " : "") + "<b>" + (b ? fr(b) : "retirée") + "</b>" + (g ? " <span style=\"color:" + (g > 0 ? "#B8331A" : "#3B6620") + ";font-weight:600\">" + sgn(g) + "</span>" : ""));
          txt.push(l + " " + (a ? fr(a) + " → " : "") + (b ? fr(b) : "retirée") + (g ? " (" + sgn(g) + ")" : "")); });
        if (parts.length) add("Dates", parts.join(" · "), txt.join(" · "), /Départ [^·]*\+/.test(txt.join(" ")), 30);
        if (p.etat && p.etat !== etat) add("État", "<s style=\"color:#98A2B3\">" + x(etatLabel(p.etat, ctx)) + "</s> → <b>" + x(etatLabel(etat, ctx)) + "</b>", etatLabel(p.etat, ctx) + " → " + etatLabel(etat, ctx), false, 10); }
      // retards déclarés dans la semaine (et ce qui reste à expliquer)
      const dl = ((ctx.delays || {})[pj] || []), dw = dl.filter(d => inWeek(d.date));
      if (dw.length) { const n = dw.reduce((s, d) => s + (Number(d.days) || 0), 0); nums.delayDays += n;
        const drift = initDep[pj] && r.depart ? diffDays(initDep[pj], day(r.depart)) : null, rest = drift == null ? null : drift - dl.reduce((s, d) => s + (Number(d.days) || 0), 0);
        add("Retard", dw.map(d => "Déclaré <span style=\"color:#B8331A;font-weight:600\">+" + (Number(d.days) || 0) + " j</span> · " + x(d.type || "") + (d.note ? " <i style=\"color:#52607A\">« " + x(cut(d.note)) + " »</i>" : "")).join("<br>") + (rest > 0 ? " · reste <b>" + rest + " j</b> à expliquer" : ""),
          dw.map(d => "+" + (Number(d.days) || 0) + " j " + (d.type || "") + (d.note ? " « " + cut(d.note) + " »" : "")).join(" ; ") + (rest > 0 ? " · reste " + rest + " j à expliquer" : ""), true, 25); }
      // commentaires (hors privés)
      const cw = ((ctx.comments || {})[pj] || []).filter(c => c && !c.private && inWeek(c.date));
      if (cw.length) { const last = cw.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
        add("Commentaires", cw.length + " nouveau" + (cw.length > 1 ? "x" : "") + " · dernier de " + x(last.author || "?") + " : <i style=\"color:#52607A\">« " + x(cut(last.text)) + " »</i>", cw.length + " nouveau(x) · dernier de " + (last.author || "?") + " : « " + cut(last.text) + " »", false, 5); }
      // point de la semaine (fiche projet)
      const m = (ctx.over || {})[pj] || {}, W = m.weeks || {}, cur = W[wk], old = W[wkPrev], pp = [], pt = [];
      if (cur && old && cur.feux && old.feux) Object.keys(FEUX).forEach(k => { const a = old.feux[k], b = cur.feux[k]; if (a && b && a !== b) { pp.push(FEUX[k] + " <s style=\"color:#98A2B3\">" + (FEU[a] || a) + "</s> → <b>" + (FEU[b] || b) + "</b>"); pt.push(FEUX[k] + " " + (FEU[a] || a) + " → " + (FEU[b] || b)); } });
      const acts = (m.actions || []).filter(a => a && a.done && inWeek(a.doneAt)), newA = (m.actions || []).filter(a => a && !a.done && inWeek(a.createdAt)), risks = (m.mitigations || []).filter(a => a && inWeek(a.createdAt));
      if (acts.length) { pp.push(acts.length + " action" + (acts.length > 1 ? "s" : "") + " close" + (acts.length > 1 ? "s" : "") + " : <i style=\"color:#52607A\">« " + x(cut(acts[0].text, 70)) + " »</i>"); pt.push(acts.length + " action(s) close(s)"); }
      if (newA.length) { pp.push(newA.length + " nouvelle" + (newA.length > 1 ? "s" : "") + " action" + (newA.length > 1 ? "s" : "")); pt.push(newA.length + " nouvelle(s) action(s)"); }
      if (risks.length) { pp.push(risks.length + " nouveau" + (risks.length > 1 ? "x" : "") + " risque" + (risks.length > 1 ? "s" : "") + " : <i style=\"color:#52607A\">« " + x(cut(risks[0].risk, 70)) + " »</i>"); pt.push(risks.length + " nouveau(x) risque(s)"); }
      if (!cur && Object.keys(W).length && etat !== "SHIPPED") { const lastK = Object.keys(W).sort().pop(); pp.push("Point de la semaine <b>non rempli</b>" + (lastK ? " (dernier : semaine " + lastK.slice(5) + ")" : "")); pt.push("point de la semaine non rempli"); }
      // livrables produit (PJ ou projet de base)
      ((ctx.livrables || [])).filter(l => l && !l.deleted && (l.pj === pj || l.pj === base(pj))).forEach(l => {
        if (l.livre && inWeek(l.livreAt)) { pp.push("livrable « " + x(cut(l.nom, 50)) + " » <b>livré</b>"); pt.push("livrable « " + cut(l.nom, 50) + " » livré"); }
        else { const h = (l.hist || []).filter(z => z && inWeek(z.at)).pop(); if (h && h.d) { pp.push("livrable « " + x(cut(l.nom, 50)) + " » annoncé le " + fr(day(h.d))); pt.push("livrable « " + cut(l.nom, 50) + " » annoncé le " + fr(day(h.d))); } } });
      if (pp.length) add("Point", pp.join(" · "), pt.join(" · "), /non rempli/.test(pt.join(" ")), 8);
      // finance : jalons du PJ (ou du projet de base, comptés une seule fois)
      const fh = [], ft = []; let fbad = false;
      cash.filter(c => (c.pj === pj || c.pj === base(pj)) && !cashUsed.has(c.id || c.pj + c.jalon)).forEach(c => {
        const k = statusOf(c, today); let hit = false;
        if (inWeek(c.encReelle)) { fh.push(x(c.jalon || "Jalon") + " <b>payé</b> le " + fr(day(c.encReelle)) + " · " + eur(c.montant)); ft.push((c.jalon || "Jalon") + " payé le " + fr(day(c.encReelle)) + " · " + eur(c.montant)); nums.fin++; hit = true; }
        else if (inWeek(c.factReelle)) { fh.push(x(c.jalon || "Jalon") + " <b>facturé</b> le " + fr(day(c.factReelle)) + " · " + eur(c.montant) + (c.encPrevue ? " · échéance " + fr(day(c.encPrevue)) : "")); ft.push((c.jalon || "Jalon") + " facturé le " + fr(day(c.factReelle)) + " · " + eur(c.montant)); nums.fin++; hit = true; }
        if (k.k === "late" && c.encPrevue && day(c.encPrevue) >= from) { fh.push("<span style=\"color:#B8331A;font-weight:600\">" + x(c.jalon || "Jalon") + " · " + eur(c.montant) + " · paiement en retard de " + k.days + " j (nouveau)</span>"); ft.push((c.jalon || "Jalon") + " · paiement en retard de " + k.days + " j (nouveau)"); nums.newLate++; fbad = true; hit = true; }
        if (hit && c.pj === base(pj) && c.pj !== pj) cashUsed.add(c.id || c.pj + c.jalon); });
      if (fh.length) add("Finance", fh.join("<br>"), ft.join(" ; "), fbad, 20);
      const row = { pj, nom: nomOf(pj, ctx, r), etat: etatLabel(etat, ctx), items, w: items.reduce((s, i) => s + i.w + (i.bad ? 50 : 0), 0) };
      if (items.length) changed.push(row); else if (etat !== "SHIPPED") calm.push(row);
    });
    changed.sort((a, b) => b.w - a.w || String(a.pj).localeCompare(String(b.pj), "fr", { numeric: true }));
    calm.sort((a, b) => String(a.pj).localeCompare(String(b.pj), "fr", { numeric: true }));
    return { name, n: changed.length + calm.length, changed, calm };
  });
  return { from, to: today, week: wk.slice(5), weekPrev: wkPrev.slice(5), first: !prev, chefs, nums };
}

export const cdpSubject = rep => "Synthèse du lundi S" + rep.week + " · " + rep.chefs.map(c => c.name + " : " + c.changed.length + " projet" + (c.changed.length > 1 ? "s" : "") + " sur " + c.n + " " + (c.changed.length > 1 ? "ont" : "a") + " bougé").join(" · ");

export function cdpHtml(rep, { appUrl = "", beta = false } = {}) {
  const C = ["#4E79A7", "#F28E2B", "#E15759", "#76B7B2", "#59A14F", "#B07AA1", "#EDC948", "#FF9DA7", "#9C755F"];
  const tot = rep.chefs.reduce((s, c) => s + c.n, 0), ch = rep.chefs.reduce((s, c) => s + c.changed.length, 0);
  const num = (v, l, bad) => "<td style=\"width:25%;padding:4px\"><div style=\"background:#F3F5F8;border-radius:10px;padding:10px 12px\"><div style=\"font:600 20px Arial,sans-serif;color:" + (bad && v ? "#B8331A" : "#101828") + "\">" + v + "</div><div style=\"font-size:12px;color:#52607A\">" + l + "</div></div></td>";
  let i = 0;
  const pjBlock = p => { const c = C[i++ % C.length];
    return "<div style=\"border:1px solid #E4E8EF;border-left:4px solid " + c + ";border-radius:10px;padding:10px 12px;margin-top:10px\"><div><span style=\"font:600 13px Arial,sans-serif;background:#E9EDF3;border-radius:4px;padding:2px 6px\">" + x(p.pj) + "</span> <b>" + x(p.nom) + "</b> <span style=\"font-size:12px;color:#52607A\">" + x(p.etat) + "</span></div>"
      + "<table role=\"presentation\" style=\"width:100%;border-collapse:collapse;margin-top:6px\">" + p.items.map(it => "<tr><td style=\"width:96px;vertical-align:top;padding:4px 0;font-size:11px;font-weight:600;color:#52607A;border-top:1px solid #F1F3F7\">" + it.t + "</td><td style=\"padding:4px 0;font-size:13px;border-top:1px solid #F1F3F7;color:#101828\">" + it.html + "</td></tr>").join("") + "</table></div>"; };
  const chef = c => "<div style=\"border-top:3px solid #1B2A55;padding-top:12px;margin-top:22px\"><table role=\"presentation\" style=\"width:100%\"><tr><td style=\"font:600 17px Arial,sans-serif\">" + x(c.name) + "</td><td style=\"text-align:right;font-size:12px;color:#52607A\">" + c.n + " projet" + (c.n > 1 ? "s" : "") + " · " + c.changed.length + " avec du changement</td></tr></table>"
    + (c.changed.length ? c.changed.map(pjBlock).join("") : "<p style=\"font-size:13px;color:#52607A;margin:10px 0 0\">Aucun changement cette semaine</p>")
    + (c.calm.length ? "<p style=\"font-size:12px;color:#52607A;margin:10px 0 0\">Sans changement : " + c.calm.map(p => x(p.pj + (p.nom ? " " + p.nom : ""))).join(", ") + "</p>" : "") + "</div>";
  return "<!doctype html><html lang=\"fr\"><body style=\"margin:0;background:#E9EDF3;font:14px/1.45 Arial,sans-serif;color:#101828\"><div style=\"max-width:680px;margin:16px auto;background:#fff;border-radius:16px;overflow:hidden\">"
    + "<div style=\"background:#1B2A55;color:#fff;padding:18px 24px\"><div style=\"font-size:12px;color:#C9D3E6\">Cockpit BU ORC · synthèse du lundi" + (beta ? " · bêta" : "") + "</div><div style=\"font:600 20px Arial,sans-serif;margin-top:4px\">Ce qui a changé sur les projets " + rep.chefs.map(c => x(de(c.name))).join(" et ") + "</div><div style=\"font-size:13px;color:#C9D3E6;margin-top:4px\">Semaine " + rep.week + " (du " + fr(rep.from) + " au " + fr(rep.to) + ") face à la semaine " + rep.weekPrev + "</div></div>"
    + "<div style=\"padding:18px 24px\"><p style=\"margin:0 0 12px;color:#344054\">" + tot + " projet" + (tot > 1 ? "s" : "") + " suivis · " + ch + " avec du changement." + (rep.first ? " <b>Première synthèse</b> : les dates et les états seront comparés à partir de la semaine prochaine (photo prise aujourd'hui)." : "") + "</p>"
    + "<table role=\"presentation\" style=\"width:100%;border-collapse:collapse\"><tr>" + num(rep.nums.pushed, "départ" + (rep.nums.pushed > 1 ? "s" : "") + " repoussé" + (rep.nums.pushed > 1 ? "s" : ""), true) + num((rep.nums.delayDays ? "+" : "") + rep.nums.delayDays + " j", "de retards déclarés") + num(rep.nums.fin, "jalon" + (rep.nums.fin > 1 ? "s" : "") + " facturé" + (rep.nums.fin > 1 ? "s" : "") + " ou payé" + (rep.nums.fin > 1 ? "s" : "")) + num(rep.nums.newLate, "nouveau" + (rep.nums.newLate > 1 ? "x" : "") + " retard" + (rep.nums.newLate > 1 ? "s" : "") + " de paiement", true) + "</tr></table>"
    + rep.chefs.map(chef).join("") + "</div>"
    + "<div style=\"font-size:12px;color:#52607A;border-top:1px solid #E4E8EF;padding:12px 24px;background:#F8FAFC\">Comparaison : dates et états face à la photo du " + fr(rep.from) + " ; retards, commentaires (hors privés), point de la semaine, livrables produit et finance depuis cette date. " + (appUrl ? "<a href=\"" + x(appUrl) + "\" style=\"color:#0D3B66\">Ouvrir le Cockpit</a>" : "") + "</div></div></body></html>";
}

export function cdpText(rep, { appUrl = "" } = {}) {
  const L = ["Synthèse du lundi · semaine " + rep.week + " (du " + fr(rep.from) + " au " + fr(rep.to) + ")", ""];
  rep.chefs.forEach(c => { L.push(c.name + " : " + c.changed.length + " projet(s) avec du changement sur " + c.n);
    c.changed.forEach(p => { L.push("- " + p.pj + (p.nom ? " " + p.nom : "") + " (" + p.etat + ")"); p.items.forEach(it => L.push("    " + it.t + " : " + it.text)); });
    if (c.calm.length) L.push("  Sans changement : " + c.calm.map(p => p.pj).join(", ")); L.push(""); });
  if (appUrl) L.push(appUrl);
  return L.join("\n");
}
