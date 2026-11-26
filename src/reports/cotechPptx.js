// v591 (demandé : « que les sujets aient les infos de la slide Google et qu'on puisse extraire la slide ») : le PowerPoint d'une séance
// CoTech, à la forme du modèle « BU_ORC - CoTech n°X » — page de garde, ordre du jour (bloc, sujet, porteur, durée, décision), actions
// en cours, puis une slide par sujet (question à trancher, 01 situation, 02 enjeux, 03 proposition, 04 impacts, 05 décision et actions).
// Une seule slide pour « Télécharger la slide » d'un sujet. Chargé à la demande (import()) ; textes et cotes filtrés par safeDeck (V535).
import { safeDeck } from "./cdpPptx";
import { loadPptx } from "./pptxLoad";
import { ACT_ST, IMPACTS, sessionsOf, sessionTopics, actionsOf, isOpenAct, lastRenvoi } from "../cotech";

const C = { teal: "004659", teal2: "27A99E", wash: "E6F3F2", orange: "F1963B", ink: "1F2A30", mute: "5F6B73", hair: "CFE3E1", white: "FFFFFF", go: "2A9D6F", nogo: "D64541", renv: "E3A008" };
const FONT = "Roboto", TFONT = "Abel", W = 13.333, H = 7.5, MX = 0.5;
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "—");
const clip = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const c = t.slice(0, n - 1), sp = c.lastIndexOf(" "); return (sp > n * 0.6 ? c.slice(0, sp) : c) + "…"; };
const dur = t => (/deep/i.test(t.type || "") ? 10 : 4);
const bloc = t => (/deep/i.test(t.type || "") ? "Sujet de fond" : "Quick win");
const decision = t => ({ go: "GO", refuse: "NO GO", renvoye: "RENVOYÉ", clos: "Clos" }[t.status] || "À décider"); // v595 : la slide sert de support à la décision

function foot(s, sess, page) {
  s.addShape("line", { x: MX, y: H - 0.42, w: W - 2 * MX, h: 0, line: { color: C.hair, width: 0.75 } });
  s.addText("BU ORC · CoTech " + (sess ? "N°" + sess.n + " · " + fd(sess.date) : ""), { x: MX, y: H - 0.38, w: 6, h: 0.3, fontFace: FONT, fontSize: 9, color: C.mute });
  if (page) s.addText(String(page), { x: W - MX - 1, y: H - 0.38, w: 1, h: 0.3, fontFace: FONT, fontSize: 9, color: C.mute, align: "right" });
}
function band(s, title, right) {
  s.background = { color: C.white };
  s.addShape("rect", { x: 0, y: 0, w: W, h: 0.95, fill: { color: C.teal }, line: { color: C.teal } });
  s.addText(title, { x: MX, y: 0.12, w: W - 2 * MX - (right ? 4.2 : 0), h: 0.7, fontFace: TFONT, fontSize: 24, bold: true, color: C.white, valign: "middle", fit: "shrink" });
  if (right) s.addText(right, { x: W - MX - 4.2, y: 0.12, w: 4.2, h: 0.7, fontFace: FONT, fontSize: 11, color: C.white, align: "right", valign: "middle" });
}
const label = (s, t, x, y, w) => { s.addText(t, { x, y, w, h: 0.28, fontFace: FONT, fontSize: 10.5, bold: true, color: C.teal2, charSpacing: 1 }); s.addShape("line", { x, y: y + 0.3, w, h: 0, line: { color: C.teal2, width: 1 } }); };

function cover(pptx, sess, topics, sessions) {
  const s = pptx.addSlide(); s.background = { color: C.teal };
  s.addText("COTECH N°" + sess.n, { x: MX, y: 2.1, w: 9, h: 1.1, fontFace: TFONT, fontSize: 54, bold: true, color: C.white });
  s.addText(fd(sess.date) + "/" + String(sess.date).slice(0, 4), { x: MX, y: 3.15, w: 6, h: 0.6, fontFace: FONT, fontSize: 22, color: C.wash });
  s.addShape("rect", { x: MX, y: 3.95, w: 1.2, h: 0.06, fill: { color: C.orange }, line: { color: C.orange } });
  const renv = topics.filter(t => { const r = lastRenvoi(t); return r && r.to === sess.id; });
  const lines = [topics.length + " sujet" + (topics.length > 1 ? "s" : "") + " à l'ordre du jour"];
  if (renv.length) { const from = [...new Set(renv.map(t => { const x = sessions.find(z => z.id === lastRenvoi(t).from); return x ? "n°" + x.n : ""; }).filter(Boolean))]; lines.push(renv.length + " renvoyé" + (renv.length > 1 ? "s" : "") + " du CoTech " + from.join(", ")); }
  s.addText(lines.join("\n"), { x: MX, y: 4.2, w: 9, h: 0.9, fontFace: FONT, fontSize: 14, color: C.white });
  s.addText("Fiche complète avant le mardi précédant le CoTech", { x: MX, y: H - 0.8, w: 9, h: 0.4, fontFace: FONT, fontSize: 11, color: C.wash, italic: true });
}
const th = t => ({ text: t, options: { bold: true, color: C.white, fill: { color: C.teal }, fontFace: FONT, fontSize: 11 } });
const tdo = (t, o = {}) => ({ text: t, options: { fontFace: FONT, fontSize: 10.5, color: C.ink, ...o } });
function agenda(pptx, sess, topics, page) {
  const s = pptx.addSlide(); band(s, "Ordre du jour · CoTech N°" + sess.n, fd(sess.date));
  const rows = [[th("Bloc"), th("Sujet"), th("Porteur"), th("Durée"), th("Décision")],
    [tdo("Cadrage"), tdo("Ordre du jour, objectifs de la séance"), tdo("—"), tdo("2 min"), tdo("")],
    [tdo("Suivi"), tdo("Actions en cours"), tdo("—"), tdo("5 min"), tdo("")],
    ...topics.map(t => [tdo(bloc(t)), tdo(clip((t.ref ? t.ref + " · " : "") + t.t, 80)), tdo(clip(t.byName, 30)), tdo(dur(t) + " min"), tdo(decision(t), { bold: true, color: t.status === "go" ? C.go : t.status === "refuse" ? C.nogo : t.status === "renvoye" ? C.renv : C.ink })]),
    [tdo("Synthèse"), tdo("Décisions, actions et prochaine séance"), tdo("—"), tdo("3 min"), tdo("")]];
  const total = 10 + topics.reduce((a, t) => a + dur(t), 0);
  s.addTable(rows, { x: MX, y: 1.25, w: W - 2 * MX, colW: [1.8, 6.1, 2.3, 1.0, 1.133], border: { type: "solid", color: C.hair, pt: 0.75 }, rowH: 0.36, autoPage: false });
  s.addText("Durée totale : " + total + " min", { x: MX, y: H - 0.85, w: 5, h: 0.3, fontFace: FONT, fontSize: 11, color: C.mute });
  foot(s, sess, page);
}
function actionSlides(pptx, sess, doc, page) {
  const topics = Object.values(doc.topics || {}), open = actionsOf(doc).filter(isOpenAct);
  const chunks = []; for (let i = 0; i < Math.max(1, open.length); i += 12) chunks.push(open.slice(i, i + 12));
  chunks.forEach((L, k) => { const s = pptx.addSlide(); band(s, "Actions en cours · CoTech N°" + sess.n + (chunks.length > 1 ? " (" + (k + 1) + "/" + chunks.length + ")" : ""), open.length + " ouverte" + (open.length > 1 ? "s" : ""));
    if (!L.length) s.addText("Aucune action ouverte", { x: MX, y: 1.4, w: 8, h: 0.5, fontFace: FONT, fontSize: 14, color: C.mute });
    else s.addTable([[th("Sujet"), th("Qui"), th("Quoi"), th("Échéance"), th("Statut")], ...L.map(a => { const t = topics.find(x => x.id === a.topic), late = a.due && a.due < sess.date;
      return [tdo(t ? t.ref || clip(t.t, 20) : "—"), tdo(clip(a.whoName, 28)), tdo(clip(a.t, 90)), tdo(a.due ? fd(a.due) : "—", late ? { color: C.nogo, bold: true } : {}), tdo((ACT_ST[a.status] || ACT_ST.afaire)[0])]; })],
      { x: MX, y: 1.25, w: W - 2 * MX, colW: [1.4, 2.4, 6.0, 1.3, 1.233], border: { type: "solid", color: C.hair, pt: 0.75 }, rowH: 0.36, autoPage: false });
    foot(s, sess, page + k); });
  return chunks.length;
}
export function topicSlide(pptx, t, doc, sess, page) {
  const s = pptx.addSlide();
  band(s, (t.ref ? t.ref + " · " : "") + clip(t.t, 70), "Porteur : " + clip(t.byName, 26) + "\nGamme : " + (t.gamme || "toutes"));
  if (t.prio) { s.addShape("roundRect", { x: W - MX - 0.9, y: 1.08, w: 0.9, h: 0.34, fill: { color: C.orange }, line: { color: C.orange }, rectRadius: 0.17 });
    s.addText("Priorité " + t.prio, { x: W - MX - 1.9, y: 1.08, w: 1.0, h: 0.34, fontFace: FONT, fontSize: 9, color: C.mute, align: "right", valign: "middle" });
    s.addText(t.prio, { x: W - MX - 0.9, y: 1.08, w: 0.9, h: 0.34, fontFace: FONT, fontSize: 12, bold: true, color: C.white, align: "center", valign: "middle" }); }
  const cw = W - 2 * MX;
  label(s, "LA QUESTION À TRANCHER", MX, 1.1, cw - 2.1);
  s.addShape("rect", { x: MX, y: 1.5, w: cw, h: 0.72, fill: { color: C.wash }, line: { color: C.wash } });
  s.addText(clip(t.question || "À formuler par le porteur", 220), { x: MX + 0.15, y: 1.5, w: cw - 0.3, h: 0.72, fontFace: FONT, fontSize: 15, bold: !!t.question, color: t.question ? C.teal : C.mute, valign: "middle", fit: "shrink" });
  const col = (cw - 0.5) / 3;
  [["01 SITUATION", t.desc], ["02 ENJEUX", t.enjeux], ["03 PROPOSITION DU PORTEUR", t.proposition]].forEach(([l, v], i) => { const x = MX + i * (col + 0.25);
    label(s, l, x, 2.4, col); s.addText(clip(v || "—", 420), { x, y: 2.78, w: col, h: 1.6, fontFace: FONT, fontSize: 10.5, color: v ? C.ink : C.mute, valign: "top", fit: "shrink" }); });
  label(s, "04 IMPACTS (si connus)", MX, 4.5, cw);
  const iw = (cw - 0.6) / 4, im = t.impacts || {};
  IMPACTS.forEach(([k, l], i) => { const x = MX + i * (iw + 0.2);
    s.addText([{ text: l.toUpperCase(), options: { bold: true, color: C.teal, fontSize: 9, breakLine: true } }, { text: clip(im[k] || "—", 140), options: { color: im[k] ? C.ink : C.mute, fontSize: 10 } }],
      { x, y: 4.88, w: iw, h: 0.78, fontFace: FONT, valign: "top", fill: { color: "F7FBFA" }, line: { color: C.hair, width: 0.75 }, margin: 0.08, fit: "shrink" }); });
  label(s, "05 DÉCISION ET ACTIONS", MX, 5.78, cw);
  [["GO", "go", C.go], ["NO GO", "refuse", C.nogo], ["RENVOYÉ", "renvoye", C.renv]].forEach(([l, k, c], i) => { const on = t.status === k, x = MX + i * 1.12;
    s.addShape("roundRect", { x, y: 6.18, w: 1.0, h: 0.36, fill: { color: on ? c : C.white }, line: { color: c, width: 1 }, rectRadius: 0.06 });
    s.addText(l, { x, y: 6.18, w: 1.0, h: 0.36, fontFace: FONT, fontSize: 10, bold: true, color: on ? C.white : c, align: "center", valign: "middle" }); });
  s.addText([{ text: "APPLICATION  ", options: { bold: true, color: C.teal, fontSize: 9 } }, { text: clip(t.timing || "—", 90), options: { color: C.ink, fontSize: 10 } }], { x: MX, y: 6.6, w: 3.4, h: 0.4, fontFace: FONT, valign: "top", fit: "shrink" });
  const acts = actionsOf(doc).filter(a => a.topic === t.id).slice(0, 4);
  s.addTable([[th("Qui"), th("Quoi"), th("Quand")], ...(acts.length ? acts.map(a => [tdo(clip(a.whoName, 22), { fontSize: 9 }), tdo(clip(a.t, 70), { fontSize: 9 }), tdo(a.due ? fd(a.due) : "—", { fontSize: 9 })]) : [[tdo("—", { fontSize: 9 }), tdo("Actions décidées en séance", { fontSize: 9, color: C.mute }), tdo("—", { fontSize: 9 })]])],
    { x: MX + 3.7, y: 6.12, w: cw - 3.7, colW: [1.9, cw - 3.7 - 2.9, 1.0], border: { type: "solid", color: C.hair, pt: 0.5 }, rowH: 0.22, fontSize: 9, autoPage: false });
  foot(s, sess, page);
}

const newDeck = (P, title) => { const pptx = safeDeck(new P()); pptx.layout = "LAYOUT_WIDE"; pptx.author = "ENOGIA"; pptx.title = title; return pptx; };
// séance entière : garde, ordre du jour, actions en cours, une slide par sujet (ordre de passage)
export function buildSessionDeck(P, doc, sid) {
  const sessions = sessionsOf(doc), sess = sessions.find(x => x.id === sid); if (!sess) throw new Error("Séance introuvable");
  const topics = sessionTopics(doc, sid), pptx = newDeck(P, "BU_ORC - CoTech n°" + sess.n + " - " + fd(sess.date));
  cover(pptx, sess, topics, sessions); agenda(pptx, sess, topics, 2);
  let page = 3 + actionSlides(pptx, sess, doc, 3);
  topics.forEach(t => topicSlide(pptx, t, doc, sess, page++));
  return { pptx, name: "BU_ORC - CoTech n°" + sess.n + " - " + fd(sess.date).replace("/", "-") + ".pptx" };
}
export function buildTopicDeck(P, doc, topicId) {
  const t = (doc.topics || {})[topicId]; if (!t) throw new Error("Sujet introuvable");
  const sess = sessionsOf(doc).find(x => x.id === t.session) || null, pptx = newDeck(P, (t.ref || "Sujet") + " - " + t.t);
  topicSlide(pptx, t, doc, sess, 0);
  return { pptx, name: (t.ref || "Sujet CoTech") + " - " + clip(t.t, 50).replace(/[\\/:*?"<>|]/g, "-") + ".pptx" };
}
export async function downloadSession(doc, sid) { const P = await loadPptx(), r = buildSessionDeck(P, doc, sid); await r.pptx.writeFile({ fileName: r.name }); return r.name; }
export async function downloadTopic(doc, id) { const P = await loadPptx(), r = buildTopicDeck(P, doc, id); await r.pptx.writeFile({ fileName: r.name }); return r.name; }
