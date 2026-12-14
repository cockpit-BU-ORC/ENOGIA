// v578 — Production ORC, lot 3b : écran « Caisses atelier » porté de l'app « Checklist Montage » (scCaisses, renderCaisses, renderCaisseMix,
// openCaisse / renderCaisseDetail, caisseLink, crateSvg, ring). Logique : ./caisseModel. Fichier du kit : React, thème, NavIcon et ./ seulement ;
// copie et CSV arrivent par `ui`. Le dessin de la caisse reprend la vue isométrique de l'origine, en couleurs du thème.
import React, { useMemo, useRef, useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import * as C from "./caisseModel";
import * as K from "./stockModel";
import { OrcMore } from "./OrcMore"; // v765

const card = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px" });
const btn = (kind = "sec") => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.navy900 : "transparent", color: kind === "pri" ? T.onFill : T.ink900,
  borderRadius: 12, minHeight: 40, padding: "0 12px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 });
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 10, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, minHeight: 40, padding: "0 10px", boxSizing: "border-box" });
const muted = { fontSize: 12, get color() { return T.ink500; } }; // v624 : accesseurs (clair / sombre)
const th = { textAlign: "left", fontSize: 12, fontWeight: 600, get color() { return T.ink500; }, padding: "6px 8px", get borderBottom() { return "1px solid " + T.line; }, whiteSpace: "nowrap" }; // v624 : accesseurs (clair / sombre)
const td = { padding: "7px 8px", get borderBottom() { return "1px solid " + T.line; }, fontVariantNumeric: "tabular-nums", verticalAlign: "top" }; // v624 : accesseurs (clair / sombre)
const ST_COL = () => ({ ok: T.emerald600, avail: T.info600, warn: T.amber500, bad: T.red600 });
const G_COL = () => ({ eno180ltv3: T.info600, eno180mtv3: T.violet600 || T.info500, eno100ltv3: T.emerald600, eno40ltv3: T.amber500 });
const LINK_LBL = { "refE?": ["même réf. ENOGIA mais nom différent", "bad"], refE: ["même réf. ENOGIA", "ok"], empl: ["même emplacement", "ok"], "empl?": ["même emplacement, nom différent", "warn"], machine: ["livré avec la machine", ""],
  ref: ["réf. fournisseur", "ok"], name: ["même nom", "ok"], manual: ["confirmé", "ok"], "name?": ["nom proche", "warn"], ignored: ["non suivi", ""], none: ["", ""] };
const Tag = ({ how, score }) => { const [l, k] = LINK_LBL[how] || ["", ""]; if (!l) return null;
  return <span style={{ fontSize: 12, fontWeight: 500, borderRadius: 999, padding: "1px 8px", marginLeft: 6, whiteSpace: "nowrap", background: k === "ok" ? T.emerald100 : k === "warn" ? T.amber100 : k === "bad" ? T.red100 : T.surface, color: k === "ok" ? T.emerald600 : k === "warn" ? T.amber600 : k === "bad" ? T.red600 : T.ink700 }}>{l}{how === "name?" ? " " + Math.round(score * 100) + " %" : ""}</span>; };
function Dialog({ title, onClose, children }) {
  return <div role="dialog" aria-modal="true" aria-label={title} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,.35)", display: "grid", placeItems: "center", padding: 16 }}>
    <div style={{ ...card(), borderRadius: 20, border: "none", boxShadow: T.shadowCard, width: "min(760px,100%)", maxHeight: "92dvh", overflow: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><b style={{ flex: 1, fontSize: FZF.md }}>{title}</b><button type="button" onClick={onClose} aria-label="Fermer" style={{ ...btn(), minHeight: 36, padding: "0 10px" }}><NavIcon name="close" size={14} /></button></div>
      {children}</div></div>;
}
// caisse en vue isométrique : ouverte et garnie de pièces tant qu'elle n'est pas prête, fermée avec « PRÊTE » sinon
function CrateSvg({ c, small }) {
  const open = !c.ready, lbl = c.pj || "N° " + c.k, fillN = Math.round(c.fillPct / 100 * 7);
  const parts = [[T.info600, 58, 44, 14, 10], [T.amber500, 76, 40, 10, 14], [T.emerald600, 92, 45, 16, 9], [T.amber600, 66, 36, 8, 12], [T.ink300, 104, 38, 12, 12], [T.info500, 84, 34, 10, 8], [T.red500, 112, 44, 10, 9]].slice(0, fillN);
  const wood = T.amber600, woodL = T.amber500, woodD = T.ink700;
  return <svg viewBox="0 0 170 140" width={small ? 90 : 150} height={small ? 74 : 124} aria-hidden="true">
    <ellipse cx="82" cy="128" rx="66" ry="7" fill={T.ink900} opacity=".18" />
    {open && <><polygon points="22,58 52,42 142,42 112,58" fill={woodD} />{parts.map((p, i) => <rect key={i} x={p[1]} y={p[2]} width={p[3]} height={p[4]} rx="2" fill={p[0]} />)}</>}
    <polygon points="112,58 142,42 142,104 112,120" fill={woodD} opacity=".85" />
    <polygon points="22,58 112,58 112,120 22,120" fill={wood} />
    {[78, 98].map(y => <line key={y} x1="22" y1={y} x2="112" y2={y} stroke={woodD} strokeWidth="2" opacity=".5" />)}
    <rect x="34" y="80" width="66" height="22" rx="2" fill={T.card} opacity=".92" />
    <text x="67" y="96" textAnchor="middle" fontFamily="inherit" fontWeight="600" fontSize={lbl.length > 8 ? 11 : 14} fill={T.ink900}>{lbl}</text>
    {open ? <polygon points="52,42 142,42 136,6 46,6" fill={woodL} /> : <polygon points="22,58 52,42 142,42 112,58" fill={woodL} />}
    {c.ready && <g transform="translate(118,96) rotate(-12)"><rect x="-30" y="-10" width="60" height="20" rx="3" fill={T.emerald600} /><text x="0" y="5" textAnchor="middle" fontWeight="600" fontSize="12" fill={T.onFill}>PRÊTE</text></g>}
  </svg>;
}
const Bar = ({ pct, col, label }) => <span title={label} style={{ display: "block" }}><span style={{ display: "block", height: 6, borderRadius: 3, background: T.surface }}><span style={{ display: "block", height: "100%", width: pct + "%", borderRadius: 3, background: col }} /></span><span style={{ ...muted, fontSize: 12 }}>{label}</span></span>;
const Ring = ({ p, col, label }) => { const r = 15, c = 2 * Math.PI * r; return <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center" }}><svg viewBox="0 0 40 40" width="52" height="52" aria-hidden="true"><circle cx="20" cy="20" r={r} fill="none" stroke={T.surface} strokeWidth="5" /><circle cx="20" cy="20" r={r} fill="none" stroke={col} strokeWidth="5" strokeLinecap="round" strokeDasharray={c * p / 100 + " " + c} transform="rotate(-90 20 20)" /><text x="20" y="24" textAnchor="middle" fontSize="10" fontWeight="600" fill={T.ink900}>{p}%</text></svg><span style={muted}>{label}</span></span>; };

function SalvesView({ ref0, terrain, orc, orcApi, ui, sessions, me }) { // v630 : ancien écran (salves par gamme), second onglet
  const phone = ui && ui.isPhone ? ui.isPhone() : false; // v851 (lot 10 téléphone) : commande en lignes au lieu du tableau
  const bom = useMemo(() => (ref0 && ref0.CAISSE_BOM) || {}, [ref0]), models = (ref0 && ref0.MODELS) || {}, stock = terrain.stockList;
  const cfg = useMemo(() => (orc && orc.planConfig && orc.planConfig.caisses) || {}, [orc]), data = useMemo(() => (orc && orc.caisses) || {}, [orc]);
  const gs = Object.keys(models).filter(k => models[k].available), [mode, setMode] = useState("one"), [g, setG] = useState(Object.keys(bom)[0] || gs[0] || ""), [tab, setTab] = useState("crates"), [prio, setPrio] = useState("alt");
  const [open, setOpen] = useState(null), [linkI, setLinkI] = useState(null), [onlyCheck, setOnlyCheck] = useState(false);
  const saveCfg = useRef(null);
  const setCfg = (gg, patch) => { const cur = C.gcfgOf(cfg, gg, bom); const next = { ...cfg, [gg]: { ...cur, ...patch } }; clearTimeout(saveCfg.current); saveCfg.current = setTimeout(() => orcApi.put("planConfig", "caisses", next), 300); return next; };
  const setN = (gg, v) => setCfg(gg, { n: Math.max(mode === "mix" ? 0 : 1, Math.min(50, Math.round(+v || 0))) });
  const R = useMemo(() => mode === "one" && bom[g] ? C.caisseCompute({ bom, g, stock, cfg, data, minN: open && !open.g ? open.k : 1 }) : null, [mode, bom, g, stock, cfg, data, open]);
  const MX = useMemo(() => mode === "mix" ? C.caisseComputeMix({ bom, stock, cfg, data, prio }) : null, [mode, bom, stock, cfg, data, prio]);
  const who = String(me || "").split("@")[0];
  const order = mode === "mix" ? (MX ? MX.order : []) : (R ? R.order : []), os = C.ordersBySupplier(order);
  const what = mode === "mix" ? "salves toutes gammes" : "salve de " + (R ? R.N : 0) + " × " + ((models[g] || {}).name || g);
  const markOrdered = async f => { const L = os.by[f] || []; if (!L.length || !(await ui.confirm({ title: "Marquer " + L.length + " article(s) " + f + " comme commandés ?", confirmLabel: "Marquer commandé" }))) return; for (const o of L) await orcApi.put("stock", o.A.art.id, K.orderedPatch(o.A.art)); ui.notify("Articles passés en « Commandé »", "ok"); };
  if (!Object.keys(bom).length) return <div style={{ ...card(), ...muted }}>Nomenclatures « Caisse atelier » absentes : le propriétaire importe les données de référence</div>;
  const crates = mode === "mix" ? (MX ? MX.crates : []) : (R ? R.crates : []), N = crates.length, full = crates.filter(c => !c.miss.length).length, firstBad = crates.find(c => c.miss.length), tot = order.reduce((a, o) => a + o.qty, 0);
  const tile = (l, v, sub, col) => <div style={{ ...card(), flex: "1 1 150px" }}><div style={muted}>{l}</div><div style={{ fontSize: 24, fontWeight: 600, color: col || T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</div>{sub && <div style={muted}>{sub}</div>}</div>;
  const step = (val, set, min) => <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><button type="button" onClick={() => set(val - 1)} aria-label="Moins une caisse" style={{ ...btn(), minWidth: 40, justifyContent: "center", padding: 0 }}>−</button>
    <input type="number" min={min} max="50" value={val} aria-label="Nombre de caisses" onChange={e => set(e.target.value)} style={{ ...inp(), width: 64, textAlign: "center" }} /><button type="button" onClick={() => set(val + 1)} aria-label="Plus une caisse" style={{ ...btn(), minWidth: 40, justifyContent: "center", padding: 0 }}>+</button></span>;
  return (<div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <span style={muted}>Préparation des caisses de montage, comparée au stock en temps réel</span>
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
      <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 500, color: T.ink700 }}>Gamme
        <select value={mode === "mix" ? "all" : g} onChange={e => { if (e.target.value === "all") setMode("mix"); else { setMode("one"); setG(e.target.value); } setTab("crates"); }} style={inp()}>
          <option value="all">Toutes les gammes (salves mélangées)</option>{gs.map(k => <option key={k} value={k}>{models[k].name}{bom[k] ? "" : " (nomenclature à importer)"}</option>)}</select></label>
      {mode === "one" && bom[g] && <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 500, color: T.ink700 }}>Salve à préparer (machines){step(C.gcfgOf(cfg, g, bom).n, v => setN(g, v), 1)}</label>}
      {mode === "mix" && <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 500, color: T.ink700 }}>Priorité du stock<select value={prio} onChange={e => setPrio(e.target.value)} style={inp()}><option value="alt">Alternée (1 caisse de chaque gamme, puis la suivante…)</option><option value="gamme">Par gamme (toute une salve d'abord…)</option></select></label>}
    </div>
    {mode === "mix" && <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{Object.keys(bom).map(k => { const Cg = crates.filter(c => c.g === k), ok = Cg.filter(c => !c.miss.length).length;
      return <div key={k} style={{ ...card(), padding: "10px 12px", borderLeft: "4px solid " + G_COL()[k], display: "flex", flexDirection: "column", gap: 6 }}><b style={{ fontSize: FZF.sm }}>{(models[k] || {}).name || k}</b>{step(MX.per[k].n, v => setN(k, v), 0)}<span style={muted}>{Cg.length ? ok + "/" + Cg.length + " sans manquant" : "aucune caisse"}</span></div>; })}</div>}
    {mode === "one" && !bom[g] ? <div style={{ ...card(), ...muted }}>La nomenclature « Caisse atelier » de {(models[g] || {}).name || g} n'est pas encore chargée</div>
    : !stock.length ? <div style={{ ...card(), ...muted }}>Le stock est vide : créez d'abord les articles (onglet Stock)</div>
    : <>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{tile("Caisses remplies", crates.filter(c => c.ready).length + " / " + N, mode === "mix" ? "toutes gammes" : crates.filter(c => c.filled && !c.ready).length + " en cours de remplissage", T.emerald600)}
        {tile("Caisses sans manquant", full + " / " + N, full === N ? "toute la salve est productible" : firstBad ? (mode === "mix" ? "1re incomplète : n° " + firstBad.ord + " (" + (C.G_SHORT[firstBad.g] || firstBad.g) + ")" : "la caisse " + firstBad.k + " est la première incomplète") : "", full === N ? T.emerald600 : T.amber600)}
        {tile("Références à commander", order.length, tot + " pièce" + (tot > 1 ? "s" : "") + " pour " + N + " machine" + (N > 1 ? "s" : ""), order.length ? T.red600 : null)}
        {R && tile("Nomenclature", R.lines.length, R.lines.reduce((a, l) => a + l.qty, 0) + " pièces par caisse")}{R && tile("Non reliées au stock", R.unlinked.length, R.unlinked.length ? "à relier pour un calcul complet" : "tout est relié", R.unlinked.length ? null : T.emerald600)}</div>
      <div role="tablist" aria-label="Caisses" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{[["crates", "Caisses"], ["order", mode === "mix" ? "À commander pour toutes les salves" : "À commander pour la salve"], ...(mode === "one" ? [["bom", "Nomenclature et liens stock"]] : [])].map(([k, l]) =>
        <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={btn(tab === k ? "pri" : "sec")}>{l}{k === "order" && order.length ? " · " + order.length : ""}{k === "bom" && R && R.unlinked.length ? " · " + R.unlinked.length : ""}</button>)}</div>
      {tab === "crates" && <>{N ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: 10 }}>{crates.map(c => { const st = C.crateState(c);
        return <button key={(c.g || "") + c.k} type="button" onClick={() => setOpen({ k: c.k, g: mode === "mix" ? c.g : null })} aria-label={"Caisse " + (c.pj || c.k) + (c.ready ? " : prête" : c.miss.length ? " : " + c.miss.length + " manquant(s)" : " : stock OK")}
          style={{ ...card(), padding: 10, border: "none", cursor: "pointer", display: "flex", flexDirection: "column", gap: 6, alignItems: "stretch", textAlign: "left", boxShadow: "inset 0 0 0 2px " + ST_COL()[st] + ", " + T.shadowCard }}>
          {mode === "mix" && <span style={{ display: "flex", gap: 6, alignItems: "center" }}><span style={{ fontSize: 12, fontWeight: 600, color: T.onFill, background: G_COL()[c.g], borderRadius: 999, padding: "1px 8px" }}>{C.G_SHORT[c.g] || c.g}</span><span style={muted}>#{c.ord}</span></span>}
          <span style={{ alignSelf: "center" }}><CrateSvg c={c} /></span>
          <b style={{ fontSize: FZF.sm }}>{c.pj || "Caisse " + c.k}</b>
          <span style={{ fontSize: 12, fontWeight: 500, color: ST_COL()[st] }}>{c.ready ? "Prête" : c.miss.length ? c.miss.length + " manquant" + (c.miss.length > 1 ? "s" : "") : "Stock OK"}</span>
          <Bar pct={c.fillPct} col={T.emerald600} label={"Remplie " + c.fillPct + " %"} /><Bar pct={c.pct} col={ST_COL()[st]} label={"Dispo " + c.pct + " %"} /></button>; })}</div>
        : <div style={{ ...card(), ...muted }}>Indiquez le nombre de caisses à préparer pour au moins une gamme</div>}
        <p style={{ margin: 0, ...muted }}>{mode === "mix" ? "Les caisses de toutes les gammes puisent dans le même stock, dans l'ordre de priorité choisi (#1 servie en premier) : les pièces communes ne sont comptées qu'une fois" : "Touchez une caisse pour lui affecter un N° de PJ et cocher les lignes au fur et à mesure du remplissage (les pièces cochées sortent du stock). Le stock restant est réservé caisse après caisse, la caisse 1 en premier"}{R && R.unlinked.length ? ". " + R.unlinked.length + " ligne(s) non reliée(s) au stock ne sont pas comptées : voir l'onglet Nomenclature" : ""}</p></>}
      {tab === "order" && (os.keys.length ? <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button type="button" onClick={() => ui.downloadCsv(mode === "mix" ? "commande_toutes_gammes.csv" : "commande_salve_" + R.N + "x_" + g + ".csv", C.caisseCsvRows(order))} style={{ ...btn(), alignSelf: "flex-end" }}><NavIcon name="download" size={15} />Exporter la commande (CSV)</button>
        {os.keys.map(f => <section key={f} aria-label={"Commande " + f} style={card()}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}><b style={{ flex: 1 }}>{f}</b><span style={muted}>{os.by[f].length} réf.</span>
            <button type="button" onClick={async () => { const ok = await ui.copy(C.caisseOrderText(os.by[f], f, what)); ui.notify(ok ? "Commande " + f + " copiée (" + os.by[f].length + " lignes)" : "Copie impossible", ok ? "ok" : "warn"); }} style={btn()}>Copier</button>
            <button type="button" onClick={() => markOrdered(f)} style={btn("pri")}>Marquer commandé</button></div>
          {phone ? <ul aria-label={"Commande " + f} style={{ listStyle: "none", margin: 0, padding: 0 }}>{os.by[f].map(o => <li key={o.A.art.id} style={{ borderTop: "1px solid " + T.line, padding: "8px 0" }}>
            <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}><span style={{ flex: 1, minWidth: 0, fontSize: FZF.sm }}>{o.A.art.designation}{o.A.art.commande && <span style={{ ...muted, color: T.info600 }}> · déjà commandé</span>}</span><b style={{ fontSize: FZF.sm, whiteSpace: "nowrap" }}>{o.qty} à commander</b></div>
            <div style={muted}>{[o.A.art.ref, mode === "mix" ? o.gs.map(x => C.G_SHORT[x] || x).join(", ") : o.A.art.refFournisseur, mode === "mix" ? "" : o.A.need + " par caisse · besoin " + o.need, "stock " + o.stock].filter(Boolean).join(" · ")} · <span style={{ color: T.red600, fontWeight: 600 }}>manque {o.short}</span>{o.qty > o.short ? " · MOQ " + o.A.art.moq : ""}</div></li>)}</ul>
          : <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}><thead><tr>{(mode === "mix" ? ["Réf. ENOGIA", "Désignation", "Gammes", "Stock", "Manque", "À commander"] : ["Réf. ENOGIA", "Désignation", "Réf. fournisseur", "Par caisse", "Besoin salve", "Stock", "Manque", "À commander"]).map((h, i, A) => <th key={h} style={{ ...th, textAlign: i >= A.length - (mode === "mix" ? 3 : 5) ? "right" : "left" }}>{h}</th>)}</tr></thead>
            <tbody>{os.by[f].map(o => <tr key={o.A.art.id}><td style={{ ...td, fontFamily: T.fontMono }}>{o.A.art.ref || ""}</td><td style={td}>{o.A.art.designation}{o.A.art.commande && <span style={{ ...muted, color: T.info600 }}> · déjà commandé</span>}</td>
              {mode === "mix" ? <td style={td}>{o.gs.map(x => C.G_SHORT[x] || x).join(", ")}</td> : <><td style={td}>{o.A.art.refFournisseur || ""}</td><td style={{ ...td, textAlign: "right" }}>{o.A.need}</td><td style={{ ...td, textAlign: "right" }}>{o.need}</td></>}
              <td style={{ ...td, textAlign: "right" }}>{o.stock}</td><td style={{ ...td, textAlign: "right", color: T.red600, fontWeight: 600 }}>{o.short}</td><td style={{ ...td, textAlign: "right" }}><b>{o.qty}</b>{o.qty > o.short && <div style={muted}>MOQ {o.A.art.moq}</div>}</td></tr>)}</tbody></table></div>}
        </section>)}</div> : <div style={{ ...card(), color: T.emerald600, fontSize: FZF.sm }}>{mode === "mix" ? "Le stock couvre toutes les caisses de toutes les gammes : rien à commander" : "Le stock couvre les " + (R ? R.N : 0) + " caisses : rien à commander"}</div>)}
      {tab === "bom" && R && <BomTab R={R} bom={bom} g={g} stock={stock} cfg={cfg} setCfg={setCfg} onlyCheck={onlyCheck} setOnlyCheck={setOnlyCheck} onLink={setLinkI} ui={ui} />}
    </>}
    {open && <CaisseDetail open={open} setOpen={setOpen} bom={bom} models={models} stock={stock} cfg={cfg} data={data} prio={prio} orcApi={orcApi} terrain={terrain} ui={ui} sessions={sessions} who={who} defG={g} />}
    {linkI != null && <LinkDialog i={linkI} line={bom[g].lines[linkI]} stock={stock} onClose={() => setLinkI(null)} onSet={id => { const c = C.gcfgOf(cfg, g, bom), links = { ...c.links };
      if (id && id !== "none") { const a = stock.find(x => x.id === id); links[linkI] = a ? C.linkValue(a) : id; } else if (id === "none") links[linkI] = "none"; else delete links[linkI];
      setCfg(g, { links }); setLinkI(null); ui.notify("Lien enregistré", "ok"); }} />}
  </div>);
}
// onglet « Nomenclature et liens stock » : par sous-ensemble, avec l'origine de chaque lien et la couverture en caisses
function BomTab({ R, bom, g, stock, cfg, setCfg, onlyCheck, setOnlyCheck, onLink, ui }) {
  const links = C.gcfgOf(cfg, g, bom).links, MI = R.lines.map(l => C.bomMatchInfo(bom[g].lines[l.i], l.i, stock, links)), cnt = k => MI.filter(m => m.how === k).length;
  const [opened, setOpened] = useState(() => new Set());
  const shown = R.lines.filter((l, j) => !onlyCheck || [...C.LINK_CHECK, "none"].includes(MI[j].how)), byT = {}; shown.forEach(l => { (byT[l.type] = byT[l.type] || []).push(l); });
  const confirmAll = async () => { const L = MI.map((m, j) => [R.lines[j].i, m]).filter(([, m]) => m.how === "name?" || m.how === "empl?"); if (!L.length || !(await ui.confirm({ title: "Confirmer les " + L.length + " correspondances proposées ?", message: "Vérifiez-les d'abord dans la liste.", confirmLabel: "Confirmer" }))) return;
    const nl = { ...links }; L.forEach(([i, m]) => { nl[i] = C.linkValue(m.art); }); setCfg(g, { links: nl }); ui.notify(L.length + " correspondance(s) confirmée(s)", "ok"); };
  const hasCat = R.lines.some(l => l.cat);
  const ph = ui && ui.isPhone ? ui.isPhone() : false; // v851 (lot 10 téléphone) : lignes au lieu du tableau
  return (<div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>{["refE", "empl", "empl?", "refE?", "machine", "ref", "name", "manual", "name?", "none", "ignored"].filter(k => cnt(k)).map(k => <span key={k} style={{ fontSize: 12 }}>{cnt(k)}<Tag how={k} score={0.7} /></span>)}
      <label style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center", fontSize: FZF.sm, minHeight: 36 }}><input type="checkbox" checked={onlyCheck} onChange={e => setOnlyCheck(e.target.checked)} style={{ width: 18, height: 18 }} />Seulement à vérifier</label>
      {cnt("name?") + cnt("empl?") > 0 && <button type="button" onClick={confirmAll} style={btn()}>Confirmer toutes les propositions</button>}</div>
    {Object.entries(byT).map(([ty, L]) => { const st = L.map(l => MI[R.lines.indexOf(l)].how), nOk = st.filter(x => C.LINK_OK.includes(x)).length, nW = st.filter(x => C.LINK_CHECK.includes(x)).length, nN = st.filter(x => x === "none").length;
      return <details key={ty} open={opened.has(ty)} onToggle={e => { const o = e.currentTarget.open; setOpened(s => { const n = new Set(s); if (o) n.add(ty); else n.delete(ty); return n; }); }} style={card()}>
        <summary style={{ cursor: "pointer", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", minHeight: 32 }}><b>{ty}</b><span style={muted}>{L.length} ligne{L.length > 1 ? "s" : ""} · {L.reduce((a, l) => a + l.qty, 0)} pièces</span>
          {nOk > 0 && <span style={{ fontSize: 12, color: T.emerald600 }}>{nOk} reliée{nOk > 1 ? "s" : ""}</span>}{nW > 0 && <span style={{ fontSize: 12, color: T.amber600 }}>{nW} à confirmer</span>}{nN > 0 && <span style={{ fontSize: 12, color: T.red600 }}>{nN} sans lien</span>}</summary>
        {ph ? <ul aria-label={ty} style={{ listStyle: "none", margin: "8px 0 0", padding: 0 }}>{L.map(l => { const mi = MI[R.lines.indexOf(l)], A = l.art ? R.arts[l.art.id] : null, cov = A ? Math.floor(Math.max(0, l.art.qty || 0) / A.need) : null, chk = C.LINK_CHECK.includes(mi.how);
          return <li key={l.i} style={{ borderTop: "1px solid " + T.line, padding: "8px 0", boxShadow: chk ? "inset 3px 0 0 " + T.amber500 : "none", paddingLeft: chk ? 8 : 0 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}><span style={{ flex: 1, minWidth: 0, fontSize: FZF.sm }}>{l.des}</span><b style={{ fontSize: FZF.sm }}>× {l.qty}</b></div>
            <div style={muted}>{[l.cat, l.empl || l.four, l.ref || l.refF].filter(Boolean).join(" · ")}</div>
            <div style={{ fontSize: FZF.sm, marginTop: 4 }}>{l.art ? <><b style={{ fontFamily: T.fontMono }}>{l.art.ref}</b> {l.art.designation}<Tag how={mi.how} score={mi.score} /><span style={muted}> · stock {l.art.qty ?? "?"}{cov == null ? "" : " · "}</span>{cov == null ? null : <span style={{ fontSize: 12, fontWeight: 600, color: cov >= R.N ? T.emerald600 : T.red600 }}>couvre {cov} c.</span>}</> : <span style={muted}>{mi.how === "ignored" ? "non suivi" : mi.how === "machine" ? "livré avec la machine (hors stock)" : "non relié"}</span>}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>{chk && <button type="button" onClick={() => { setCfg(g, { links: { ...links, [l.i]: C.linkValue(mi.art) } }); ui.notify("Lien enregistré", "ok"); }} style={{ ...btn("pri"), minHeight: 44 }}>Confirmer</button>}<button type="button" onClick={() => onLink(l.i)} style={{ ...btn(), minHeight: 44 }}>{l.art ? "Changer" : "Relier"}</button></div></li>; })}</ul>
        : <div style={{ overflowX: "auto", minWidth: 0, marginTop: 8 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}><thead><tr>{[...(hasCat ? ["Catégorie"] : []), "Désignation", "Empl. / réf. ENOGIA", "Qté", "Article du stock", "Stock", "Couvre", ""].map((h, i) => <th key={i} style={{ ...th, textAlign: h === "Qté" || h === "Stock" || h === "Couvre" ? "right" : "left" }}>{h}</th>)}</tr></thead>
          <tbody>{L.map(l => { const mi = MI[R.lines.indexOf(l)], A = l.art ? R.arts[l.art.id] : null, cov = A ? Math.floor(Math.max(0, l.art.qty || 0) / A.need) : null;
            return <tr key={l.i} style={{ background: C.LINK_CHECK.includes(mi.how) ? T.amber100 : !l.art ? T.surface : "transparent" }}>{hasCat && <td style={td}>{l.cat}</td>}<td style={td}>{l.des}<div style={muted}>{l.ref}</div></td><td style={td}>{l.empl || l.four}<div style={muted}>{l.ref || l.refF}</div></td><td style={{ ...td, textAlign: "right" }}>{l.qty}</td>
              <td style={td}>{l.art ? <><b style={{ fontFamily: T.fontMono }}>{l.art.ref}</b> {l.art.designation}<Tag how={mi.how} score={mi.score} /></> : <span style={muted}>{mi.how === "ignored" ? "non suivi" : mi.how === "machine" ? "livré avec la machine (hors stock)" : "non relié"}</span>}</td>
              <td style={{ ...td, textAlign: "right" }}>{l.art ? (l.art.qty ?? "?") : ""}</td><td style={{ ...td, textAlign: "right", fontWeight: 600, color: cov == null ? T.ink500 : cov >= R.N ? T.emerald600 : T.red600 }}>{cov == null ? "" : cov + " c."}</td>
              <td style={{ ...td, whiteSpace: "nowrap" }}>{C.LINK_CHECK.includes(mi.how) && <button type="button" onClick={() => { setCfg(g, { links: { ...links, [l.i]: C.linkValue(mi.art) } }); ui.notify("Lien enregistré", "ok"); }} style={btn("pri")}>Confirmer</button>} <button type="button" onClick={() => onLink(l.i)} style={btn()}>{l.art ? "Changer" : "Relier"}</button></td></tr>; })}</tbody></table></div>}
      </details>; })}
    {!Object.keys(byT).length && <div style={{ ...card(), color: T.emerald600, fontSize: FZF.sm }}>Rien à vérifier</div>}
    <div style={{ display: "flex", gap: 6 }}><button type="button" onClick={() => setOpened(new Set(Object.keys(byT)))} style={btn()}>Tout déplier</button><button type="button" onClick={() => setOpened(new Set())} style={btn()}>Tout replier</button></div>
  </div>);
}
// relier une ligne de nomenclature à un article du stock (caisseLink)
function LinkDialog({ i, line, stock, onClose, onSet }) {
  const [q, setQ] = useState(((C.bomKey(line[2]) || "").split("|")[1]) || line[5] || ""), k = C.nz(q);
  const L = stock.filter(a => !k || C.nz(a.ref + " " + a.designation + " " + (a.refFournisseur || "") + " " + (a.fournisseur || "")).includes(k)).slice(0, 25);
  return <Dialog title="Relier au stock" onClose={onClose}>
    <span style={muted}>{line[2]} · {line[4]} {line[5]}</span>
    <input value={q} onChange={e => setQ(e.target.value)} aria-label="Rechercher un article" placeholder="Rechercher : référence, désignation, réf. fournisseur…" autoComplete="off" style={{ ...inp(), width: "100%" }} />
    <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: "40dvh", overflow: "auto" }}>{L.length ? L.map(a => <button key={a.id} type="button" onClick={() => onSet(a.id)} style={{ ...btn(), justifyContent: "flex-start", textAlign: "left", flexWrap: "wrap", minHeight: 44 }}><b style={{ fontFamily: T.fontMono }}>{a.ref}</b> {a.designation}<span style={{ ...muted, width: "100%" }}>{a.fournisseur || ""} {a.refFournisseur || ""} · stock {a.qty ?? "?"}</span></button>) : <span style={muted}>Aucun article trouvé</span>}</div>
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}><button type="button" onClick={() => onSet("none")} style={btn()}>Ne pas suivre cette ligne</button><button type="button" onClick={() => onSet(null)} style={btn()}>Lien automatique</button></div>
  </Dialog>;
}
// une caisse : N° de PJ, anneaux remplie / dispo, lignes à cocher (cocher = sortie de stock, décocher = retour en stock)
function CaisseDetail({ open, setOpen, bom, models, stock, cfg, data, prio, orcApi, terrain, ui, sessions, who, defG }) {
  const g = open.g || defG, k = open.k, [filter, setFilter] = useState("todo"), [byEmpl, setByEmpl] = useState(false), [opened, setOpened] = useState(() => new Set());
  const R = C.caisseCompute({ bom, g, stock, cfg, data, minN: k }); if (!R) return null;
  let c = R.crates[k - 1];
  if (open.g) { const M = C.caisseComputeMix({ bom, stock, cfg, data, prio }), mc = M.crates.find(x => x.g === g && x.k === k); if (mc) c = { ...mc, miss: mc.miss.map(m => ({ ...m, l: R.lines[m.l.i] })) }; }
  const d = C.cdat(data, g, k, bom), chk = d.checked || {}, missMap = {}; c.miss.forEach(m => { missMap[m.l.i] = m.q; });
  let L = R.lines.filter(l => filter === "all" || (filter === "todo" && !chk[l.i]) || (filter === "miss" && missMap[l.i]) || (filter === "done" && chk[l.i]));
  const sess = d.pj ? sessions.find(s => C.nz(s.projet) === C.nz(d.pj)) : null, groups = {};
  if (byEmpl) { L = L.slice().sort((a, b) => String(a.empl || (a.art && a.art.emplacement) || "zz").localeCompare(String(b.empl || (b.art && b.art.emplacement) || "zz"), "fr", { numeric: true })); groups["Tournée de préparation (par emplacement)"] = L; } else L.forEach(l => { (groups[l.type] = groups[l.type] || []).push(l); });
  const write = nd => orcApi.put("caisses", nd.id, { ...nd, gamme: g, k, ver: (bom[g] || {}).ver || "" });
  const toggle = async (l, ask = true) => { const line = bom[g].lines[l.i], art = l.art;
    if (!chk[l.i] && ask && art && (art.qty || 0) < line[6] && !(await ui.confirm({ title: "Stock insuffisant", message: "Le stock indique " + (art.qty || 0) + " pour " + line[6] + " nécessaires. Cocher quand même (stock à corriger) ?", confirmLabel: "Cocher" }))) return null;
    const r = C.caisseToggle(d, l.i, line, who); if (art) await terrain.moveStock(art.id, r.move.mode, r.move.qty, r.move.machine); return r.d; };
  const toggleOne = async l => { const nd = await toggle(l); if (nd) await write(nd); };
  const fillGroup = async ty => { const todo = C.groupToFill(R, k, d)(ty); if (!todo.length || !(await ui.confirm({ title: "Marquer " + todo.length + " ligne(s) « " + ty + " » comme remplies ?", message: "Les pièces sortiront du stock.", confirmLabel: "Tout remplir" }))) return;
    let cur = d; for (const l of todo) { const line = bom[g].lines[l.i], r = C.caisseToggle(cur, l.i, line, who); if (l.art) await terrain.moveStock(l.art.id, r.move.mode, r.move.qty, r.move.machine); cur = r.d; } await write(cur); ui.notify(todo.length + " ligne(s) remplie(s)", "ok"); };
  const types = [...new Set(R.lines.map(l => l.type))];
  return (<Dialog title={"Caisse " + k + " · " + ((models[g] || {}).name || g)} onClose={() => setOpen(null)}>
    <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}><CrateSvg c={{ ...c, k }} small />
      <div style={{ flex: 1, minWidth: 180, display: "flex", flexDirection: "column", gap: 4 }}><label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: FZF.sm }}>N° PJ<input defaultValue={d.pj || ""} key={d.pj || ""} placeholder="ex. PJ440" autoComplete="off" aria-label="N° de PJ de la caisse"
        onBlur={async e => { const pj = C.normPj(e.target.value); if (pj === (d.pj || "")) return; await write({ ...d, pj }); ui.notify(pj ? "Caisse " + k + " affectée à " + pj : "Affectation retirée", "ok"); }} style={{ ...inp(), width: 140 }} /></label>
        {sess && <span style={{ fontSize: 12, color: T.emerald600 }}>Machine {sess.projet} en montage</span>}</div>
      <Ring p={c.fillPct} col={T.emerald600} label="remplie" /><Ring p={c.pct} col={c.miss.length ? T.amber500 : T.emerald600} label="dispo stock" /></div>
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      <div role="group" aria-label="Filtrer les lignes" style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{[["todo", "À remplir", c.total - c.filled], ["miss", "Manquants", c.miss.length], ["done", "Remplies", c.filled], ["all", "Tout", c.total]].map(([f, l, n]) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} style={btn(filter === f ? "pri" : "sec")}>{l} <b>{n}</b></button>)}</div>
      <button type="button" onClick={() => setByEmpl(x => !x)} style={btn()}>{byEmpl ? "Par sous-ensemble" : "Trier par emplacement"}</button>
      {!byEmpl && <><button type="button" onClick={() => setOpened(new Set(types))} style={btn()}>Tout déplier</button><button type="button" onClick={() => setOpened(new Set())} style={btn()}>Tout replier</button></>}</div>
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{Object.keys(groups).length ? Object.entries(groups).map(([ty, G]) => { const todo = G.filter(l => !chk[l.i]).length, mq = G.filter(l => missMap[l.i] && !chk[l.i]).length;
      return <details key={ty} open={byEmpl || opened.has(ty)} onToggle={e => { if (byEmpl) return; const o = e.currentTarget.open; setOpened(s => { const n = new Set(s); if (o) n.add(ty); else n.delete(ty); return n; }); }} style={{ background: T.surface, borderRadius: 14, padding: "6px 10px" }}>
        <summary style={{ cursor: "pointer", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", minHeight: 36 }}><b style={{ fontSize: FZF.sm }}>{ty}</b><span style={muted}>{todo ? (G.length - todo) + "/" + G.length : "complet"}{mq ? " · " + mq + " manquant" + (mq > 1 ? "s" : "") : ""}</span>
          {!byEmpl && G.some(l => !chk[l.i] && !missMap[l.i]) && <button type="button" onClick={e => { e.preventDefault(); fillGroup(ty); }} style={{ ...btn(), marginLeft: "auto", minHeight: 34 }}>Tout remplir</button>}</summary>
        {G.map(l => { const on = !!chk[l.i], m = missMap[l.i]; return <div key={l.i} style={{ display: "flex", gap: 10, alignItems: "center", borderTop: "1px solid " + T.line, padding: "6px 0" }}>
          <button type="button" role="checkbox" aria-checked={on} aria-label={"Ligne remplie : " + l.des} onClick={() => toggleOne(l)} style={{ width: 40, height: 40, flexShrink: 0, borderRadius: 10, border: "2px solid " + (on ? T.emerald600 : T.fieldLine), background: on ? T.emerald600 : T.card, color: T.onFill, cursor: "pointer", display: "grid", placeItems: "center" }}>{on && <NavIcon name="check" size={18} />}</button>
          <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: FZF.sm }}>{l.des}</b><div style={muted}>{l.art ? l.art.ref + (l.art.emplacement ? " · " + l.art.emplacement : "") + " · stock " + (l.art.qty ?? "?") : ((l.empl && !/livr/i.test(l.empl) ? l.empl + " · " : "") + (/livr/i.test(l.empl) ? "livré avec la machine" : "non relié au stock"))}{on && chk[l.i].by ? " · rempli par " + chk[l.i].by : ""}</div></div>
          <div style={{ textAlign: "right" }}><b>× {l.qty}</b>{m && !on && <div style={{ fontSize: 12, color: T.red600 }}>manque {m}</div>}</div></div>; })}
      </details>; }) : <div style={{ fontSize: FZF.sm, color: T.emerald600 }}>Rien dans ce filtre</div>}</div>
    <button type="button" onClick={() => setOpen(null)} style={{ ...btn("pri"), alignSelf: "flex-end" }}>Fermer</button>
  </Dialog>);
}
const G_SHORT = C.G_SHORT;

// ═════ v630 (maquette v629-caisses-ordo.html, logo C validé) : caisses des PJ de l'ordo
// logo C : caisse au trait dans un anneau d'avancement (remplissage) ; fermée, teintée et cochée quand elle est prête
export function CrateLogo({ pct = 0, ready, late, size = 56 }) {
  const col = ready ? T.emerald600 : late ? T.red600 : T.info600, r = 28, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct));
  return <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" style={{ flexShrink: 0 }}>
    <circle cx="32" cy="32" r={r} fill="none" stroke={T.surface} strokeWidth="4" />
    {(ready || p > 0) && <circle cx="32" cy="32" r={r} fill="none" stroke={col} strokeWidth="4" strokeLinecap="round" strokeDasharray={(ready ? c : c * p / 100) + " " + c} transform="rotate(-90 32 32)" />}
    <path d="M18 26l14-7 14 7v15l-14 7-14-7z" fill={ready ? T.emerald100 : "none"} stroke={ready ? T.emerald600 : T.ink900} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M18 26l14 7 14-7M32 33v15" fill="none" stroke={ready ? T.emerald600 : T.ink900} strokeWidth="2.2" strokeLinejoin="round" />
    {!ready && <path d="M25 22.5l14 7" stroke={T.ink900} strokeWidth="2.2" />}
    {ready && <><circle cx="46" cy="44" r="8" fill={T.emerald600} /><path d="M42 44l3 3 5-5" fill="none" stroke={T.onFill} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></>}
  </svg>;
}
const ORDO_ST = { ready: ["Prête", "ok"], late: ["En retard", "bad"], prep: ["En préparation", "info"], todo: ["À commencer", ""] };
const Chip = ({ k, children }) => <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZF.sm, fontWeight: 500, whiteSpace: "nowrap", color: k === "bad" ? T.red600 : T.ink900 }}><span aria-hidden="true" style={{ width: 7, height: 7, flexShrink: 0, borderRadius: 7, background: k === "ok" ? T.emerald600 : k === "bad" ? T.red600 : k === "warn" ? T.amber500 : k === "info" ? T.info600 : T.ink300 }} />{children}</span>;
// v765 : date en mots (« 3 nov. », l'année seulement si ce n'est pas l'année en cours)
const fdO = iso => { if (!iso) return "—"; const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); if (isNaN(d)) return "—"; const o = { day: "numeric", month: "short" }; if (d.getFullYear() !== new Date().getFullYear()) o.year = "numeric"; return d.toLocaleDateString("fr-FR", o); };
const inDays = (iso, today, past) => { const n = Math.round((new Date(iso + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5); return n === 0 ? "aujourd'hui" : n > 0 ? (n < 14 ? "dans " + n + " j" : "dans " + Math.round(n / 7) + " sem.") : past ? past + -n + " j" : -n + " j de retard"; };
const PlateO = ({ pj }) => <span style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 13, border: "1.5px solid " + T.ink900, borderRadius: 6, padding: "1px 7px", whiteSpace: "nowrap" }}>{pj}</span>;

export function CaissesTab(p) {
  const [view, setView] = useState("ordo");
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div role="tablist" aria-label="Caisses" style={{ display: "flex", gap: 16, borderBottom: "1px solid " + T.line }}>
      {[["ordo", "Caisses de l'ordo"], ["salves", "Salves par gamme"]].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)}
        style={{ border: "none", background: "transparent", padding: "8px 0", minHeight: 36, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: view === k ? 600 : 500, color: view === k ? T.ink900 : T.ink500, borderBottom: "2px solid " + (view === k ? T.ink900 : "transparent") }}>{l}</button>)}
    </div>
    {view === "ordo" ? <OrdoView {...p} /> : <SalvesView {...p} />}
  </div>;
}

function OrdoView({ ref0, terrain, orc, orcApi, ui, me, rows, appros, canPrio, onAchats }) {
  const bom = useMemo(() => (ref0 && ref0.CAISSE_BOM) || {}, [ref0]), models = (ref0 && ref0.MODELS) || {}, stock = terrain.stockList;
  const cfg = useMemo(() => (orc && orc.planConfig && orc.planConfig.caisses) || {}, [orc]), data = useMemo(() => (orc && orc.caisses) || {}, [orc]);
  const today = new Date().toLocaleDateString("sv-SE"), o = C.ordoCfg(cfg), [openPj, setOpenPj] = useState(null);
  const R = useMemo(() => C.ordoCrates({ rows, bom, stock, cfg, data, today }), [rows, bom, stock, cfg, data, today]);
  const saveOrdo = patch => orcApi.put("planConfig", "caisses", { ...cfg, _ordo: { ...C.ordoCfg(cfg), ...patch } });
  const who = String(me || "").split("@")[0];
  if (!Object.keys(bom).length) return <div style={{ ...card(), ...muted }}>Nomenclatures « Caisse atelier » absentes : le propriétaire importe les données de référence (sous-page Réglages)</div>;
  const longs = R.crates.map(c => ({ c, L: C.longOf(appros, c.pj, o.longWeeks, c.due) })), waiting = longs.reduce((n, x) => n + x.L.filter(a => a.statut !== "livre").length, 0), lateL = longs.reduce((n, x) => n + x.L.filter(a => a.late).length, 0);
  const move = (pj, d) => saveOrdo({ order: C.movePrio(R.order.filter(x => !o.removed.includes(x)).concat(o.removed.filter(x => R.order.includes(x))), pj, d) });
  const del = async c => {
    if (!(await ui.confirm({ title: "Supprimer la caisse " + c.pj + " ?", message: c.filled ? c.filled + " ligne(s) déjà remplie(s) : les pièces restent sorties du stock. Le PJ passe en « sans caisse », vous pourrez la recréer." : "Le PJ passe en « sans caisse » : vous pourrez la recréer.", confirmLabel: "Supprimer", danger: true }))) return;
    const before = o.removed; await saveOrdo({ removed: [...before, c.pj] }); if (!c.filled && data[c.id]) await orcApi.del("caisses", c.id);
    ui.notify("Caisse " + c.pj + " supprimée", "ok", { label: "Annuler", onClick: () => saveOrdo({ removed: before }) });
  };
  const tile = (l, v, sub, col) => <div style={{ ...card(), flex: "1 1 160px" }}><div style={muted}>{l}</div><div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, color: col || T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</div>{sub && <div style={muted}>{sub}</div>}</div>;
  const late = R.crates.filter(c => c.state === "late").length, cur = openPj && R.crates.find(c => c.pj === openPj);
  const phone = ui && ui.isPhone ? ui.isPhone() : false; // v850 (lot 9 téléphone) : une carte par caisse
  const apChip = L => { const wait = L.filter(a => a.statut !== "livre"), lt = L.filter(a => a.late); return !appros ? <span style={muted}>Achats non lus</span> : !L.length ? <Chip k="">aucun</Chip> : lt.length ? <Chip k="bad">{lt.length} livré{lt.length > 1 ? "s" : ""} après la date</Chip> : wait.length ? <Chip k="warn">{wait.length} attendu{wait.length > 1 ? "s" : ""}</Chip> : <Chip k="ok">tout livré</Chip>; };
  const prioMenu = (c, i) => canPrio && <OrcMore label={"Actions : caisse " + c.pj} items={[{ label: "Monter d'un rang", onClick: () => move(c.pj, -1), disabled: i === 0, hint: i === 0 ? "Déjà en tête" : undefined }, { label: "Descendre d'un rang", onClick: () => move(c.pj, 1), disabled: i === R.crates.length - 1, hint: i === R.crates.length - 1 ? "Déjà en dernier" : undefined }, { label: "Supprimer la caisse", icon: "trash", danger: true, onClick: () => del(c) }]} />;
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      {tile("Caisses à préparer", R.crates.length, "PJ arrivant dans les " + C.ORDO_WEEKS + " semaines")}
      {tile("Prêtes", R.crates.filter(c => c.state === "ready").length, "sur " + R.crates.length, T.emerald600)}
      {tile("En retard", late, "pas prête à J-" + C.READY_BEFORE + " de l'arrivée du skid", late ? T.red600 : null)}
      {tile("Appros longs en attente", waiting, lateL ? "dont " + lateL + " livraison" + (lateL > 1 ? "s" : "") + " après la date « prête pour le »" : "aucune après la date « prête pour le »", lateL ? T.red600 : null)}
    </div>
    <section aria-label="Caisses dans l'ordre de l'ordo" style={card()}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
        <b style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 500, flex: "1 1 260px" }}>Caisses dans l'ordre de l'ordo</b>
        {R.manual && <Chip k="warn">Ordre modifié à la main</Chip>}
        {R.manual && canPrio && <button type="button" onClick={() => saveOrdo({ order: [] })} style={btn()}>Revenir à l'ordre de l'ordo</button>}
        <label style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 12, color: T.ink700 }}>Appro long à partir de
          <select value={o.longWeeks} disabled={!canPrio} onChange={e => saveOrdo({ longWeeks: +e.target.value })} style={{ ...inp(), minHeight: 32 }}>{[4, 6, 8, 10, 12].map(w => <option key={w} value={w}>{w} semaines</option>)}</select></label>
      </div>
      <p style={{ margin: "0 0 8px", ...muted }}>Ordre = date d'arrivée du skid dans le planning ; le stock est réservé caisse après caisse dans cet ordre.{canPrio ? " Le menu ⋯ d'une ligne change sa priorité." : ""} Une caisse doit être prête {C.READY_BEFORE} jours avant l'arrivée du skid</p>
      {R.crates.length && phone ? <ul aria-label="Caisses" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>{R.crates.map((c, i) => { const [sl, sk] = ORDO_ST[c.state];
        return <li key={c.pj} style={{ borderRadius: 12, background: T.surface, padding: "10px 12px", boxShadow: c.state === "late" ? "inset 3px 0 0 " + T.red600 : "none" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}><button type="button" onClick={() => setOpenPj(c.pj)} aria-label={"Ouvrir la caisse " + c.pj} style={{ all: "unset", position: "relative", flex: 1, minWidth: 0, cursor: "pointer", minHeight: 44, display: "flex", gap: 10, alignItems: "center" }}>
            <CrateLogo pct={c.fillPct} ready={c.state === "ready"} late={c.state === "late"} size={36} />
            <span style={{ minWidth: 0 }}><span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><b style={{ fontFamily: T.fontDisplay, fontWeight: 500, fontSize: 15 }}>{c.prio}</b><PlateO pj={c.pj} /><span style={{ fontSize: 13, color: T.ink700 }}>{G_SHORT[c.g] || c.gamme}</span></span>
              {c.nom && <span style={{ display: "block", fontSize: 13, color: T.ink500 }}>{c.nom}</span>}</span></button>{prioMenu(c, i)}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8, fontSize: 14 }}>
            <span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Arrivée du skid</span>{fdO(c.arrivee)}</span>
            <span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Prête pour le</span><span style={{ color: c.state === "late" ? T.red600 : T.ink900, fontWeight: c.state === "late" ? 600 : 400 }}>{fdO(c.due)} · {inDays(c.due, today)}</span></span>
            <span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Caisse</span><Chip k={sk}>{sl}</Chip> <span style={{ fontSize: 12, color: T.ink500 }}>{c.fillPct} %</span></span>
            <span><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Appros longs</span>{apChip(longs[i].L)}</span></div>
          {c.manual && <div style={{ fontSize: 12, fontWeight: 600, color: T.amber600, marginTop: 6 }}>déplacée à la main</div>}</li>; })}</ul>
      : R.crates.length ? <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}>
        <thead><tr>{["#", "PJ", "Gamme", "Arrivée du skid", "Prête pour le", "Caisse", "Appros longs", ""].map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
        <tbody>{R.crates.map((c, i) => { const [sl, sk] = ORDO_ST[c.state], L = longs[i].L, wait = L.filter(a => a.statut !== "livre"), lt = L.filter(a => a.late);
          return <tr key={c.pj} onClick={() => setOpenPj(c.pj)} style={{ cursor: "pointer" }}>
            <td style={{ ...td, boxShadow: c.state === "late" ? "inset 3px 0 0 " + T.red600 : "none" }}><span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><b style={{ fontFamily: T.fontDisplay, fontWeight: 500, fontSize: 16, minWidth: 22, textAlign: "right" }}>{c.prio}</b>
</span>
              {c.manual && <div style={{ fontSize: 12, fontWeight: 600, color: T.amber600 }}>déplacée à la main</div>}</td>
            <td style={td}><PlateO pj={c.pj} />{c.nom && <div style={muted}>{c.nom}</div>}</td>
            <td style={td}>{G_SHORT[c.g] || c.gamme}</td>
            <td style={td}><b style={{ fontVariantNumeric: "tabular-nums" }}>{fdO(c.arrivee)}</b><div style={muted}>{inDays(c.arrivee, today, "il y a ")}</div></td>
            <td style={td}><b style={{ fontVariantNumeric: "tabular-nums", color: c.state === "late" ? T.red600 : T.ink900 }}>{fdO(c.due)}</b><div style={{ ...muted, color: c.state === "late" ? T.red600 : T.ink500 }}>{inDays(c.due, today)}</div></td>
            <td style={td}><span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}><CrateLogo pct={c.fillPct} ready={c.state === "ready"} late={c.state === "late"} size={36} /><span><Chip k={sk}>{sl}</Chip>
              <div style={muted}>{c.fillPct} % remplie{c.miss.length ? " · " + c.miss.length + " manquant" + (c.miss.length > 1 ? "s" : "") : c.state === "ready" ? "" : " · stock OK"}</div></span></span></td>
            <td style={td}>{!appros ? <span style={muted}>Achats non lus</span> : !L.length ? <Chip k="">aucun</Chip> : lt.length ? <Chip k="bad">{lt.length} livré{lt.length > 1 ? "s" : ""} après la date</Chip> : wait.length ? <Chip k="warn">{wait.length} attendu{wait.length > 1 ? "s" : ""}</Chip> : <Chip k="ok">tout livré</Chip>}</td>
            <td style={{ ...td, textAlign: "right" }}>{canPrio && <OrcMore label={"Actions : caisse " + c.pj} items={[{ label: "Monter d'un rang", onClick: () => move(c.pj, -1), disabled: i === 0, hint: i === 0 ? "Déjà en tête" : undefined }, { label: "Descendre d'un rang", onClick: () => move(c.pj, 1), disabled: i === R.crates.length - 1, hint: i === R.crates.length - 1 ? "Déjà en dernier" : undefined }, { label: "Supprimer la caisse", icon: "trash", danger: true, onClick: () => del(c) }]} />}</td>
          </tr>; })}</tbody></table></div>
        : <p style={{ margin: 0, ...muted }}>Aucun PJ de l'ordo n'arrive dans les {C.ORDO_WEEKS} prochaines semaines avec une gamme dont la nomenclature est chargée</p>}
      {R.removed.length > 0 && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 10, fontSize: FZF.sm }}><span style={muted}>Sans caisse :</span>
        {R.removed.map(x => <span key={x.pj} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><PlateO pj={x.pj} />{canPrio && <button type="button" onClick={() => saveOrdo({ removed: o.removed.filter(pj => pj !== x.pj) })} style={{ ...btn(), minHeight: 32 }}>Recréer</button>}</span>)}</div>}
    </section>
    {cur && <PjCaisseDetail c={cur} bom={bom} models={models} stock={stock} cfg={cfg} orcApi={orcApi} terrain={terrain} ui={ui} who={who} L={C.longOf(appros, cur.pj, o.longWeeks, cur.due)} hasAppros={!!appros} weeks={o.longWeeks} onAchats={onAchats} onClose={() => setOpenPj(null)} />}
  </div>;
}

// détail d'une caisse de PJ : appros longs (Achats / Appro) puis lignes de la nomenclature à cocher (cocher = sortie de stock)
function PjCaisseDetail({ c, bom, models, stock, cfg, orcApi, terrain, ui, who, L, hasAppros, weeks, onAchats, onClose }) {
  const g = c.g, d = c.d, chk = d.checked || {}, lines = C.bomLines(bom, g, stock, C.gcfgOf(cfg, g, bom).links), missMap = {}; c.miss.forEach(m => { missMap[m.l.i] = m.q; });
  const [opened, setOpened] = useState(() => new Set(["__long"])), groups = {}; lines.forEach(l => { (groups[l.type] = groups[l.type] || []).push(l); });
  const write = nd => orcApi.put("caisses", c.id, { ...nd, gamme: g, pj: c.pj, ver: (bom[g] || {}).ver || "" });
  const toggle = async l => { const line = bom[g].lines[l.i], art = l.art;
    if (!chk[l.i] && art && (art.qty || 0) < line[6] && !(await ui.confirm({ title: "Stock insuffisant", message: "Le stock indique " + (art.qty || 0) + " pour " + line[6] + " nécessaires. Cocher quand même (stock à corriger) ?", confirmLabel: "Cocher" }))) return;
    const r = C.caisseToggle({ ...d, pj: c.pj }, l.i, line, who); if (art) await terrain.moveStock(art.id, r.move.mode, r.move.qty, r.move.machine); await write(r.d); };
  const tog = k => setOpened(s => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const wait = L.filter(a => a.statut !== "livre");
  return <Dialog title={"Caisse " + c.pj + " · " + ((models[g] || {}).name || G_SHORT[g] || g)} onClose={onClose}>
    <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}><CrateLogo pct={c.fillPct} ready={c.state === "ready"} late={c.state === "late"} size={64} />
      <div style={{ flex: 1, minWidth: 200 }}><div style={{ fontSize: FZF.sm }}>Prête pour le <b>{fdO(c.due)}</b> · skid le {fdO(c.arrivee)}</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}><Chip k={ORDO_ST[c.state][1]}>{ORDO_ST[c.state][0]}</Chip><Chip k="info">{c.fillPct} % remplie</Chip>{c.miss.length ? <Chip k="warn">{c.miss.length} manquant{c.miss.length > 1 ? "s" : ""} en stock</Chip> : <Chip k="ok">stock OK</Chip>}</div></div></div>
    <details open={opened.has("__long")} onToggle={e => { if (e.currentTarget.open !== opened.has("__long")) tog("__long"); }} style={{ background: T.surface, borderRadius: 14, padding: "6px 10px", boxShadow: "inset 3px 0 0 " + T.info600 }}>
      <summary style={{ cursor: "pointer", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", minHeight: 36 }}><b style={{ fontSize: FZF.sm }}>Appros longs (Achats / Appro)</b>
        <span style={muted}>{!hasAppros ? "Achats / Appro non lu (accès)" : L.length ? L.length + " ligne" + (L.length > 1 ? "s" : "") + " · " + (L.length - wait.length) + " livrée" + (L.length - wait.length > 1 ? "s" : "") + " · " + wait.length + " attendue" + (wait.length > 1 ? "s" : "") : "aucune ligne de plus de " + weeks + " semaines"}</span></summary>
      {L.map((a, i) => <div key={i} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 8, alignItems: "start", borderTop: "1px solid " + T.line, padding: "6px 0", fontSize: FZF.sm }}>
        <div><b style={{ fontWeight: 500 }}>{a.des}</b>{a.four ? " — " + a.four : ""}<div style={muted}>{[a.po || "pas de PO", "délai " + a.lt + " j", a.livraison ? (a.statut === "livre" ? "livré le " : "livraison prévue le ") + fdO(a.livraison) : "pas de date de livraison"].join(" · ")}{a.late ? " (après la date « prête pour le »)" : ""}</div></div>
        <Chip k={a.statut === "livre" ? "ok" : a.late ? "bad" : "warn"}>{a.statut === "livre" ? "Livré" : a.livraison ? "Attendu le " + fdO(a.livraison).slice(0, 5) : a.po ? "Commandé" : "À commander"}</Chip></div>)}
      {onAchats && <button type="button" onClick={onAchats} style={{ ...btn(), marginTop: 6 }}><NavIcon name="arrow" size={14} />Ouvrir Achats / Appro</button>}
    </details>
    {Object.entries(groups).map(([ty, G]) => { const done = G.filter(l => chk[l.i]).length;
      return <details key={ty} open={opened.has(ty)} onToggle={e => { if (e.currentTarget.open !== opened.has(ty)) tog(ty); }} style={{ background: T.surface, borderRadius: 14, padding: "6px 10px" }}>
        <summary style={{ cursor: "pointer", display: "flex", gap: 8, alignItems: "center", minHeight: 36 }}><b style={{ fontSize: FZF.sm }}>{ty}</b><span style={muted}>{done} / {G.length}</span></summary>
        {G.map(l => { const on = !!chk[l.i], m = missMap[l.i]; return <div key={l.i} style={{ display: "flex", gap: 10, alignItems: "center", borderTop: "1px solid " + T.line, padding: "6px 0" }}>
          <button type="button" role="checkbox" aria-checked={on} aria-label={"Ligne remplie : " + l.des} onClick={() => toggle(l)} style={{ width: 40, height: 40, flexShrink: 0, borderRadius: 10, border: "2px solid " + (on ? T.emerald600 : T.fieldLine), background: on ? T.emerald600 : T.card, color: T.onFill, cursor: "pointer", display: "grid", placeItems: "center" }}>{on && <NavIcon name="check" size={18} />}</button>
          <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: FZF.sm, fontWeight: 500 }}>{l.des}</b><div style={muted}>{l.art ? l.art.ref + (l.art.emplacement ? " · " + l.art.emplacement : "") + " · stock " + (l.art.qty ?? "?") : "non relié au stock"}</div></div>
          <div style={{ textAlign: "right" }}><b>× {l.qty}</b>{m && !on && <div style={{ fontSize: 12, color: T.red600 }}>manque {m}</div>}</div></div>; })}
      </details>; })}
    <button type="button" onClick={onClose} style={{ ...btn("pri"), alignSelf: "flex-end" }}>Fermer</button>
  </Dialog>;
}
