// v581 — Production ORC, lot 4c : onglet « VSM » = cartographie de la chaîne de valeur de l'app « Checklist Montage » (scVSM, index.html
// l. 5544-5935) : panneau Données / Indicateurs / Analyse, dessin du flux (étapes en série, productions sous-traitées en parallèle, flux
// d'information, goulots), frise du lead time, export SVG. Logique : ./vsmModel. Valeurs enregistrées dans orc_planConfig/vsm (éditeurs).
// Fichier du kit : React, thème, NavIcon et ./ seulement ; le téléchargement passe par ui.download.
import React, { useMemo, useRef, useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import * as V from "./vsmModel";
import { OrcMore } from "./OrcMore"; // v765 : export dans ⋯

const card = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px", minWidth: 0 });
const btn = (kind = "sec") => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.navy900 : "transparent", color: kind === "pri" ? T.onFill : T.ink900,
  borderRadius: 10, minHeight: 36, padding: "0 12px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 });
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, minHeight: 36, padding: "0 8px", boxSizing: "border-box", width: "100%" });
const muted = { fontSize: 12, get color() { return T.ink500; } }; // v624 : accesseurs (clair / sombre)
const TYPE_LBL = { ext: "externe", int: "interne", sup: "sous-traitant" };
const TAG_COL = () => ({ bad: [T.red100, T.red600], warn: [T.amber100, T.amber600], ok: [T.emerald100, T.emerald600] });
const FIELD_LBL = [["tc", "Temps de cycle (min)"], ["ta", "Attente (min)"], ["op", "Techniciens"], ["qual", "Qualité (%)"]];

function Drawing({ steps, par, iflows, k, scores, sel, onSel, svgRef }) {
  const L = V.vsmLayout(steps, par), byId = Object.fromEntries(steps.map(s => [s.id, s])), [tip, setTip] = useState(null);
  const C = { line: T.ink300, info: T.violet600, infoBg: T.violet100, va: T.emerald600, nva: T.info600, bot: T.amber600, wait: T.red500, text: T.ink900, sub: T.ink500 };
  const mid = L.R1 + L.BH / 2, arrows = [], labels = [];
  const ln = (x1, y1, x2, y2, end = true, dash = "", col = C.line) => arrows.push(<line key={arrows.length} x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth="1.5" strokeDasharray={dash} markerEnd={end ? "url(#vsmA)" : undefined} />);
  const path = (d, col, dash, mk) => arrows.push(<path key={arrows.length} d={d} fill="none" stroke={col} strokeWidth="1.5" strokeDasharray={dash} markerEnd={mk} />);
  const lbl = (x, y, t) => { const w = t.length * 7 + 10; labels.push(<g key={labels.length}><rect x={x - w / 2} y={y - 12} width={w} height={16} rx="3" fill={C.infoBg} /><text x={x} y={y} fontSize="12" fontWeight="500" textAnchor="middle" fill={C.info}>{t}</text></g>); };
  L.before.forEach((id, i) => { if (i < L.before.length - 1) ln(L.xm[id] + L.BW, mid, L.xm[L.before[i + 1]], mid); });
  if (par.length && L.before.length && L.after.length) { const last = L.before[L.before.length - 1], fk = L.xm[last] + L.BW + 16, jn = L.xm[L.after[0]] - 16;
    ln(L.xm[last] + L.BW, mid, fk, mid, false); par.forEach(id => { const y = L.rows[id] + L.BH / 2; ln(fk, mid, fk, y, false); ln(fk, y, L.parX, y); ln(L.parX + L.BW, y, jn, y, false); ln(jn, y, jn, mid, false); }); ln(jn, mid, L.xm[L.after[0]], mid); }
  L.after.forEach((id, i) => { if (i < L.after.length - 1) ln(L.xm[id] + L.BW, mid, L.xm[L.after[i + 1]], mid); });
  // ordres vers les sous-traitants : OMT (1re branche) et fiche de conditionnement (2e), depuis le pôle ordonnancement (comme l'origine)
  if (L.xm.ordo != null && par.length) { const ox = L.xm.ordo + L.BW / 2, sy = L.R1 + L.BH, px = L.parX + L.BW / 2;
    path("M" + ox + "," + sy + " L" + ox + "," + (sy + 20) + " L" + px + "," + (sy + 20) + " L" + px + "," + L.R2, C.info, "5,3", "url(#vsmI)"); lbl((ox + px) / 2, sy + 21, "OMT");
    if (par[1]) { path("M" + (ox + 14) + "," + sy + " L" + (ox + 14) + "," + (sy + 34) + " L" + (px + 8) + "," + (sy + 34) + " L" + (px + 8) + "," + L.R3, C.info, "5,3", "url(#vsmI)"); lbl((ox + 14 + px) / 2, sy + 35, "Fiche cond."); } }
  iflows.forEach(f => { if (L.xm[f.from] == null || L.xm[f.to] == null) return; const deep = ["achat", "ordo"].includes(f.from) ? 68 : 50, off = deep === 68 ? 26 : 8, x1 = L.xm[f.from] + L.BW / 2, x2 = L.xm[f.to] + L.BW / 2, ay = L.R1 - deep;
    path("M" + x1 + "," + L.R1 + " C" + x1 + "," + ay + " " + x2 + "," + ay + " " + x2 + "," + L.R1, C.info, "5,3", "url(#vsmI)"); lbl((x1 + x2) / 2, ay + off, f.lbl); });
  const box = (s, x, y) => { const bot = V.isBottleneck(scores, s.id), on = sel === s.id, words = s.name.split(" "), two = s.name.length > 14 && words.length > 1, h = Math.ceil(words.length / 2);
    return <g key={s.id + y} role="button" tabIndex={0} aria-label={s.name + (s.type !== "ext" ? " — cycle " + V.vsmFmt(s.tc) + ", attente " + V.vsmFmt(s.ta) + (bot ? ", goulot" : "") + (s.va ? ", valeur ajoutée" : "") : "")} style={{ cursor: "pointer" }}
      onClick={() => onSel(s.id)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSel(s.id); } }} onMouseEnter={() => setTip({ s, x, y })} onMouseLeave={() => setTip(null)} onFocus={() => setTip({ s, x, y })} onBlur={() => setTip(null)}>
      <rect x={x} y={y} width={L.BW} height={L.BH} rx="8" fill={s.type === "ext" ? T.surface : T.card} stroke={on ? T.navy900 : bot ? C.bot : s.va ? C.va : C.line} strokeWidth={on || bot ? 2 : 1} />
      {s.va && <><rect x={x} y={y + L.BH - 4} width={L.BW} height={4} fill={C.va} opacity=".6" /><rect x={x + 6} y={y - 8} width={24} height={16} rx="3" fill={C.va} /><text x={x + 18} y={y + 4} fontSize="12" fontWeight="600" textAnchor="middle" fill={T.onFill}>VA</text></>}
      {bot && <polygon points={(x + L.BW - 14) + "," + y + " " + (x + L.BW) + "," + y + " " + (x + L.BW) + "," + (y + 14)} fill={C.bot} />}
      {s.type === "sup" && <><rect x={x + (s.va ? 33 : 6)} y={y - 8} width={26} height={16} rx="3" fill={T.surface} stroke={C.line} strokeWidth="1" /><text x={x + (s.va ? 46 : 19)} y={y + 4} fontSize="12" textAnchor="middle" fill={C.sub}>ST</text></>}
      {(two ? [words.slice(0, h).join(" "), words.slice(h).join(" ")] : [s.name]).map((t, i) => <text key={i} x={x + L.BW / 2} y={y + (two ? 22 + i * 12 : 29)} fontSize="12" fontWeight="600" textAnchor="middle" fill={C.text}>{t}</text>)}
      {s.type !== "ext" && <><text x={x + 5} y={y + L.BH - 8} fontSize="12" fill={C.sub}>C {V.vsmFmt(s.tc)}</text><text x={x + L.BW - 5} y={y + L.BH - 8} fontSize="12" textAnchor="end" fill={C.sub}>A {V.vsmFmt(s.ta)}</text></>}</g>; };
  const tl = V.vsmTimeline(steps, par, k, L.W - 2 * L.PAD), tlCol = { wait: C.wait, va: C.va, nva: C.nva };
  return <div style={{ position: "relative" }}>
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" width={L.W} height={L.H} viewBox={"0 0 " + L.W + " " + L.H} role="img" aria-label="Cartographie de la chaîne de valeur" style={{ display: "block", background: T.card, fontFamily: "Satoshi, Arial, sans-serif" }}>
      <defs><marker id="vsmA" viewBox="0 0 8 6" refX="7" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill={C.line} /></marker>
        <marker id="vsmI" viewBox="0 0 8 6" refX="7" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill={C.info} /></marker></defs>
      {arrows}{labels}
      {L.before.map(id => byId[id] && box(byId[id], L.xm[id], L.R1))}{par.map(id => byId[id] && box(byId[id], L.parX, L.rows[id]))}{L.after.map(id => byId[id] && box(byId[id], L.xm[id], L.R1))}
      {par.length > 0 && <text x={L.parX + L.BW / 2} y={L.R2 - 8} fontSize="12" textAnchor="middle" fill={C.sub}>Flux parallèles sous-traitants</text>}
      <text x={L.PAD} y={L.TY - 6} fontSize="12" fill={C.sub}>{"Frise — lead time " + V.vsmFmt(k.lt) + " · VA " + V.vsmFmt(k.vaTC) + " · NVA " + V.vsmFmt(k.nva) + " · ratio VA " + k.ratio + " %"}</text>
      {tl.segs.map((g, i) => <rect key={i} x={L.PAD + g.x} y={L.TY} width={g.w} height={14} rx="2" fill={tlCol[g.kind]} opacity={g.kind === "wait" ? 0.55 : 0.8}><title>{g.s.name + " · " + (g.kind === "wait" ? "attente " + V.vsmFmt(g.s.ta) : "cycle " + V.vsmFmt(g.s.tc))}</title></rect>)}
    </svg>
    {tip && tip.s.type !== "ext" && <div role="tooltip" style={{ position: "absolute", left: Math.min(tip.x, L.W - 200), top: tip.y + L.BH + 6, zIndex: 5, background: T.card, boxShadow: T.shadowCard, borderRadius: 16, padding: "10px 12px", fontSize: 12, minWidth: 190, pointerEvents: "none" }}>
      <b style={{ display: "block", marginBottom: 4 }}>{tip.s.name}</b>
      {[["Temps de cycle", V.vsmFmt(tip.s.tc)], ["Attente", V.vsmFmt(tip.s.ta)], ["Techniciens", tip.s.op], ["Qualité", tip.s.qual + " %"], ["Valeur ajoutée", tip.s.va ? "oui" : "non"]].map(([a, b]) => <div key={a} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span style={{ color: T.ink500 }}>{a}</span><b style={{ fontWeight: 500 }}>{b}</b></div>)}
      {tip.s.info && <div style={{ ...muted, marginTop: 4 }}>{tip.s.info}</div>}</div>}
  </div>;
}

export function VsmTab({ ref0, orc, orcApi, ui, canEdit }) {
  const saved = orc && orc.planConfig && orc.planConfig.vsm, steps = useMemo(() => V.vsmSteps(ref0, saved), [ref0, saved]), par = V.parOf(ref0), iflows = V.iflowsOf(ref0);
  const k = useMemo(() => V.vsmKpis(steps, par), [steps, par]), scores = useMemo(() => V.vsmScores(steps), [steps]);
  const [tab, setTab] = useState("data"), [sel, setSel] = useState(null), svgRef = useRef(null), timer = useRef(null), [draft, setDraft] = useState(null);
  // v850 (lot 9 téléphone) : au téléphone, la frise (près de 1 900 px) ne s'ouvre qu'à la demande ; le panneau Données / Indicateurs / Analyse la résume
  const phone = ui && ui.isPhone ? ui.isPhone() : false, [showMap, setShowMap] = useState(false);
  const cur = draft || saved || { steps: {} }, view = draft ? V.vsmSteps(ref0, draft) : steps, kv = draft ? V.vsmKpis(view, par) : k, sv = draft ? V.vsmScores(view) : scores;
  const upd = (id, key, val) => { const next = V.setStepPatch(cur, id, key, val); setDraft(next); clearTimeout(timer.current); timer.current = setTimeout(async () => { await orcApi.put("planConfig", "vsm", next); setDraft(null); }, 500); };
  const reset = async () => { if (!(await ui.confirm({ title: "Revenir aux valeurs de départ ?", message: "Les temps, effectifs et qualités saisis sont remplacés par ceux de la cartographie d'origine", confirmLabel: "Revenir" }))) return; const old = cur; await orcApi.put("planConfig", "vsm", { steps: {} });
    ui.notify("Valeurs de départ rétablies", "ok", { label: "Annuler", onClick: () => orcApi.put("planConfig", "vsm", old) }); };
  const exportSvg = () => { if (svgRef.current) ui.downloadSvg(svgRef.current, "vsm_enogia.svg"); }; // v585 : le dessin est lu par le Cockpit (pas de HTML lu dans le kit)
  if (!view.length) return <div style={card()}><p style={{ margin: 0, ...muted }}>La cartographie arrive avec l'import des données de référence (étapes du flux)</p></div>;
  const pick = id => { setSel(s => s === id ? null : id); setTab("data"); };
  return <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
    <aside aria-label="Cartographie : données" style={{ ...card(), flex: "1 1 280px", maxWidth: phone ? "none" : 360, padding: 10, maxHeight: phone ? "none" : "80dvh", overflowY: phone ? "visible" : "auto" }}>
      <div role="tablist" aria-label="Panneau" style={{ display: "flex", gap: 14, borderBottom: "1px solid " + T.line, marginBottom: 8 }}>{[["data", "Données"], ["kpi", "Indicateurs"], ["ana", "Analyse"]].map(([id, l]) =>
        <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} style={{ border: "none", background: "transparent", padding: "6px 0", minHeight: 32, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: tab === id ? 600 : 500, color: tab === id ? T.ink900 : T.ink500, borderBottom: "2px solid " + (tab === id ? T.ink900 : "transparent") }}>{l}</button>)}</div>
      {tab === "data" && <>{view.filter(s => s.id !== V.LAST).map(s => { const o = sel === s.id, ext = s.type === "ext";
        return <div key={s.id} style={{ border: "1px solid " + (o ? T.navy900 : T.line), borderRadius: 12, marginBottom: 6 }}>
          <button type="button" aria-expanded={o} onClick={() => setSel(o ? null : s.id)} style={{ ...btn(), border: "none", width: "100%", background: "transparent" }}><span style={{ width: 8, height: 8, borderRadius: 8, background: s.va ? T.emerald600 : T.info600 }} /><span style={{ flex: 1, textAlign: "left" }}>{s.name}</span><span style={muted}>{TYPE_LBL[s.type] || s.type}</span></button>
          {o && <div style={{ padding: "0 10px 10px", display: "flex", flexDirection: "column", gap: 8 }}>{s.info && <span style={muted}>{s.info}</span>}
            {ext ? <span style={muted}>Étape externe : pas de temps à saisir</span> : <><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>{FIELD_LBL.map(([f, l]) => <label key={f} style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 12, color: T.ink500 }}>{l}
              <input type="number" min="0" max={f === "qual" ? 100 : undefined} value={s[f]} disabled={!canEdit} title={canEdit ? undefined : "Seuls les éditeurs du planning ou les correcteurs modifient la cartographie"} onChange={e => upd(s.id, f, e.target.value)} style={inp()} /></label>)}</div>
              <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: FZF.sm, minHeight: 32 }}><input type="checkbox" checked={!!s.va} disabled={!canEdit} onChange={e => upd(s.id, "va", e.target.checked)} />Valeur ajoutée</label></>}</div>}</div>; })}
        {canEdit && <button type="button" onClick={reset} style={btn()}><NavIcon name="undo" size={14} />Valeurs de départ</button>}
        <p style={{ ...muted, margin: "8px 0 0" }}>Temps en minutes ; temps de cycle = travail sur l'étape, attente = délai avant l'étape. Les valeurs saisies sont enregistrées pour tous</p></>}
      {tab === "kpi" && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {[["Lead time total", V.vsmFmt(kv.lt), 2], ["Temps VA", V.vsmFmt(kv.vaTC), 1], ["Temps NVA", V.vsmFmt(kv.nva), 1], ["Qualité moyenne", String(kv.avgQ).replace(".", ",") + " %", 1], ["Total des attentes", V.vsmFmt(kv.ta), 1]].map(([l, v, span]) =>
          <div key={l} style={{ gridColumn: "span " + span, border: "1px solid " + T.line, borderRadius: 12, padding: 10 }}><div style={muted}>{l}</div><div style={{ fontFamily: T.fontDisplay, fontSize: 24, fontVariantNumeric: "tabular-nums" }}>{v}</div></div>)}
        <div style={{ gridColumn: "span 2", border: "1px solid " + T.line, borderRadius: 12, padding: 10 }}><div style={{ display: "flex", justifyContent: "space-between" }}><span style={muted}>Ratio VA / lead time</span><b style={{ fontFamily: T.fontDisplay, fontSize: 22, fontWeight: 500, color: kv.ratio > 30 ? T.emerald600 : T.red600 }}>{kv.ratio} %</b></div>
          <div style={{ height: 6, background: T.surface, borderRadius: 3, marginTop: 6 }}><div style={{ height: "100%", width: Math.min(100, kv.ratio) + "%", background: kv.ratio > 30 ? T.emerald600 : T.red600, borderRadius: 3 }} /></div>
          <div style={muted}>Objectif lean : plus de 30 % · {kv.ratio > 30 ? "atteint" : "non atteint"}</div></div>
        <p style={{ ...muted, gridColumn: "span 2", margin: 0 }}>Lead time = somme des temps de cycle et des attentes des étapes en série, plus la plus longue des branches sous-traitées. Temps VA = temps de cycle des étapes à valeur ajoutée. Qualité moyenne des étapes internes et sous-traitées</p></div>}
      {tab === "ana" && <>{sv.map(x => { const [bg, fg] = TAG_COL()[x.tag]; return <button key={x.s.id} type="button" onClick={() => pick(x.s.id)} style={{ ...btn(), width: "100%", flexDirection: "column", alignItems: "stretch", padding: "6px 10px", marginBottom: 6, minHeight: 44 }}>
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}><span style={{ flex: 1, textAlign: "left" }}>{x.s.name}</span><span style={{ fontSize: 12, fontWeight: 600, borderRadius: 999, padding: "1px 8px", background: bg, color: fg }}>{x.lbl}</span></span>
          <span style={{ ...muted, textAlign: "left" }}>cycle {V.vsmFmt(x.s.tc)} · attente {V.vsmFmt(x.s.ta)} · qualité {x.s.qual} %</span></button>; })}
        <p style={{ ...muted, margin: 0 }}>Score = temps de cycle 50 % + attente 30 % (relatifs à l'étape la plus longue) + non-qualité 20 % ; goulot au-delà de 0,6, à surveiller au-delà de 0,35. Du plus fort au plus faible</p></>}
    </aside>
    <section aria-label="Cartographie" style={{ ...card(), flex: "3 1 560px", padding: 0, overflow: "hidden" }}>
      <div className="e-tb" style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", padding: "8px 14px", borderBottom: "1px solid " + T.line, ...muted }}>
        {[["Valeur ajoutée", T.emerald600, 2], ["Sans valeur ajoutée", T.ink300, 2], ["Goulot", T.amber600, 0], ["Flux d'information", T.violet600, 8], ["Attente (frise)", T.red500, 2]].map(([l, c, r]) => <span key={l} style={{ display: "inline-flex", gap: 5, alignItems: "center" }}><span style={{ width: 12, height: 10, borderRadius: r, background: c }} />{l}</span>)}
        <span style={{ flex: 1 }} /><span>Toucher une étape = la modifier · survol = détail</span><OrcMore items={[{ label: "Exporter le schéma (SVG)", icon: "download", onClick: exportSvg, disabled: phone && !showMap, hint: phone && !showMap ? "Ouvrez d'abord la frise" : undefined }]} /></div>
      {phone && <div style={{ padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}><span style={{ flex: 1, minWidth: 0, fontSize: 13, color: T.ink700 }}>{view.length} étapes · lead time {V.vsmFmt(kv.lt)} · ratio VA {kv.ratio} %</span>
        <button type="button" aria-expanded={showMap} onClick={() => setShowMap(v => !v)} style={{ ...btn(), minHeight: 44 }}>{showMap ? "Masquer la frise" : "Voir la frise"}</button></div>}
      {(!phone || showMap) && <div style={{ overflow: "auto", minWidth: 0 }}><Drawing steps={view} par={par} iflows={iflows} k={kv} scores={sv} sel={sel} onSel={pick} svgRef={svgRef} /></div>}</section>
  </div>;
}
