// v870 : l'assistant propose, vous validez (maquette v870-assistant-et-visuel validée : « L'assistant »).
// Des règles, pas d'IA : chaque proposition dit ce qu'elle a vu, ce qu'elle propose, ce que ça change et comment c'est calculé ;
// rien ne s'écrit sans le clic de la personne, et l'écriture attend 5 s (« Annuler »). Jamais : publier, envoyer un mail, signer, supprimer.
// Deux sortes en V1 (ce que « À faire et prochaine échéance » ne fait pas déjà) :
//  · relance — une demande que j'ai faite, en retard, sans réponse ni relance depuis 2 jours → la relancer (setAsk { nudge }) ;
//  · referent — une machine qui arrive au banc sous 14 jours sans référent des tests → le testeur le moins chargé ces semaines-là.
import { allDemandes, isClosedAsk, lateDays } from "./demandes";
import { dateWords } from "./dateWords";

export const ASSIST_KINDS = [
  ["relance", "Relances de mes demandes en retard"],
  ["referent", "Référent des tests d'une machine qui arrive au banc"],
];
export const ASSIST_MAX = 3; // au plus 3 propositions à la fois (réglable : « Toutes »)
const DAY = 86400000;
const lc = s => String(s || "").trim().toLowerCase();
const isoOf = d => d.toLocaleDateString("sv-SE");
const addDays = (iso, n) => isoOf(new Date(new Date(iso + "T12:00:00").getTime() + n * DAY));
const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / DAY);

// ---- relances ----
export function relanceProposals({ comments, me, myName, today, nameOf }) {
  const m = lc(me), n = lc(myName); if (!n) return [];
  return allDemandes({ comments, rai: null, nameOf }).filter(x => x.src === "com" && lc(x.from) === n && !x.to.includes(m) && !isClosedAsk(x) && x.due && x.due < today
    && (!x.nudge || daysBetween(String(x.nudge).slice(0, 10), today) >= 2)).map(x => {
    const late = lateDays(x.due, today), last = x.nudge ? String(x.nudge).slice(0, 10) : "";
    return { id: "relance:" + x.pj + ":" + x.idx + ":" + (last || "0"), kind: "relance", pj: x.pj, idx: x.idx, late, due: x.due, to: x.toLabel, text: x.text, last, score: 100 + late,
      why: ["Vous avez demandé à " + (x.toLabel || "quelqu'un") + " pour le " + dateWords(x.due) + " : échéance dépassée de " + late + " j.", x.st === "pris" ? "La demande est prise mais pas encore faite." : "Pas de réponse (ni prise, ni faite, ni refusée).", last ? "Dernière relance le " + dateWords(last) + " (il y a " + daysBetween(last, today) + " j)." : "Jamais relancée.", "Relancer = la demande revient dans la cloche de " + (x.toLabel || "la personne") + " ; aucun mail."] };
  });
}

// ---- référent des tests ----
// arrivals : [{ pj, iso }] (machine attendue au banc, date des tests) ; plans : testsDoc.plans ; testers : [{ id, name }]
export function referentProposals({ arrivals, plans, testers, today, horizon = 14 }) {
  const T = (testers || []).filter(t => t && t.id && t.name && !t.off);
  if (!T.length) return [];
  const lim = addDays(today, horizon), all = arrivals || [];
  return all.filter(a => a.iso >= today && a.iso <= lim && !((plans || {})[a.pj] || {}).ref).map(a => {
    // charge d'un testeur : machines dont il est référent et qui passent au banc à 3 semaines au plus de celle-ci
    const near = all.filter(b => b.pj !== a.pj && Math.abs(daysBetween(a.iso, b.iso)) <= 21);
    const load = t => near.filter(b => ((plans || {})[b.pj] || {}).ref === t.id).length;
    const ranked = T.map(t => ({ t, n: load(t) })).sort((x, y) => x.n - y.n || x.t.name.localeCompare(y.t.name, "fr"));
    const best = ranked[0], days = daysBetween(today, a.iso);
    return { id: "referent:" + a.pj + ":" + best.t.id, kind: "referent", pj: a.pj, iso: a.iso, tester: best.t, n: best.n, others: ranked.slice(1, 3).map(r => r.t.name + " : " + r.n), score: 200 - days,
      why: [a.pj + " arrive au banc le " + dateWords(a.iso) + (days === 0 ? " (aujourd'hui)" : " (dans " + days + " j)") + ", sans référent des tests.", "Charge comptée : machines dont chacun est référent, au banc à 3 semaines au plus de celle-ci.", best.t.name + " : " + best.n + (best.n > 1 ? " machines" : " machine") + ", le moins chargé" + (ranked.length > 1 ? " (" + ranked.slice(1, 3).map(r => r.t.name + " : " + r.n).join(", ") + ")" : "") + ".", "Le suppléant ne change pas ; tout se modifie ensuite dans Tests."] };
  });
}

// ---- tri, réglages, journal ----
export function pickProposals(list, { ignored = {}, off = {}, all = false } = {}, max = ASSIST_MAX) {
  const L = (list || []).filter(p => !off[p.kind] && !ignored[p.id]).sort((a, b) => b.score - a.score);
  return { shown: all ? L : L.slice(0, max), total: L.length };
}
export const ASSIST_KEY = me => "enogia_assist_" + lc(me);
export const emptyAssist = () => ({ ignored: {}, off: {}, all: false, log: [] });
export function loadAssist(me) { try { const v = JSON.parse(localStorage.getItem(ASSIST_KEY(me)) || "null"); return v ? { ...emptyAssist(), ...v } : emptyAssist(); } catch (e) { return emptyAssist(); } }
export function saveAssist(me, st) { try { localStorage.setItem(ASSIST_KEY(me), JSON.stringify(st)); } catch (e) { /* rien */ } }
// une décision : "ok" (appliquée), "ignore" (avec un mot), "undo" (annulée après coup) ; le journal garde les 30 dernières
export function decide(st, p, act, why = "", at = new Date().toISOString()) {
  const log = [{ at, id: p.id, kind: p.kind, pj: p.pj, title: titleOf(p), act, why }, ...(st.log || [])].slice(0, 30);
  return { ...st, log, ignored: act === "ignore" || act === "ok" ? { ...(st.ignored || {}), [p.id]: at } : st.ignored };
}
export const titleOf = p => p.kind === "relance" ? "Relancer " + (p.to || "la demande") + " · " + p.pj : p.kind === "referent" ? p.tester.name + " référent des tests de " + p.pj : p.pj;
