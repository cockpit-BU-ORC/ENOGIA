import React, { useState, useMemo, useEffect, useContext } from "react";
import { PjDialogCtx } from "../pjDialogCtx";
import { weekReport, groupOf } from "./WeeklyPoint";
import { createPortal } from "react-dom";
import { glassPanel, T, FZ } from "../theme";
import { getPjMeta, orcChefsOf, epcChefOf, ETAT_META, PRESENCE_META, presenceKind, presenceDateText, GAMME_COLORS, etatColors } from "../pjMeta";
import { penaltyCalc, livrPrevueOf, ficheBase, siblingsOf, pjBase } from "../penalties";
import { diffDays } from "../parsers";
import { NavIcon } from "./SharedUI";
import { feuxOf } from "./Feux";
import { composantsOf, paiementsOf, compPct, payPct, prodPct, manualGlobal, montantOf, itemsOf, sortedItems } from "../pjProgress";
import { buildCdpDeck, slidesForPj } from "../reports/cdpPptx";
import { loadReportAssets } from "../reports/reportAssets";

// ── Rapport « Chef de projet » (PowerPoint) ──────────────────────────────────────────────────────────────────
// Un .pptx généré dans le navigateur (bibliothèque pptxgenjs chargée à la demande depuis cdnjs, rien n'est envoyé
// ailleurs) : garde, synthèse, modifications de la dernière mise à jour et une diapositive par PJ. Les commentaires privés
// ne sont jamais repris. Le chef de projet se choisit dans la liste, ou « Tous » (un chapitre par chef de projet).
// La bibliothèque est embarquée avec le site (public/vendor/pptxgen.bundle.js, même origine : aucun accès internet requis).
// Repli sur cdnjs si le fichier local était absent (déploiement partiel).
const PPT_SOURCES = [process.env.PUBLIC_URL + "/vendor/pptxgen.bundle.js", "https://cdnjs.cloudflare.com/ajax/libs/pptxgenjs/3.12.0/pptxgen.bundle.js"];
let loading = null;
function loadScript(src) {
  return new Promise((ok, ko) => {
    const s = document.createElement("script"); s.src = src;
    s.onload = () => window.PptxGenJS ? ok(window.PptxGenJS) : ko(new Error("pptxgenjs introuvable"));
    s.onerror = () => { s.remove(); ko(new Error("chargement impossible : " + src)); };
    document.head.appendChild(s);
  });
}
function loadPptx() {
  if (window.PptxGenJS) return Promise.resolve(window.PptxGenJS);
  if (!loading) loading = PPT_SOURCES.reduce((p, src) => p.catch(() => loadScript(src)), Promise.reject(new Error("start")))
    .catch(() => { loading = null; throw new Error("Bibliothèque PowerPoint introuvable : vérifiez que le dossier vendor/ a bien été déployé avec le site."); });
  return loading;
}

const dOf = v => v ? new Date(v) : null;
const NONE = "Sans chef de projet";
const sevScore = i => { const v = Object.values(i.feux); return v.filter(l => l === "red").length * 100 + v.filter(l => l === "yellow").length * 10 + (i.ecart > 0 ? 5 : 0); };

const hex6 = c => String(c || "").replace("#", "").slice(0, 6).toUpperCase();
function financeOf(r, meta, rows, certifs) {
  const byId = Object.fromEntries((certifs || []).map(c => [c.id, c]));
  const today = new Date();
  const pc = penaltyCalc(meta, r.depart, today), p = meta.penalite || null;
  const pen = p ? { status: pc.status, actif: p.actif !== false, ref: pc.refLabel, ratePct: p.ratePct == null ? null : Number(p.ratePct), graceWeeks: Number(p.graceWeeks) || 0, capType: p.capType === "eur" ? "eur" : "pct", cap: p.cap == null ? null : Number(p.cap),
    capEur: pc.capEur, amount: pc.amount || 0, lateDays: pc.lateDays, chargeableWeeks: pc.chargeableWeeks, weekly: pc.weekly, startDate: pc.startDate || null, contract: pc.contract, effective: pc.effective, provisional: pc.provisional, capped: pc.capped, missing: pc.missing } : null;
  const certs = (Array.isArray(meta.certifs) ? meta.certifs : []).map(id => {
    const c = byId[id] || { id, name: id, color: "#8a9199" }, m = etatColors(c.color).light;
    return { name: c.name || id, bg: hex6(m.bg), text: hex6(m.text), border: hex6(m.border), bar: hex6(m.bar) };
  });
  const sib = siblingsOf(rows, r.pj);
  const sibs = sib.length > 1 ? sib.map(x => { const m = getPjMeta(x.pj, x), c = penaltyCalc(m, x.depart, today); return { pj: x.pj, base: ficheBase(m), status: c.status, lateDays: c.lateDays, weeks: c.chargeableWeeks, amount: c.status === "ok" ? c.amount : 0, current: x.pj === r.pj }; }) : [];
  return { base: ficheBase(meta), livrContr: meta.contratLivr || null, livrPrevue: livrPrevueOf(meta, r.depart), pen, certs, sibs, sibBase: pjBase(r.pj) };
}

export function infoOf(r, { initialByPj, delays, comments, progress, change, rows, certifs }) {
  const meta = getPjMeta(r.pj, r);
  const ini = initialByPj[r.pj] || null;
  const dep = dOf(r.depart), tf = meta.contratTFin ? dOf(meta.contratTFin) : null, t0 = meta.contratT0 ? dOf(meta.contratT0) : null;
  const dd = (a, b) => a && b ? diffDays(dOf(a), dOf(b)) : null;
  const dl = [...((delays && delays[r.pj]) || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
  const by = {}; dl.forEach(d => { by[d.type] = (by[d.type] || 0) + (d.days || 0); });
  const cm = ((comments && comments[r.pj]) || []).filter(c => !c.private).sort((a, b) => new Date(b.date) - new Date(a.date)); // jamais les commentaires privés
  const comps = composantsOf(meta).map(c => ({ label: c.label, des: !!c.des, cmd: !!c.cmd, inst: !!c.inst }));
  const gSet = manualGlobal(meta) != null;
  const kind = presenceKind(r.clientPresence);
  return {
    pj: r.pj, nom: meta.nomProjet || r.nomProjet || "", pays: meta.pays, gamme: r.gamme, // v367 (demandé : « pas les projets EPC dans les extractions même si le chef de projet est ORC ») : un projet EPC est rangé chez son chef ORC
    // (comme les fiches projet, V254) ; le chef de l'EPC reste en mention
    chef: orcChefsOf(meta)[0] || NONE, epcChef: epcChefOf(meta) || "", sn: meta.numSerie || "",
    etat: r.etat, etatLabel: (ETAT_META[r.etat] || {}).label || r.etat || "—",
    presence: kind ? (PRESENCE_META[kind].label + (presenceDateText(r.clientPresence) ? " · " + presenceDateText(r.clientPresence) : "")) : "",
    arrivee: r.arrivee, tests: r.tests, testsFin: r.testsFin, finProd: r.finProd, dep: r.depart, tf: meta.contratTFin || null, t0: meta.contratT0 || null,
    dArr: ini ? dd(ini.arrivee, r.arrivee) : null, dTests: ini ? dd(ini.tests, r.tests) : null, dFin: ini ? dd(ini.finProd, r.finProd) : null,
    drift: ini ? dd(ini.depart, r.depart) : null, ecart: tf && dep ? diffDays(tf, dep) : null, duree: t0 && tf ? diffDays(t0, tf) : null,
    iniDep: ini ? ini.depart : null, ini: ini ? { arrivee: ini.arrivee, tests: ini.tests, finProd: ini.finProd, depart: ini.depart } : null,
    gammeColor: GAMME_COLORS[r.gamme] || "#5068b0", etatColor: (ETAT_META[r.etat] || {}).bar || "#8a9199", presenceKind: kind || "",
    feux: feuxOf(meta), notes: meta.notes || {}, semAt: meta.semAt || null, mitAt: meta.mitAt || null,
    actions: sortedItems(itemsOf(meta, "actions")).map(x => ({ text: x.text, done: !!x.done, doneAt: x.doneAt || null, deadline: x.deadline || null })),
    mitigations: sortedItems(itemsOf(meta, "mitigations")).map(x => ({ text: x.text, risk: x.risk || "", measure: x.measure || "", done: !!x.done, doneAt: x.doneAt || null, deadline: x.deadline || null })), // v368 : risque et mesure séparés, comme la fiche
    feuxAt: meta.feuxAt || null,
    global: gSet ? manualGlobal(meta) : null, montant: montantOf(meta), pv: prodPct(r, progress), compPct: compPct(meta), payPct: payPct(meta, r.pj),
    comps, pay: paiementsOf(meta, r.pj).filter(p => !p.epc).map(p => ({ label: p.label, pct: p.pct, done: !!p.done, doneAt: p.doneAt || null, linked: !!p.linked, montant: p.linked ? p.montant : null, tone: p.linked ? p.tone : null, retard: p.linked ? p.retard : null, shared: !!p.shared, sharedN: p.sharedN || 1 })),
    delays: Object.entries(by).sort((a, b) => b[1] - a[1]).map(([type, days]) => ({ type, days })),
    delayList: dl.map(d => ({ type: d.type, days: d.days || 0, note: d.note || "", author: d.author || "", date: d.date })),
    comments: cm.map(c => ({ author: c.author || "", date: c.date, text: c.text || "" })),
    totalDelay: dl.reduce((a, d) => a + (d.days || 0), 0),
    change: change || null,
    fin: financeOf(r, meta, rows, certifs),
  };
}

// v535 (demandé : « utile d'avoir une preview avant de télécharger ») : vignette 16:9 de la page 1 d'un projet, mêmes données que weekSlide.
// v549 : au dessin du nouveau PowerPoint (maquette v545-rapports.html) — couleurs du rapport, pas du thème du site (le fichier est imprimé tel quel)
const LVT = { green: "bon", yellow: "vigilance", red: "à risque" };
const RP = { paper: "#FBFAF7", ink: "#0E1726", mute: "#6B7686", navy: "#0B2545", sig: "#FF6B2C", sig1: "#FFF1E9", sigT: "#B4441A", tint: { green: ["#E2F3EA", "#1F8A5B"], yellow: ["#FDF3DC", "#8A5A00"], red: ["#FCE7EA", "#D7263D"] } };
const PF = [["planning", "Planning"], ["cash", "Cash in"], ["tech", "Technique"], ["risques", "Risques"], ["com", "Client"]];
const dS = v => (v ? String(v).slice(8, 10) + "/" + String(v).slice(5, 7) : "—");
const sgn = d => (d > 0 ? "+" : d < 0 ? "−" : "") + Math.abs(d) + " j";
function SlidePreview({ i }) {
  const k = i && i.week; if (!k) return <div style={{ aspectRatio: "16 / 9", borderRadius: 10, background: T.surface, display: "grid", placeItems: "center", color: T.ink500, fontSize: FZ.sm }}>Pas d'aperçu pour ce projet</div>;
  const lv = PF.map(([key]) => k.feux[key]).filter(Boolean), worst = lv.includes("red") ? "red" : lv.includes("yellow") ? "yellow" : lv.length ? "green" : null;
  const lab = t => <span style={{ display: "block", fontSize: 7, color: RP.mute, marginBottom: 2 }}>{t}</span>;
  const big = (l, v, sub, c) => <div style={{ minWidth: 0 }}>{lab(l)}<b style={{ display: "block", fontSize: 15, fontWeight: 600, lineHeight: 1.1, color: RP.ink }}>{v}</b>{sub && <span style={{ display: "block", fontSize: 6.5, fontWeight: 600, color: c || RP.mute }}>{sub}</span>}</div>;
  return <div aria-label="Aperçu de la page 1" style={{ aspectRatio: "16 / 9", borderRadius: 8, background: RP.paper, boxShadow: T.shadowCard, overflow: "hidden", display: "flex", flexDirection: "column", fontFamily: "'Segoe UI', " + T.font, color: RP.ink }}>
    <div style={{ background: RP.navy, color: "#fff", padding: "7px 12px", display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 6.5, opacity: .7 }}>Point de la semaine {k.week}{k.pointBy ? " · " + k.pointBy : ""}</span>
        <b style={{ display: "block", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{(i.nom || (k.multi ? k.base : i.pj)) + (i.pays && i.pays !== "—" ? " · " + i.pays : "")}</b></div>
      {worst && <b style={{ fontSize: 11, fontWeight: 600, color: worst === "red" ? "#FF8A8A" : worst === "yellow" ? "#FFC14D" : "#7FD6A8" }}>{{ red: "À risque", yellow: "Vigilance", green: "Dans les temps" }[worst]}</b>}</div>
    <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "22% minmax(0,1fr) 20%", gap: 8, padding: "7px 12px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>{lab("Voyants")}
        {PF.map(([key, l]) => { const v = k.feux[key], [bg, ink] = RP.tint[v] || ["#EEF1F5", RP.mute]; return <div key={key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4, background: bg, borderRadius: 4, padding: "3px 5px" }}>
          <b style={{ fontSize: 7.5, fontWeight: 600 }}>{l}</b><span style={{ fontSize: 6.5, fontWeight: 600, color: ink }}>{v ? LVT[v] : "—"}</span></div>; })}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
        {k.gen && <div>{lab("Le mot de la semaine")}<span style={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: 8, lineHeight: 1.35 }}>{k.gen}</span></div>}
        {k.actions.length > 0 && <div>{lab("Actions ouvertes · " + k.actions.length)}{k.actions.slice(0, 3).map((a, n) => <span key={n} style={{ display: "block", fontSize: 7, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.due ? dS(a.due) + " · " : ""}{a.text}</span>)}</div>}
        {k.risks.length > 0 && <div>{lab("Risques · " + k.risks.length)}{k.risks.slice(0, 2).map((m, n) => <span key={n} style={{ display: "block", fontSize: 7, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.risk}{m.measure ? " → " + m.measure : ""}</span>)}</div>}
        {k.decision && k.decision.t && <div style={{ marginTop: "auto", background: RP.sig1, borderLeft: "3px solid " + RP.sig, padding: "3px 6px" }}><b style={{ display: "block", fontSize: 6.5, fontWeight: 600, color: RP.sigT }}>Décision attendue{k.decision.due ? " · avant le " + dS(k.decision.due) : ""}</b><b style={{ display: "block", fontSize: 8, fontWeight: 600 }}>{k.decision.t}</b></div>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
        {big(k.multi ? "Prochain départ" : "Départ", dS(k.nextDep), k.drift != null ? (k.drift ? sgn(k.drift) + " sur l'initial" : "conforme à l'initial") : "", k.drift > 0 ? "#D7263D" : null)}
        {big("Production", k.prod != null ? k.prod + " %" : "—")}
        {big("Composants reçus", k.comps ? k.comps.n + " / " + k.comps.t : "—", k.comps && k.comps.late ? k.comps.late + " en retard" : "", "#D7263D")}
        {big("Cash reçu", k.cash != null ? k.cash + " %" : "—")}
      </div>
    </div>
    <div style={{ padding: "0 12px 8px" }}><div style={{ height: 3, borderRadius: 2, background: "#E3E6EB" }} /><span style={{ display: "block", marginTop: 3, fontSize: 6.5, color: RP.mute }}>{k.machines.map(m => m.pj + " départ " + dS(m.depart)).join(" · ")}</span></div>
  </div>;
}
export function CdpDialog({ data, initialData, delays, comments, progress, changeLog, initialChef, certifs, livrables, onClose }) {
  const pctx = useContext(PjDialogCtx) || {};
  const last = (changeLog && changeLog[0]) || null;
  const initialByPj = useMemo(() => { const m = {}; (initialData || []).forEach(x => { m[x.pj] = x; }); return m; }, [initialData]);
  const chgByPj = useMemo(() => { const m = {}; ((last && last.pjs) || []).forEach(p => { m[p.pj] = p; }); return m; }, [last]);
  const [annex, setAnnex] = useState(() => { try { return localStorage.getItem("enogia_cdp_annex") === "1"; } catch (e) { return false; } });
  const setAnnexP = v => { setAnnex(v); try { localStorage.setItem("enogia_cdp_annex", v ? "1" : "0"); } catch (e) { /* stockage indisponible */ } };
  const infos = useMemo(() => {
    const pv = x => (progress && progress[x.pj] != null ? progress[x.pj] : x.etat === "SHIPPED" ? 100 : 0), done = new Set();
    return data.filter(r => r.etat !== "SLOT_LIBRE").map(r => {
      const i = infoOf(r, { initialByPj, delays, comments, progress, change: chgByPj[r.pj], rows: data, certifs });
      try {
        const rows = groupOf(data, r, getPjMeta), key = rows.map(x => x.pj).sort().join("|"), proj = { all: rows, rows, base: rows.length > 1 ? String(r.pj).split("-")[0] : r.pj, projet: rows.length > 1, getMeta: (pj, row) => getPjMeta(pj, row), iniOf: x => initialByPj[x.pj] || null, kpiOf: x => ({ pv: pv(x) }) };
        i.week = weekReport(pctx.achatsDoc || null, proj, r, getPjMeta(r.pj, r), { pv: pv(r) }, livrables || null);
        i.weekSkip = rows.length > 1 && done.has(key); done.add(key);
      } catch (e) { console.warn("point de la semaine (rapport) :", e); }
      i.annex = annex;
      return i;
    });
  }, [data, initialByPj, delays, comments, progress, chgByPj, certifs, annex, livrables, pctx.achatsDoc]);
  const chefs = useMemo(() => { const m = {}; infos.forEach(i => { m[i.chef] = (m[i.chef] || 0) + 1; }); return Object.keys(m).sort((a, b) => a === NONE ? 1 : b === NONE ? -1 : a.localeCompare(b)).map(c => [c, m[c]]); }, [infos]);
  const [chef, setChef] = useState(initialChef || "__all");
  // v320 : « Inclure les PJ déjà expédiés » gardé sur ce poste (enogia_cdp_shipped)
  const [withShipped, setWithShipped0] = useState(() => { try { return localStorage.getItem("enogia_cdp_shipped") === "1"; } catch (e) { return false; } });
  const setWithShipped = v => { setWithShipped0(v); try { localStorage.setItem("enogia_cdp_shipped", v ? "1" : "0"); } catch (e) { /* stockage indisponible */ } };
  const [withChanges, setWithChanges] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const onKey = e => { if (e.key === "Escape" && !busy) onClose(); }; window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [onClose, busy]);

  const groups = useMemo(() => {
    const keep = i => (withShipped || i.etat !== "SHIPPED") && (chef === "__all" || i.chef === chef);
    const m = {}; infos.filter(keep).forEach(i => { (m[i.chef] = m[i.chef] || []).push(i); });
    return Object.keys(m).sort((a, b) => a === NONE ? 1 : b === NONE ? -1 : a.localeCompare(b)).map(c => ({ chef: c, items: m[c].sort((a, b) => sevScore(b) - sevScore(a) || a.pj.localeCompare(b.pj)) }));
  }, [infos, chef, withShipped]);
  const n = groups.reduce((a, g) => a + g.items.length, 0);
  const previewList = useMemo(() => groups.flatMap(g => g.items).filter(i => i.week && !i.weekSkip), [groups]);
  const [pv, setPv] = useState("");
  useEffect(() => { if (previewList.length && !previewList.some(i => i.pj === pv)) setPv(previewList[0].pj); }, [previewList, pv]);
  const lastChange = last && withChanges ? { when: new Date(last.at).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }), indice: last.indice || "" } : null;
  const nSlides = groups.length ? 2 + groups.reduce((a, g) => a + (groups.length > 1 ? 1 : 0) + Math.max(1, Math.ceil(g.items.length / 9)) + (lastChange ? 1 : 0) + g.items.reduce((m, i) => m + slidesForPj(i), 0), 0) : 0;

  const generate = async () => {
    setBusy(true); setErr("");
    try {
      const P = await loadPptx();
      const dateLabel = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
      const assets = await loadReportAssets();
      const pptx = buildCdpDeck(P, { groups, dateLabel, lastChange, assets, title: "Revue de projets" + (chef === "__all" ? "" : " — " + chef) });
      const slug = (chef === "__all" ? "Tous" : chef).normalize("NFD").replace(/[^\w]+/g, "_").replace(/^_|_$/g, "");
      await pptx.writeFile({ fileName: "ENOGIA_Revue_projets_" + slug + "_" + new Date().toISOString().slice(0, 10) + ".pptx" });
    } catch (e) { console.error(e); setErr(e.message || "Échec de la génération"); }
    setBusy(false);
  };

  const row = { display: "flex", alignItems: "center", gap: 8, fontSize: FZ.sm, color: T.ink700, cursor: "pointer" };
  return createPortal(
    <div onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 10050, background: "rgba(10,18,32,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, fontFamily: T.font }}>
      <div role="dialog" aria-modal="true" aria-label="Rapport chef de projet" style={{ width: "min(1080px,100%)", maxHeight: "94dvh", overflow: "auto", ...glassPanel(), border: "none", borderRadius: 20, boxShadow: "0 20px 60px rgba(0,0,0,.35)" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid " + T.line, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: T.teal600, display: "inline-flex" }}><NavIcon name="chart" size={18} /></span>
          <div style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: FZ.md, color: T.ink900 }}>Rapport chef de projet (PowerPoint)</div>
        </div>
        <div style={{ padding: 20, display: "grid", gridTemplateColumns: "minmax(0,1.45fr) minmax(280px,1fr)", gap: 20, alignItems: "start" }} className="enogia-cdp-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: FZ.xs, fontWeight: 600, color: T.ink500 }}>Aperçu de la page 1
              <select value={pv} onChange={e => setPv(e.target.value)} style={{ flex: 1, padding: "6px 8px", borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm }}>
                {previewList.map(i => <option key={i.pj} value={i.pj}>{(i.week && i.week.multi ? i.week.base : i.pj) + " · " + (i.nom || "")}</option>)}</select></label>
            <SlidePreview i={previewList.find(i => i.pj === pv) || previewList[0]} />
            <span style={{ fontSize: FZ.xs, color: T.ink500 }}>La diapositive reprend ces informations sur le gabarit ENOGIA ; vérifiez-les avant de télécharger</span>
          </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: FZ.xs, fontWeight: 600, color: T.ink500 }}>Chef de projet
            <select data-testid="cdp-chef" value={chef} onChange={e => setChef(e.target.value)} style={{ padding: "8px 8px", borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm, colorScheme: T.mode === "dark" ? "dark" : "light" }}>
              <option value="__all">Tous les chefs de projet (un chapitre chacun)</option>
              {chefs.map(([c, k]) => <option key={c} value={c}>{c} — {k} PJ</option>)}
            </select>
          </label>
          <label style={row}><input type="checkbox" checked={withChanges} onChange={e => setWithChanges(e.target.checked)} disabled={!last} />Inclure les modifications de la dernière mise à jour{!last && <span style={{ color: T.ink300 }}> (aucun import enregistré)</span>}</label>
          <label style={row}><input type="checkbox" checked={withShipped} onChange={e => setWithShipped(e.target.checked)} />Inclure les PJ déjà expédiés</label>
          <label style={row}><input type="checkbox" checked={annex} onChange={e => setAnnexP(e.target.checked)} />Ajouter les annexes de chaque machine (fiche complète, finance, retards et commentaires)</label>
          <div style={{ fontSize: FZ.xs, color: T.ink500, lineHeight: 1.5, background: T.surface, border: "1px solid " + T.line, borderRadius: 8, padding: "8px 12px" }}>
            Contenu : garde, synthèse des projets, modifications depuis la dernière mise à jour, puis pour chaque projet le point de la semaine sur une page (comme l'onglet Point de la fiche ; une page pour un projet multi-ORC à point commun){annex ? ", puis en annexe la fiche complète de chaque machine (2 à 4 diapositives)" : ""}. Les commentaires privés ne sont pas repris.
          </div>
          <div style={{ fontSize: FZ.sm, color: T.ink700, fontWeight: 600 }}>{n} projet{n > 1 ? "s" : ""} · {nSlides} diapositive{nSlides > 1 ? "s" : ""}</div>
          {err && <div style={{ fontSize: FZ.xs, color: T.red500, background: T.red100, borderRadius: 8, padding: "8px 8px" }}>{err}</div>}
        </div>
        </div>
        <div style={{ padding: "12px 20px", borderTop: "1px solid " + T.line, display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button onClick={onClose} disabled={busy} style={{ border: "1px solid " + T.line, borderRadius: 8, padding: "8px 12px", fontWeight: 600, fontSize: FZ.sm, fontFamily: T.font, background: "transparent", color: T.ink700, cursor: "pointer" }}>Fermer</button>
          <button data-testid="cdp-go" disabled={!n || busy} onClick={generate} style={{ border: "none", borderRadius: 8, padding: "8px 16px", fontWeight: 600, fontSize: FZ.sm, fontFamily: T.font, color: "#fff", cursor: n && !busy ? "pointer" : "default", background: n ? T.navy700 : T.ink100 }}>{busy ? "Génération…" : "Télécharger le PowerPoint"}</button>
        </div>
      </div>
    </div>, document.body);
}
