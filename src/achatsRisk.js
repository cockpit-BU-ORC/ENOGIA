// v711 (audit V690, §7 n° 1 « Alerte achats → planning ») : un PJ dont des achats arriveront après le lancement de sa production
// (ou ne sont pas encore commandés à l'approche de ce lancement) est à risque — dans la Liste, l'accueil du chef de projet et les KPI.
// Lignes d'achat du PJ par approLines (même statut que la page Achats / Appro) ; lancement = début de production du planning, sinon arrivée.
// Règle (écrite sous les blocs qui l'affichent) :
//   « après le lancement » : livraison attendue (date du PO) postérieure au lancement
//   « en retard »          : livraison attendue dépassée, pas encore livrée
//   « pas commandée »      : ligne à commander alors que le lancement est dans moins de NOT_ORDERED_DAYS jours (ou passé)
//   niveau « bad » si le lancement est passé ou si une ligne est en retard ; sinon « warn ».
import { approLines } from "./approBoard";

export const NOT_ORDERED_DAYS = 45;
export const ACHATS_RISK_RULE = "Une ligne d'achat du PJ non livrée compte si sa livraison attendue tombe après le début de production (sinon l'arrivée), si elle est en retard, ou si elle n'est pas commandée à moins de " + NOT_ORDERED_DAYS + " jours du début de production. Rouge si la production a commencé ou si une livraison est en retard";

const iso = v => { const s = String(v || ""); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : ""; };
const addDays = (d, n) => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

export function achatsRisk(achatsDoc, row, todayIso = new Date().toISOString().slice(0, 10)) {
  if (!achatsDoc || !row || !row.pj || row.etat === "SHIPPED" || row.etat === "SLOT_LIBRE") return null;
  const start = iso(row.debutProd) || iso(row.arrivee); if (!start) return null;
  const A = approLines(achatsDoc, row.pj, todayIso); if (!A || !A.lines.length) return null;
  const soon = start <= addDays(todayIso, NOT_ORDERED_DAYS);
  const lines = A.lines.filter(x => x.st !== "livre" && x.st !== "nc").map(x => {
    const why = x.late ? "retard" : x.due && x.due > start ? "apres" : x.st === "apasser" && soon ? "nonCmd" : "";
    return why ? { label: x.label || x.ref || "Ligne sans nom", ref: x.ref, po: x.po, due: x.due, why } : null;
  }).filter(Boolean);
  if (!lines.length) return null;
  const n = k => lines.filter(x => x.why === k).length;
  const counts = { retard: n("retard"), apres: n("apres"), nonCmd: n("nonCmd") };
  const level = start <= todayIso || counts.retard ? "bad" : "warn";
  const last = lines.map(x => x.due).filter(Boolean).sort().pop() || "";
  lines.sort((a, b) => ["retard", "apres", "nonCmd"].indexOf(a.why) - ["retard", "apres", "nonCmd"].indexOf(b.why) || String(b.due).localeCompare(String(a.due)));
  return { pj: row.pj, start, level, n: lines.length, counts, last, lines: lines.slice(0, 5) };
}

// phrase courte : « 3 livraisons après le lancement du 12/01 · 1 pas commandée »
const fr = d => (d ? d.slice(8, 10) + "/" + d.slice(5, 7) : "");
export function achatsRiskText(r) {
  if (!r) return "";
  const p = [];
  if (r.counts.retard) p.push(r.counts.retard + " livraison" + (r.counts.retard > 1 ? "s" : "") + " en retard");
  if (r.counts.apres) p.push(r.counts.apres + " livraison" + (r.counts.apres > 1 ? "s" : "") + " après le lancement du " + fr(r.start));
  if (r.counts.nonCmd) p.push(r.counts.nonCmd + " ligne" + (r.counts.nonCmd > 1 ? "s" : "") + " pas commandée" + (r.counts.nonCmd > 1 ? "s" : ""));
  return p.join(" · ");
}
