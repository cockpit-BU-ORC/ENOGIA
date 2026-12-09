// v605 (maquette v610 « Finance sans artefact » validée : « code moi la première version ») — calculs de la page Finance › Tableau complet
// repris de public/cashin.html (kpis, alertItems, dateAlert, renommer un PJ, ajouter un PJ / un jalon…) ; les règles d'édition d'un jalon
// restent celles de cashinModel.applyEdit. Fonctions pures, testées (cashBoardModel.test.js).
import { addDays, diffDays, statusOf, billDue, todayISO } from "./cashinLink";
import { applyEdit, newRow, paidAmount, punctual } from "./cashinModel";
import { dateWords } from "./dateWords";

export const STATUS_KEYS = ["future", "tobill", "invoiced", "late", "paid"];
export const ST_LABEL = { epc: "EPC", future: "À venir", tobill: "À facturer", invoiced: "Facture émise", late: "En retard", paid: "Payé" };
export const CAUSES = ["Client – validation / documents tardifs", "Client – paiement tardif", "Client – changement de périmètre", "Fournisseur – retard de livraison", "Atelier / production", "Bureau d’études", "Essais / FAT / MES", "Transport / douane", "Administratif / facturation interne", "Autre (voir commentaire)"];
export const DATE_FIELDS = { factInit: "Facture initiale", factPrevue: "Facture prévue", factReelle: "Facture émise", encInit: "Encaissement initial", encPrevue: "Encaissement prévu", encReelle: "Paiement client" };

export const st = (r, today = todayISO()) => statusOf(r, today);
export const pjList = rows => { const s = []; (rows || []).forEach(r => { if (!s.includes(r.pj)) s.push(r.pj); }); return s.sort((a, b) => String(a).localeCompare(String(b), "fr", { numeric: true, sensitivity: "base" })); };
export const pjSum = (rows, pj) => (rows || []).reduce((s, r) => (r.pj === pj ? s + (Number(r.montant) || 0) : s), 0);
export const pjTotal = (doc, pj) => { const t = doc && doc.totals && doc.totals[pj]; return t > 0 ? t : pjSum(doc && doc.rows, pj); };
export const pctOf = (doc, r) => { const t = pjTotal(doc, r.pj); return r.montant && t ? Math.round(r.montant / t * 1000) / 10 : null; };

// Les 4 chiffres du haut (hors EPC et payés forcés)
export function boardKpis(rows, today = todayISO()) {
  const o = { paid: 0, paidN: 0, inv: 0, invN: 0, late: 0, lateN: 0, bill30: 0, bill30N: 0, rest: 0 }, limit = addDays(today, 30);
  (rows || []).forEach(r => {
    const a = Number(r.montant) || 0, s = st(r, today).k;
    if (r.epc || r.payeForce) return;
    if (s === "paid") { o.paid += paidAmount(r); o.paidN++; return; }
    o.rest += a;
    if (s === "invoiced" || s === "late") { o.inv += a; o.invN++; if (s === "late") { o.late += a; o.lateN++; } }
    else { const bd = billDue(r); if (bd && bd <= limit) { o.bill30 += a; o.bill30N++; } }
  });
  return o;
}

// « À traiter » : factures à émettre, paiements attendus, retards, sur l'horizon choisi (7, 15, 30 j, mois en cours « m0 », mois prochain « m1 »)
export function alertItems(rows, horizon = 15, today = todayISO()) {
  let lim, lo = "";
  if (typeof horizon === "number") lim = addDays(today, horizon);
  else { let y = +today.slice(0, 4), m = +today.slice(5, 7) + (horizon === "m1" ? 1 : 0); if (m > 12) { m -= 12; y++; } const mm = String(m).padStart(2, "0"); lim = y + "-" + mm + "-" + String(new Date(y, m, 0).getDate()).padStart(2, "0"); if (horizon === "m1") lo = y + "-" + mm + "-01"; }
  const fd = d => dateWords(d.slice(0, 10)); // v775 : date en mots
  const when = d => { const n = diffDays(today, d); return n === 0 ? "aujourd’hui" : "dans " + n + " j (le " + fd(d) + ")"; };
  const items = [];
  (rows || []).forEach(r => {
    const s = st(r, today), k = s.k;
    if (k === "paid" || k === "epc") return;
    if (k === "late") { if (!lo) items.push({ r, w: r.encPrevue ? diffDays(today, r.encPrevue) - 1 : -9999, kind: "late", txt: "Paiement en retard" + (s.days ? " de " + s.days + " j (prévu " + fd(r.encPrevue) + ")" : ""), bad: true }); }
    else if (k === "invoiced") {
      if (r.encPrevue && r.encPrevue >= today && r.encPrevue <= lim && r.encPrevue >= lo) items.push({ r, w: diffDays(today, r.encPrevue), kind: "pay", txt: "Paiement attendu " + when(r.encPrevue) });
    } else {
      const bd = billDue(r);
      if (bd && bd < today) { if (!lo) items.push({ r, w: diffDays(today, bd), kind: "bill", txt: "Facture à émettre depuis " + diffDays(bd, today) + " j", bad: true }); }
      else if (bd && bd <= lim && bd >= lo) items.push({ r, w: diffDays(today, bd), kind: "bill", txt: "Facture à émettre " + when(bd) });
      else if (k === "tobill" && !lo) items.push({ r, w: 0, kind: "bill", txt: "Facture à émettre" });
      if (r.encPrevue) {
        if (r.encPrevue < today) { if (!lo) items.push({ r, w: diffDays(today, r.encPrevue), kind: "late", txt: "Encaissement prévu le " + fd(r.encPrevue) + " dépassé (facture non émise)", bad: true }); }
        else if (r.encPrevue <= lim && r.encPrevue >= lo) items.push({ r, w: diffDays(today, r.encPrevue), kind: "pay", txt: "Encaissement prévu " + when(r.encPrevue) + " (facture à émettre avant)" });
      }
    }
  });
  return items.sort((a, b) => a.w - b.w);
}

// Repère de couleur d'une date encore ouverte : dépassée, sous 7 jours, sous 14 jours
export function dateAlert(r, f, today = todayISO()) {
  const d = r[f]; if (!d) return "";
  const open = !r.factReelle && !r.encReelle;
  const on = ((f === "factInit" || f === "encInit") && open && !r.factPrevue) || (f === "factPrevue" && open) || (f === "encPrevue" && !r.encReelle);
  if (!on) return "";
  if (d < today) return "over";
  if (d <= addDays(today, 7)) return "urgent";
  return d <= addDays(today, 14) ? "soon" : "";
}

// Modifier un jalon (règles de cashinModel + EPC, Produit, payé forcé, causes) → { rows, msg }
export function editRow(rows, id, f, v, today = todayISO()) {
  let msg = "";
  const at = id ? (rows || []).findIndex(r => r && r.id === id) : -1; // v609 : un seul jalon modifié, jamais sans identifiant
  const out = (rows || []).map((r, i) => {
    if (i !== at) return r;
    if (f === "produit" || f === "payeForce") { const n = { ...r }; if (v) n[f] = true; else delete n[f]; msg = f === "produit" ? (v ? "Jalon Produit : il remonte sur l'accueil du responsable produit" : "Jalon retiré de l'accueil du responsable produit") : (v ? "Jalon marqué payé (forcé) : il sort des suivis" : "Statut forcé retiré"); return n; }
    if (f === "causes") return { ...r, causes: v };
    if (f === "pj") { msg = "Jalon déplacé vers " + v; return { ...r, pj: v }; }
    const prev = r.encPrevue, prevInit = r.encInit, { row, autoDelai } = applyEdit(r, f, v, today);
    if (f === "epc") msg = v ? "Jalon EPC : hors suivi des factures et encaissements" : "Jalon réintégré dans le suivi";
    else if (autoDelai && f !== "delai") msg = "Délai de paiement de 30 j appliqué ; encaissements calculés";
    else if (f === "encReelle" && v) msg = "Jalon payé";
    else if (f === "factInit" && row.encInit !== prevInit && row.encInit) msg = "Encaissement initial calculé";
    else if (f === "delai" && (row.encInit !== prevInit || row.encPrevue !== prev)) msg = "Encaissements recalculés avec le nouveau délai";
    else if (f === "factReelle" && row.encPrevue !== prev) msg = "Encaissement prévu recalculé";
    return row;
  });
  return { rows: out, msg };
}
// Ajouter un jalon à un PJ (délai repris du dernier jalon, 30 j sinon), juste après ses jalons
export function addRowTo(rows, pj) {
  let last = -1; (rows || []).forEach((r, i) => { if (r.pj === pj) last = i; });
  const nr = newRow(pj, ""); nr.delai = last >= 0 && rows[last].delai != null ? rows[last].delai : 30;
  const out = [...(rows || [])]; out.splice(last + 1, 0, nr);
  return { rows: out, id: nr.id };
}
// Ajouter un PJ (« PJ??? » à renommer) avec un premier jalon
export function addPj(rows) {
  const used = new Set((rows || []).map(r => r.pj)); let n = 1, name = "PJ???"; while (used.has(name)) { n++; name = "PJ??? (" + n + ")"; }
  return { rows: [...(rows || []), newRow(name, "1er Jalon - Advance payment")], pj: name };
}
// Renommer un PJ : ses jalons, son nom, son montant et son responsable suivent ; refusé si le nom existe déjà
export function renamePj(doc, from, to) {
  const t = String(to || "").trim(); if (!t || t === from) return null;
  if ((doc.rows || []).some(r => r.pj === t)) return { error: "Le PJ « " + t + " » existe déjà" };
  const mv = o => { const n = { ...(o || {}) }; if (n[from] !== undefined) { n[t] = n[from]; delete n[from]; } return n; };
  return { doc: { ...doc, rows: doc.rows.map(r => (r.pj === from ? { ...r, pj: t } : r)), labels: mv(doc.labels), totals: mv(doc.totals), owners: mv(doc.owners) } };
}
export const lateToExplain = (r, today = todayISO()) => { const p = punctual(r, today); return p && p.k === "shift" ? p.d : 0; };
export const causesShort = r => (r.causes || []).filter(x => x.c).map(x => x.c.split(" – ")[0].split(" / ")[0] + (x.d ? " " + x.d + " j" : "")).join(" · ");

// ── v607 (maquette v612 « Finance, pilotage » validée : « code la V612 ») : délais de paiement, échéance, balance âgée, mois ──
const live = r => !r.epc && !r.payeForce;
const amt = r => Number(r.montant) || 0;
// date « initiale » d'un encaissement : initiale, à défaut prévue, à défaut reçue (même règle que monthKeys et l'export Excel)
const encIni = r => r.encInit || r.encPrevue || r.encReelle || "";
const factIni = r => r.factInit || r.factPrevue || r.factReelle || "";
// montant d'un jalon payé : montant reçu s'il est saisi
const got = r => (r.encReelle ? paidAmount(r) : amt(r));
const fdm = d => (d ? dateWords(d.slice(0, 10)) : "—"); // v775 : date en mots
// Délai réel d'un paiement : jours entre la facture émise et le paiement reçu
export const payDelay = r => (r && r.factReelle && r.encReelle ? diffDays(r.factReelle, r.encReelle) : null);
// Échéance d'un jalon, pour la colonne « Échéance » : { kind, days, text, sub, tone (bad / warn / ok / mut), w (tri : le plus urgent en haut) }
export function dueInfo(r, today = todayISO()) {
  const s = st(r, today), k = s.k;
  if (k === "epc") return { kind: "epc", text: "Géré par EPC", sub: "", tone: "mut", w: -2 };
  if (k === "paid") {
    if (r.payeForce) return { kind: "paid", text: "Payé (forcé)", sub: "", tone: "mut", w: -1 };
    const d = payDelay(r), ov = d == null || r.delai == null ? 0 : d - r.delai;
    return { kind: "paid", days: d, text: d == null ? "Payé le " + fdm(r.encReelle) : "Payé en " + d + " j", sub: r.delai != null ? "contrat " + r.delai + " j" + (ov > 0 ? " · +" + ov + " j" : "") : "", tone: ov > 5 ? "bad" : ov > 0 ? "warn" : "ok", w: -1 };
  }
  if (k === "late") return { kind: "late", days: s.days, text: "+" + s.days + " j de retard", sub: "échue le " + fdm(r.encPrevue) + " · facture du " + fdm(r.factReelle), tone: "bad", w: 1000 + s.days };
  if (k === "invoiced") {
    const d = r.encPrevue ? diffDays(today, r.encPrevue) : null;
    return { kind: "invoiced", days: d, text: d == null ? "Échéance à saisir" : d === 0 ? "Échéance aujourd’hui" : "Dans " + d + " j", sub: "facture émise il y a " + diffDays(r.factReelle, today) + " j", tone: d != null && d <= 7 ? "warn" : "mut", w: 500 - (d || 0) };
  }
  if (k === "tobill") return { kind: "tobill", days: s.days, text: "Facture à émettre", sub: s.days ? "depuis " + s.days + " j" : "aujourd’hui", tone: "bad", w: 900 + (s.days || 0) };
  const bd = billDue(r);
  if (!bd) return { kind: "future", text: "Date à saisir", sub: "", tone: "mut", w: 0 };
  const d = diffDays(today, bd);
  return { kind: "future", days: d, text: "Facture dans " + d + " j", sub: r.delai != null ? "puis " + r.delai + " j de délai" : "", tone: d <= 7 ? "warn" : "mut", w: 100 - d };
}
// Délai de paiement d'un PJ : moyenne des paiements reçus (facture émise → paiement), délai du contrat
export function clientDelay(rows, pj) {
  const L = (rows || []).filter(r => r.pj === pj && live(r) && payDelay(r) != null);
  if (!L.length) return null;
  const list = L.map(payDelay), withC = L.filter(r => r.delai != null);
  return { avg: Math.round(list.reduce((a, b) => a + b, 0) / L.length), ctr: withC.length ? Math.round(withC.reduce((a, r) => a + r.delai, 0) / withC.length) : null, n: L.length, list };
}
// Balance âgée : factures émises non payées, retard sur l'échéance (aujourd'hui − encaissement prévu)
export const AGE_BUCKETS = [["notdue", "Non échu"], ["d30", "1 à 30 j de retard"], ["d60", "31 à 60 j de retard"], ["d60p", "Plus de 60 j de retard"]];
export function agedBalance(rows, today = todayISO()) {
  const items = (rows || []).filter(live).filter(r => { const k = st(r, today).k; return k === "invoiced" || k === "late"; })
    .map(r => { const o = r.encPrevue ? diffDays(r.encPrevue, today) : 0; return { r, o, b: o <= 0 ? "notdue" : o <= 30 ? "d30" : o <= 60 ? "d60" : "d60p" }; })
    .sort((a, b) => b.o - a.o);
  const tot = items.reduce((s, x) => s + amt(x.r), 0), buckets = {};
  AGE_BUCKETS.forEach(([k]) => { const L = items.filter(x => x.b === k); buckets[k] = { s: L.reduce((s, x) => s + amt(x.r), 0), n: L.length }; });
  return { items, tot, buckets };
}
// Les six chiffres du haut de Finance
export function financeKpis(rows, today = todayISO()) {
  const b = boardKpis(rows, today), y = today.slice(0, 4), L = (rows || []).filter(live);
  const paidY = L.filter(r => r.encReelle && r.encReelle.slice(0, 4) === y).reduce((s, r) => s + paidAmount(r), 0);
  const endY = L.filter(r => { const d = r.encReelle || r.encPrevue; return d && d.slice(0, 4) === y; }).reduce((s, r) => s + (r.encReelle ? paidAmount(r) : amt(r)), 0);
  const endI = L.filter(r => encIni(r).slice(0, 4) === y).reduce((s, r) => s + amt(r), 0);
  const P = L.filter(r => payDelay(r) != null), withC = P.filter(r => r.delai != null);
  const avg = P.length ? Math.round(P.reduce((s, r) => s + payDelay(r), 0) / P.length) : null;
  const ctr = withC.length ? Math.round(withC.reduce((s, r) => s + r.delai, 0) / withC.length) : null;
  const onTime = withC.filter(r => payDelay(r) <= r.delai).length;
  const billLate = L.filter(r => { const s = st(r, today); return s.k === "tobill" && (s.days || 0) > 0; }).length;
  return { ...b, paidY, endY, endI, avg, ctr, payN: P.length, onTime, onTimeN: withC.length, billLate };
}
// Cumul de l'année : initial (encaissement initial) et réel puis prévu (paiement reçu, sinon encaissement prévu), mois par mois
export function yearCurve(rows, year, today = todayISO()) {
  const L = (rows || []).filter(live); let ci = 0, ca = 0;
  return Array.from({ length: 12 }, (_, i) => {
    const m = year + "-" + String(i + 1).padStart(2, "0");
    L.forEach(r => { if (encIni(r).startsWith(m)) ci += amt(r); const a = r.encReelle || r.encPrevue; if (a && a.startsWith(m)) ca += r.encReelle ? paidAmount(r) : amt(r); });
    return { m, ci, ca, past: m <= today.slice(0, 7) };
  });
}
// Encaissements attendus semaine par semaine (non payés), à partir du lundi de la semaine en cours ; + ce qui est déjà échu
export function weeksAhead(rows, today = todayISO(), n = 8) {
  const L = (rows || []).filter(r => live(r) && !r.encReelle);
  const dow = (new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7, mon = addDays(today, -dow);
  const weeks = Array.from({ length: n }, (_, i) => {
    const s = addDays(mon, i * 7), e = addDays(s, 6), W = L.filter(r => r.encPrevue && r.encPrevue >= s && r.encPrevue <= e && r.encPrevue >= today);
    return { s, inv: W.filter(r => r.factReelle).reduce((a, r) => a + amt(r), 0), fc: W.filter(r => !r.factReelle).reduce((a, r) => a + amt(r), 0), rows: W };
  });
  const lateRows = L.filter(r => r.encPrevue && r.encPrevue < today);
  return { weeks, late: lateRows.reduce((a, r) => a + amt(r), 0), lateRows };
}
// Cash par mois : colonnes de mois (mode « enc » = paiement reçu sinon encaissement prévu ; « fact » = facture émise sinon prévue),
// part de chaque colonne (paid / inv / fc / late), initial, écart cumulé, et cases PJ × mois
export function cashMonths(rows, mode = "enc", today = todayISO()) {
  const L = (rows || []).filter(r => live(r) && amt(r)), isE = mode === "enc";
  const keyOf = r => (isE ? r.encReelle || r.encPrevue : r.factReelle || r.factPrevue) || "", iniOf = r => (isE ? encIni(r) : factIni(r));
  // v609 (demandé : « une couleur rouge quand les jalons sont en retard ») : en retard = pas payé et encaissement prévu dépassé
  // (facture émise ou non) ; en facturation : facture pas émise et date de facture dépassée
  const kind = r => { const k = st(r, today).k; if (isE) { if (k === "paid") return "paid"; if (k === "late" || (r.encPrevue && r.encPrevue < today)) return "late"; return k === "invoiced" ? "inv" : "fc"; } if (r.factReelle) return "paid"; const bd = billDue(r); return bd && bd < today ? "late" : "fc"; };
  const ks = [...new Set(L.flatMap(r => [keyOf(r), iniOf(r)]).filter(Boolean).map(s => s.slice(0, 7)))].sort();
  const months = [];
  if (ks.length) for (let y = +ks[0].slice(0, 4), m = +ks[0].slice(5, 7); ;) { const k = y + "-" + String(m).padStart(2, "0"); months.push(k); if (k >= ks[ks.length - 1] || months.length > 120) break; m++; if (m > 12) { m = 1; y++; } }
  let cum = 0, cumI = 0;
  const cols = months.map(m => {
    const o = { m, init: 0, paid: 0, inv: 0, fc: 0, late: 0, rows: [] };
    L.forEach(r => { if (iniOf(r).startsWith(m)) o.init += amt(r); if (keyOf(r).startsWith(m)) { o[kind(r)] += got(r); o.rows.push(r); } });
    o.tot = o.paid + o.inv + o.fc + o.late; cum += o.tot; cumI += o.init; o.gap = cum - cumI; return o;
  });
  const pjs = pjList(L).map(pj => {
    const cells = {}; let tot = 0;
    months.forEach(m => { const R = L.filter(r => r.pj === pj && keyOf(r).startsWith(m)); if (!R.length) return; const s = R.reduce((a, r) => a + got(r), 0), k2 = R.map(kind); tot += s;
      // v782 (demandé : « une séparation plus claire quand il y a 2 jalons le même mois, 1 payé et l'autre en retard ») : la case garde
      // une part par statut (payé, facture émise, à facturer, en retard), dans cet ordre
      const parts = ["paid", "inv", "fc", "late"].map(k => { const P = R.filter((r, i) => k2[i] === k); return P.length ? { k, s: P.reduce((a, r) => a + got(r), 0), rows: P } : null; }).filter(Boolean);
      cells[m] = { s, rows: R, parts, k: k2.includes("late") ? "late" : k2.every(x => x === "paid") ? "paid" : k2.includes("inv") ? "inv" : "fc" }; });
    return { pj, cells, tot };
  }).filter(x => x.tot);
  const noDate = L.filter(r => !keyOf(r)).reduce((a, r) => a + amt(r), 0);
  return { months, cols, pjs, noDate, tot: cols.reduce((a, c) => a + c.tot, 0), init: cols.reduce((a, c) => a + c.init, 0) };
}
// Actions rapides du menu de statut → { rows, msg }
export function quickAction(rows, id, act, date, today = todayISO()) {
  const r = (rows || []).find(x => x.id === id); if (!r) return { rows, msg: "" };
  const name = r.pj + " · " + (r.jalon || "jalon"), ed = (f, v) => editRow(rows, id, f, v, today).rows;
  if (act === "fact") { const out = ed("factReelle", date), n = out.find(x => x.id === id); return { rows: out, msg: name + " : facture émise le " + fdm(date) + (n.encPrevue ? ", échéance " + fdm(n.encPrevue) : "") }; }
  if (act === "shift") return { rows: ed("factPrevue", date), msg: name + " : facture prévue le " + fdm(date) };
  if (act === "pay") { const d = r.factReelle ? diffDays(r.factReelle, date) : null; return { rows: ed("encReelle", date), msg: name + " : payé le " + fdm(date) + (d != null ? ", en " + d + " j" : "") }; }
  if (act === "promise") return { rows: ed("encPrevue", date), msg: name + " : paiement attendu le " + fdm(date) };
  if (act === "relance") return { rows: ed("note", (r.note ? r.note + " · " : "") + "Relance envoyée le " + fdm(today)), msg: name + " : relance notée dans le commentaire" };
  if (act === "unfact") return { rows: ed("factReelle", null), msg: name + " : facture émise retirée" };
  if (act === "unpay") return { rows: ed("encReelle", null), msg: name + " : paiement retiré" };
  if (act === "unforce") return { rows: ed("payeForce", false), msg: name + " : statut forcé retiré" };
  return { rows, msg: "" };
}
