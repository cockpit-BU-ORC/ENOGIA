// v605 (maquette v610 « Finance sans artefact » validée : « code moi la première version ») — calculs de la page Finance › Tableau complet
// repris de public/cashin.html (kpis, alertItems, dateAlert, renommer un PJ, ajouter un PJ / un jalon…) ; les règles d'édition d'un jalon
// restent celles de cashinModel.applyEdit. Fonctions pures, testées (cashBoardModel.test.js).
import { addDays, diffDays, statusOf, billDue, todayISO } from "./cashinLink";
import { applyEdit, newRow, paidAmount, punctual } from "./cashinModel";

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
  const fd = d => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(2, 4);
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
  const out = (rows || []).map(r => {
    if (r.id !== id) return r;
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
