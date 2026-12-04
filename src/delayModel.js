// v695 (maquette v694 « B · Le fil du retard » avec la déclaration de « C », validée : « L'option B mais avec le cadran déclarer un
// retard du C ») : retards d'un PJ comparés au vrai décalage du départ.
//   décalage   = départ actuel du planning − départ initial (jours calendaires) ;
//   expliqués  = somme des jours déclarés (Manager › Retards, fiche projet) ;
//   à expliquer = décalage − expliqués (jamais négatif).
// Journal : déclarations et déplacements du départ relevés à chaque import du planning (changeLog : pjs[].departDelta, row.depart).
// Module pur (testé par delayModel.test.js).

const DAY = 864e5;
const d0 = iso => { const s = String(iso || "").slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null; const t = new Date(s + "T12:00:00").getTime(); return isNaN(t) ? null : t; };
const iso = t => new Date(t).toISOString().slice(0, 10);
export const daysBetween = (a, b) => { const x = d0(a), y = d0(b); return x == null || y == null ? null : Math.round((y - x) / DAY); };

// causes internes (à nous de corriger) et externes ; une cause ajoutée dans les réglages n'est ni l'une ni l'autre
const EXT = ["retard paiement fnr", "nc fnr", "retard fournisseur", "aléas planning client"];
const INT = ["nc interne", "retard études", "manque de main d'œuvre"];
export const causeSide = t => { const k = String(t || "").trim().toLowerCase(); return EXT.includes(k) ? "ext" : INT.includes(k) ? "int" : ""; };
export const SIDE_LABEL = { ext: "externe", int: "interne", "": "" };

export function delayModel({ pj, row, ini, delays, changeLog }) {
  const list = [...(delays || [])].filter(d => d && d.type).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const declared = list.reduce((a, d) => a + (Number(d.days) || 0), 0);
  const cur = row && row.depart ? String(row.depart).slice(0, 10) : "", init = ini && ini.depart ? String(ini.depart).slice(0, 10) : "";
  const drift = cur && init ? daysBetween(init, cur) : null;
  const unexplained = drift != null ? Math.max(0, drift - declared) : 0;
  const moves = [];
  (Array.isArray(changeLog) ? changeLog : []).forEach(e => { if (!e || !e.at) return; (e.pjs || []).forEach(p => {
    if (!p || p.pj !== pj || !p.departDelta || !(p.row && p.row.depart)) return;
    const to = String(p.row.depart).slice(0, 10), t = d0(to); if (t == null) return;
    moves.push({ k: "move", id: "m" + e.at, at: e.at, from: iso(t - p.departDelta * DAY), to, delta: p.departDelta }); }); });
  moves.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const events = [...list.map(d => ({ k: "decl", id: d.id, at: d.date || "", d })), ...moves].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  // par cause : jours, côté (interne / externe)
  const by = {}; list.forEach(d => { by[d.type] = (by[d.type] || 0) + (Number(d.days) || 0); });
  const causes = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([type, days]) => ({ type, days, side: causeSide(type) }));
  const ext = causes.filter(c => c.side === "ext").reduce((a, c) => a + c.days, 0), int = causes.filter(c => c.side === "int").reduce((a, c) => a + c.days, 0);
  // fenêtre de la frise : du plus ancien repère au plus récent, avec une marge
  const pts = [init, cur, ...list.map(d => String(d.date || "").slice(0, 10)), ...moves.map(m => String(m.at).slice(0, 10))].map(d0).filter(x => x != null);
  const span = pts.length ? { from: iso(Math.min(...pts) - 7 * DAY), to: iso(Math.max(...pts) + 7 * DAY) } : null;
  return { drift, declared, unexplained, init, cur, list, moves, events, causes, ext, int, other: declared - ext - int, span };
}
// position d'une date dans la frise (0–100 %)
export const posIn = (span, date) => { if (!span) return 0; const a = d0(span.from), b = d0(span.to), x = d0(date); if (a == null || b == null || x == null || b <= a) return 0; return Math.max(0, Math.min(100, (x - a) / (b - a) * 100)); };
// débuts de mois dans la fenêtre
export function monthsIn(span) {
  if (!span) return []; const a = new Date(span.from + "T12:00:00"), b = d0(span.to), out = [];
  const m = new Date(a.getFullYear(), a.getMonth() + 1, 1, 12); while (m.getTime() <= b && out.length < 36) { out.push(iso(m.getTime())); m.setMonth(m.getMonth() + 1); }
  return out;
}
