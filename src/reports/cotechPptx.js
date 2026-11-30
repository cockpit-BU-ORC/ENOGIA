// v591 (demandé : « que les sujets aient les infos de la slide Google et qu'on puisse extraire la slide ») : le PowerPoint d'une séance
// CoTech ; une seule slide pour « Télécharger la slide » d'un sujet. Chargé à la demande (import()) ; textes et cotes filtrés par safeDeck (V535).
// v599 (maquette v598-cotech-slides.html, direction B « la question au centre » validée) : le PowerPoint sert de support à la décision —
//   · garde : les questions que la séance doit trancher, et le point sur les actions ;
//   · déroulé : frise du temps (sujets de fond plus larges), puis sujets avec cases GO / NO GO / renvoyé ;
//   · actions en cours rangées par urgence : en retard ou sans date, cette semaine, plus tard ;
//   · un sujet = une note de décision : à gauche ce qu'on vote (question, proposition du porteur), à droite pourquoi (faits, ce que ça
//     change, avec le niveau faible / moyen / fort de chaque impact), décision en bas.
// Lisibilité : texte de 13 pt au moins (15 à 24 pt pour l'essentiel), une idée par zone, un texte trop long est coupé avec « (suite dans
// la fiche) ». Mesures en pouces sur une slide 16:9 de 13,33 × 7,5 (1 pt de la maquette = 1/72 de pouce).
import { safeDeck } from "./cdpPptx";
import { loadPptx } from "./pptxLoad";
import { savePptx } from "./pptxFix";
import { IMPACTS, sessionsOf, sessionTopics, actionsOf, isOpenAct, lastRenvoi } from "../cotech";

const C = { teal: "004659", teal2: "27A99E", wash: "E6F3F2", orange: "F1963B", ink: "1F2A30", ink7: "3A4762", mute: "5F6B73", hair: "CFE3E1", white: "FFFFFF",
  go: "2A9D6F", nogo: "D64541", renv: "E3A008", renvInk: "9A5B00", grey1: "8AA1A8", grey2: "6B8790" };
const FONT = "Roboto", TFONT = "Abel", W = 13.333, H = 7.5, MX = 0.5;
const px = v => v / 72; // mesures de la maquette (960 × 540) → pouces
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "—");
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const fdLong = iso => (iso ? Number(String(iso).slice(8, 10)) + " " + MOIS[Number(String(iso).slice(5, 7)) - 1] + " " + String(iso).slice(0, 4) : "");
const SUITE = " (suite dans la fiche)";
const clip = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const c = t.slice(0, n - 1), sp = c.lastIndexOf(" "); return (sp > n * 0.6 ? c.slice(0, sp) : c) + "…"; };
const cut = (t, n) => { const s = String(t || "").replace(/\s+/g, " ").trim(); return s.length <= n ? s : clip(s, n - SUITE.length) + SUITE; };
const isDeep = t => /deep/i.test(t.type || "");
const dur = t => (isDeep(t) ? 10 : 4);
const short = name => { const p = String(name || "").trim().split(/\s+/); return p.length > 1 ? p[0] + " " + p[p.length - 1][0] + "." : p[0] || "—"; };
export const LVL = { faible: C.go, moyen: C.renv, fort: C.nogo };
const DEC = [["GO", "go", C.go, C.go], ["NO GO", "refuse", C.nogo, C.nogo], ["RENVOYÉ", "renvoye", C.renv, C.renvInk]];
const L = (s, text, x, y, w, color = C.teal2) => s.addText(text, { x, y, w, h: px(18), fontFace: FONT, fontSize: 12, bold: true, color, charSpacing: 1, margin: 0 });

function foot(s, sess, page) {
  s.addShape("line", { x: MX, y: H - 0.42, w: W - 2 * MX, h: 0, line: { color: C.hair, width: 0.75 } });
  s.addText("BU ORC · CoTech " + (sess ? "n°" + sess.n + " · " + fd(sess.date) : ""), { x: MX, y: H - 0.38, w: 6, h: 0.3, fontFace: FONT, fontSize: 11, color: C.mute, margin: 0 });
  if (page) s.addText(String(page), { x: W - MX - 1, y: H - 0.38, w: 1, h: 0.3, fontFace: FONT, fontSize: 11, color: C.mute, align: "right", margin: 0 });
}
const title = (s, text, right) => { s.background = { color: C.white };
  s.addText([{ text, options: { fontFace: TFONT, fontSize: 32, color: C.teal } }, ...(right ? [{ text: "   " + right, options: { fontFace: FONT, fontSize: 15, color: C.mute } }] : [])],
    { x: px(40), y: px(24), w: W - px(80), h: px(48), valign: "middle", margin: 0 }); };
// cases de décision : pleine si la décision est prise
function decBoxes(s, t, x, y, h = px(34)) {
  let cx = x; DEC.forEach(([l, k, c, ink]) => { const on = t && t.status === k, w = l.length > 5 ? px(104) : px(66);
    s.addShape("roundRect", { x: cx, y, w, h, fill: { color: on ? c : C.white }, line: { color: c, width: 2 }, rectRadius: 0.08 });
    s.addText(l, { x: cx, y, w, h, fontFace: FONT, fontSize: 14, bold: true, color: on ? C.white : ink, align: "center", valign: "middle", margin: 0 }); cx += w + px(12); });
  return cx;
}

// ── Garde : les questions de la séance
function cover(pptx, sess, topics, doc) {
  const s = pptx.addSlide(); s.background = { color: C.white };
  s.addShape("rect", { x: 0, y: 0, w: px(300), h: H, fill: { color: C.teal }, line: { color: C.teal } });
  s.addText("COMITÉ TECHNIQUE", { x: px(56), y: px(120), w: px(230), h: px(22), fontFace: FONT, fontSize: 16, color: C.wash, charSpacing: 2, margin: 0 });
  s.addText("n°" + sess.n, { x: px(56), y: px(146), w: px(240), h: px(96), fontFace: TFONT, fontSize: 88, color: C.white, margin: 0 });
  s.addText(fdLong(sess.date), { x: px(56), y: px(248), w: px(240), h: px(30), fontFace: FONT, fontSize: 20, color: C.white, margin: 0 });
  const qs = topics.slice(0, 6), big = qs.length <= 4;
  s.addText("Aujourd'hui on tranche", { x: px(350), y: px(110), w: px(560), h: px(24), fontFace: FONT, fontSize: 15, color: C.mute, margin: 0 });
  s.addText(qs.length ? qs.map(t => ({ text: cut(t.question || t.t, 70), options: { bullet: { indent: 18 }, breakLine: true } })) : [{ text: "Aucun sujet à l'ordre du jour" }],
    { x: px(350), y: px(140), w: px(570), h: px(250), fontFace: FONT, fontSize: big ? 22 : 16, color: C.ink, valign: "top", paraSpaceAfter: 8, margin: 0 });
  const more = topics.length - qs.length, open = actionsOf(doc).filter(isOpenAct), late = open.filter(a => !a.due || a.due < sess.date).length;
  const renv = topics.filter(t => { const r = lastRenvoi(t); return r && r.to === sess.id; }).length;
  s.addText([...(more > 0 ? [{ text: "+ " + more + " autre" + (more > 1 ? "s" : "") + " sujet" + (more > 1 ? "s" : "") + " · ", options: { color: C.mute } }] : []),
    ...(renv ? [{ text: renv + " renvoyé" + (renv > 1 ? "s" : "") + " de la séance précédente · ", options: { color: C.mute } }] : []),
    { text: "point sur " + open.length + " action" + (open.length > 1 ? "s" : ""), options: { color: C.mute } },
    ...(late ? [{ text: ", dont " + late + " en retard ou sans date", options: { color: C.nogo, bold: true } }] : [])],
    { x: px(350), y: px(410), w: px(570), h: px(50), fontFace: FONT, fontSize: 15, valign: "top", margin: 0 });
}

// ── Déroulé : frise du temps puis sujets avec cases de décision
function agenda(pptx, sess, topics, page) {
  const s = pptx.addSlide();
  const segs = [["Cadrage", 2, C.grey1], ["Actions", 5, C.grey2], ...topics.map(t => [(t.ref || clip(t.t, 14)) + (isDeep(t) ? " · fond" : ""), dur(t), isDeep(t) ? C.teal : C.teal2]), ["Synthèse", 3, C.grey1]];
  const total = segs.reduce((a, x) => a + x[1], 0);
  title(s, "Déroulé · " + total + " min", fdLong(sess.date));
  const x0 = px(40), w0 = W - px(80); let x = x0;
  segs.forEach(([l, m, c]) => { const w = w0 * m / total;
    s.addShape("rect", { x, y: px(96), w, h: px(54), fill: { color: c }, line: { color: C.white, width: 1 } });
    if (w > px(46)) s.addText([{ text: l, options: { breakLine: true } }, { text: m + " min", options: { fontSize: 11 } }], { x: x + px(4), y: px(98), w: w - px(8), h: px(50), fontFace: FONT, fontSize: 13, color: C.white, valign: "top", margin: 0, fit: "shrink" });
    x += w; });
  const shown = topics.slice(0, 9), fs = shown.length > 6 ? 13 : 15;
  const head = t => ({ text: t, options: { bold: true, color: C.white, fill: { color: C.teal }, fontFace: FONT, fontSize: 13 } });
  const cell = (t, o = {}) => ({ text: t, options: { fontFace: FONT, fontSize: fs, color: C.ink, valign: "middle", ...o } });
  const decCell = t => { const d = DEC.find(x => x[1] === t.status); return d ? cell(d[0], { bold: true, color: d[3] }) : cell("☐ GO   ☐ NO GO   ☐ Renvoyé", { color: C.mute, fontSize: fs - 1 }); };
  const rows = [[head("Sujet"), head("Porteur"), head("Priorité"), head("Décision")], ...shown.map(t => { const rv = lastRenvoi(t) && lastRenvoi(t).to === sess.id;
    return [{ text: [{ text: (t.ref ? t.ref + "  " : ""), options: { bold: true } }, { text: clip(t.t, 60) }, ...(rv ? [{ text: "  · renvoyé", options: { color: C.renvInk } }] : [])], options: { fontFace: FONT, fontSize: fs, color: C.ink, valign: "middle" } },
      cell(short(t.byName)), cell(t.prio || "—"), decCell(t)]; })];
  if (!shown.length) rows.push([cell("Aucun sujet à l'ordre du jour", { color: C.mute }), cell(""), cell(""), cell("")]);
  s.addTable(rows, { x: x0, y: px(176), w: w0, colW: [w0 - 6.2, 1.9, 1.1, 3.2], border: { type: "solid", color: C.hair, pt: 0.75 }, rowH: shown.length > 6 ? 0.36 : 0.42, autoPage: false });
  if (topics.length > shown.length) s.addText("+ " + (topics.length - shown.length) + " sujet(s) dans le Cockpit", { x: x0, y: H - 0.75, w: 6, h: 0.3, fontFace: FONT, fontSize: 13, color: C.mute, margin: 0 });
  foot(s, sess, page);
}

// ── Actions en cours, par urgence
function actionsSlide(pptx, sess, doc, page) {
  const s = pptx.addSlide(), topics = doc.topics || {}, open = actionsOf(doc).filter(isOpenAct);
  const in7 = (() => { const d = new Date(String(sess.date).slice(0, 10) + "T12:00:00"); d.setDate(d.getDate() + 7); return d.toISOString().slice(0, 10); })();
  const late = open.filter(a => !a.due || a.due < sess.date), soon = open.filter(a => a.due && a.due >= sess.date && a.due <= in7), later = open.filter(a => a.due && a.due > in7);
  const done = actionsOf(doc).filter(a => a.status === "fait").length;
  title(s, "Actions en cours", open.length + " ouverte" + (open.length > 1 ? "s" : "") + (done ? " · " + done + " faite" + (done > 1 ? "s" : "") : ""));
  const line = a => { const t = topics[a.topic]; return (t && t.ref ? t.ref + " · " : "") + clip(a.t, 46) + " · " + short(a.whoName) + " · " + (a.due ? fd(a.due) : "sans date"); };
  const block = (x, y, w, h, head, color, ink, list, max, fsz) => {
    s.addShape("rect", { x, y, w: px(5), h, fill: { color }, line: { color } });
    L(s, head + " · " + list.length, x + px(18), y + px(2), w - px(20), ink);
    const shown = list.slice(0, max), more = list.length - shown.length;
    s.addText(shown.length ? [...shown.map(a => ({ text: line(a), options: { breakLine: true } })), ...(more > 0 ? [{ text: "+ " + more + " autre" + (more > 1 ? "s" : "") + " dans le Cockpit", options: { color: C.mute, fontSize: fsz - 2 } }] : [])] : [{ text: "Aucune", options: { color: C.mute } }],
      { x: x + px(18), y: y + px(26), w: w - px(20), h: h - px(28), fontFace: FONT, fontSize: fsz, color: C.ink, valign: "top", paraSpaceAfter: 4, margin: 0 });
  };
  const cw = (W - px(80) - px(18)) / 2;
  block(px(40), px(96), cw, px(200), "EN RETARD OU SANS DATE", C.nogo, C.nogo, late, 5, 15);
  block(px(40) + cw + px(18), px(96), cw, px(200), "CETTE SEMAINE", C.renv, C.renvInk, soon, 5, 15);
  block(px(40), px(312), W - px(80), px(160), "PLUS TARD", C.hair, C.mute, later, 4, 14);
  foot(s, sess, page);
}

// ── Un sujet : note de décision (gauche : ce qu'on vote ; droite : pourquoi ; bas : décision)
export function topicSlide(pptx, t, doc, sess, page, sessions) {
  const s = pptx.addSlide(); s.background = { color: C.white };
  const LW = px(500), RX = LW + px(28), RW = W - RX - px(36), barY = H - px(62);
  s.addShape("rect", { x: 0, y: 0, w: LW, h: barY, fill: { color: C.wash }, line: { color: C.wash } });
  const rv = lastRenvoi(t), fromS = rv && (sessions || []).find(x => x.id === rv.from);
  const meta = [t.ref, t.prio, t.byName, t.gamme || "toutes gammes", isDeep(t) ? "sujet de fond" : "quick win", fromS ? "renvoyé du n°" + fromS.n : rv ? "renvoyé" : ""].filter(Boolean).join(" · ");
  s.addText(meta, { x: px(36), y: px(22), w: LW - px(60), h: px(20), fontFace: FONT, fontSize: 13, bold: true, color: C.teal, margin: 0, fit: "shrink" });
  s.addText(clip(t.t, 60), { x: px(36), y: px(44), w: LW - px(60), h: px(34), fontFace: TFONT, fontSize: 26, color: C.teal, margin: 0, fit: "shrink" });
  L(s, "LA QUESTION", px(36), px(96), LW - px(60));
  const q = t.question || "", qs = q.length > 150 ? 18 : q.length > 100 ? 21 : 24;
  s.addText(q ? cut(q, 200) : "Question à formuler par le porteur", { x: px(36), y: px(116), w: LW - px(66), h: px(150), fontFace: FONT, fontSize: q ? qs : 18, bold: !!q, color: q ? C.ink : C.mute, valign: "top", margin: 0 });
  L(s, "CE QUE PROPOSE LE PORTEUR", px(36), px(276), LW - px(60));
  s.addText(t.proposition ? cut(t.proposition, 240) : "—", { x: px(36), y: px(296), w: LW - px(66), h: px(110), fontFace: FONT, fontSize: 16, color: t.proposition ? C.ink : C.mute, valign: "top", margin: 0 });
  if (t.timing) s.addText([{ text: "Application  ", options: { bold: true, color: C.teal } }, { text: clip(t.timing, 70) }], { x: px(36), y: px(418), w: LW - px(60), h: px(40), fontFace: FONT, fontSize: 14, color: C.ink, valign: "top", margin: 0 });
  // droite : les faits, ce que ça change
  L(s, "LES FAITS", RX, px(22), RW);
  s.addText([{ text: t.desc ? cut(t.desc, 220) : "—", options: { breakLine: true, color: t.desc ? C.ink : C.mute } },
    ...(t.enjeux ? [{ text: "Si on ne fait rien : ", options: { bold: true } }, { text: cut(t.enjeux, 150) }] : [])],
    { x: RX, y: px(42), w: RW, h: px(160), fontFace: FONT, fontSize: 15, color: C.ink, valign: "top", paraSpaceAfter: 6, margin: 0 });
  L(s, "CE QUE ÇA CHANGE", RX, px(212), RW);
  const im = t.impacts || {}, lv = t.impactLvl || {};
  IMPACTS.forEach(([k, l], i) => { const y = px(236 + i * 34), c = LVL[lv[k]] || C.hair;
    s.addShape("ellipse", { x: RX, y: y + px(7), w: px(12), h: px(12), fill: { color: c }, line: { color: c } });
    s.addText([{ text: l + "  ", options: { bold: true } }, { text: im[k] ? clip(im[k], 54) : "non renseigné", options: { color: im[k] ? C.ink : C.mute } }, ...(lv[k] ? [{ text: "  (" + lv[k] + ")", options: { color: C.mute, fontSize: 12 } }] : [])],
      { x: RX + px(20), y, w: RW - px(20), h: px(28), fontFace: FONT, fontSize: 15, color: C.ink, valign: "middle", margin: 0, fit: "shrink" }); });
  s.addText([{ text: "● faible  ", options: { color: C.go } }, { text: "● moyen  ", options: { color: C.renvInk } }, { text: "● fort", options: { color: C.nogo } }, { text: "   niveau donné par le porteur", options: { color: C.mute } }],
    { x: RX, y: px(374), w: RW, h: px(18), fontFace: FONT, fontSize: 11, margin: 0 });
  const acts = actionsOf(doc).filter(a => a.topic === t.id);
  if (acts.length) { L(s, "ACTIONS · " + acts.length, RX, px(400), RW);
    s.addText(acts.slice(0, 2).map(a => ({ text: short(a.whoName) + " · " + clip(a.t, 44) + " · " + (a.due ? fd(a.due) : "sans date"), options: { breakLine: true } })).concat(acts.length > 2 ? [{ text: "+ " + (acts.length - 2) + " dans le Cockpit", options: { color: C.mute } }] : []),
      { x: RX, y: px(420), w: RW, h: px(52), fontFace: FONT, fontSize: 13, color: C.ink, valign: "top", margin: 0 }); }
  // bas : la décision
  s.addShape("line", { x: 0, y: barY, w: W, h: 0, line: { color: C.teal, width: 2 } });
  s.addText("Décision", { x: px(36), y: barY + px(14), w: px(90), h: px(34), fontFace: FONT, fontSize: 16, bold: true, color: C.teal, valign: "middle", margin: 0 });
  const end = decBoxes(s, t, px(130), barY + px(14));
  if (!DEC.some(d => d[1] === t.status)) s.addText("à prendre en séance", { x: end + px(6), y: barY + px(14), w: px(220), h: px(34), fontFace: FONT, fontSize: 14, color: C.mute, valign: "middle", margin: 0 });
  if (page) s.addText(String(page), { x: W - MX - 1.6, y: barY + px(14), w: 1.6, h: px(34), fontFace: FONT, fontSize: 13, color: C.mute, align: "right", valign: "middle", margin: 0 });
}

const newDeck = (P, name) => { const pptx = safeDeck(new P()); pptx.layout = "LAYOUT_WIDE"; pptx.author = "ENOGIA"; pptx.title = name; return pptx; };
// séance entière : garde, déroulé, actions en cours, une slide par sujet (ordre de passage)
export function buildSessionDeck(P, doc, sid) {
  const sessions = sessionsOf(doc), sess = sessions.find(x => x.id === sid); if (!sess) throw new Error("Séance introuvable");
  const topics = sessionTopics(doc, sid), pptx = newDeck(P, "BU_ORC - CoTech n°" + sess.n + " - " + fd(sess.date)), n = 3 + topics.length;
  cover(pptx, sess, topics, doc); agenda(pptx, sess, topics, "2 / " + n); actionsSlide(pptx, sess, doc, "3 / " + n);
  topics.forEach((t, i) => topicSlide(pptx, t, doc, sess, (4 + i) + " / " + n, sessions));
  return { pptx, name: "BU_ORC - CoTech n°" + sess.n + " - " + fd(sess.date).replace("/", "-") + ".pptx" };
}
export function buildTopicDeck(P, doc, topicId) {
  const t = (doc.topics || {})[topicId]; if (!t) throw new Error("Sujet introuvable");
  const sessions = sessionsOf(doc), sess = sessions.find(x => x.id === t.session) || null, pptx = newDeck(P, (t.ref || "Sujet") + " - " + t.t);
  topicSlide(pptx, t, doc, sess, "", sessions);
  return { pptx, name: (t.ref || "Sujet CoTech") + " - " + clip(t.t, 50).replace(/[\\/:*?"<>|]/g, "-") + ".pptx" };
}
export async function downloadSession(doc, sid) { const P = await loadPptx(), r = buildSessionDeck(P, doc, sid); await savePptx(r.pptx, r.name); return r.name; }
export async function downloadTopic(doc, id) { const P = await loadPptx(), r = buildTopicDeck(P, doc, id); await savePptx(r.pptx, r.name); return r.name; }
