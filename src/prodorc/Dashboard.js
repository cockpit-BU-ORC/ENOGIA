// v579 — Production ORC, lot 4a : onglet « Pilotage » = tableau de bord de l'app « Checklist Montage » (renderDashboard, index.html l. 4600)
// avec ses sous-onglets Synthèse, Machines, Qualité, Temps, Flux, Stock, Coûts ; chaque bloc écrit sa règle de calcul (règle V445).
// Logique : ./dashModel. Fournisseurs (score TÜV) arrive avec la qualité fournisseur. Correction des temps : ./TimeCorr (correcteurs seuls).
// Fichier du kit : React, thème, NavIcon et ./ seulement ; écritures par orcApi (orc_dashboard, orc_planConfig/costs, orc_replacements).
import React, { useMemo, useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import * as D from "./dashModel";
import { stepsOf, modelIdOf, modelNameOf, hm } from "./model";
import { ncTypesOf, stockCausesOf, stockStatus, fmtH, fmtWd, ATELIER_H } from "./terrainModel";
import { TimeCorr } from "./TimeCorr";
import * as PL from "./planModel"; // v580 : respect du planning de production

const card = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px", minWidth: 0 });
const btn = (kind = "sec") => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.navy900 : "transparent", color: kind === "pri" ? T.onFill : T.ink900,
  borderRadius: 10, minHeight: 36, padding: "0 12px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 });
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, minHeight: 36, padding: "0 8px", boxSizing: "border-box" });
const muted = { fontSize: 12, get color() { return T.ink500; } }; // v624 : accesseurs (clair / sombre)
const th = { textAlign: "left", fontSize: 12, fontWeight: 600, get color() { return T.ink500; }, padding: "6px 8px", get borderBottom() { return "1px solid " + T.line; }, whiteSpace: "nowrap", position: "sticky", top: 0, get background() { return T.card; } }; // v624 : accesseurs (clair / sombre)
const thR = { ...th, textAlign: "right" };
const td = { padding: "7px 8px", get borderBottom() { return "1px solid " + T.line; }, fontVariantNumeric: "tabular-nums", verticalAlign: "top" }; // v624 : accesseurs (clair / sombre)
const tdR = { ...td, textAlign: "right", whiteSpace: "nowrap" };
const LVL_COL = () => ({ ok: T.emerald600, warn: T.amber600, bad: T.red600, none: T.ink500 });
const LVL_TXT = { ok: "bon", warn: "à surveiller", bad: "mauvais", none: "" };
const pc = v => v == null ? "—" : v + " %";
const dt = iso => iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—";

// chiffre clé : libellé gris au-dessus, chiffre, explication ; couleur seulement bon / à surveiller / mauvais, doublée d'un mot
// v765 (maquette v765) : bare = sans cadre, dans une grille à filets (KpiBand)
function Kpi({ label, value, sub, lvl, bare }) { const col = LVL_COL()[lvl || "none"];
  return <div style={{ ...(bare ? { padding: "10px 16px", borderLeft: "1px solid " + T.line, marginLeft: -1, borderTop: "1px solid " + T.line, marginTop: -1 } : card()), display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}><span style={muted}>{label}</span>
    <span style={{ fontFamily: T.fontDisplay, fontSize: 28, lineHeight: 1.15, color: lvl && lvl !== "none" ? col : T.ink900, fontVariantNumeric: "tabular-nums" }}>{value}</span>
    <span style={muted}>{sub}{lvl && LVL_TXT[lvl] ? " · " + LVL_TXT[lvl] : ""}</span></div>; }
const Grid = ({ children, min = 170 }) => <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(" + min + "px,1fr))", gap: 10 }}>{children}</div>;
// v765 : la règle de calcul reste écrite sous son bloc (V445), repliée en une ligne
const Rule = ({ children }) => <details style={{ margin: "8px 0 0", fontSize: 12, color: T.ink500 }}><summary style={{ cursor: "pointer", color: T.ink700, minHeight: 24 }}>Règle de calcul</summary><p style={{ margin: "4px 0 0", maxWidth: 900, lineHeight: 1.5 }}>{children}</p></details>;
// v765 : chiffres clés sur un seul cadre, séparés par des filets (4 colonnes sur ordinateur)
const KpiBand = ({ children, rule }) => <section style={{ ...card(), padding: "0 0 10px", overflow: "hidden" }}><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(max(190px,22%),1fr))" }}>{children}</div>{rule && <div style={{ padding: "0 16px" }}><Rule>{rule}</Rule></div>}</section>;
function Block({ title, sub, rule, children, right }) {
  return <section style={card()} aria-label={title}><div style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap", marginBottom: 8 }}><h2 style={{ margin: 0, fontSize: FZF.md, fontWeight: 600, flex: 1 }}>{title}{sub && <span style={{ ...muted, fontWeight: 400, marginLeft: 8 }}>{sub}</span>}</h2>{right}</div>
    {children}{rule && <Rule>{rule}</Rule>}</section>;
}
// classement trié, une couleur
function Rank({ rows, fmt, col }) { const mx = rows.length ? Math.max(...rows.map(r => r[1]), 0.0001) : 1;
  return <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>{rows.map(([k, v, extra]) => <div key={k} style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(40px,2fr) auto", gap: 10, alignItems: "center", fontSize: FZF.sm, minHeight: 28 }}>
    <span style={{ minWidth: 0 }}><span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={k}>{k}</span>{extra ? <span style={{ ...muted, display: "block" }}>{extra}</span> : null}</span><span style={{ height: 8, background: T.surface, borderRadius: 2 }}><span style={{ display: "block", height: "100%", width: Math.max(2, v / mx * 100) + "%", background: col || T.info600, borderRadius: 2 }} /></span>
    <b style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums", textAlign: "right", whiteSpace: "nowrap" }}>{fmt(v)}</b></div>)}</div>; }
const Table = ({ head, right = [], children, min = 560 }) => <div style={{ overflowX: "auto", minWidth: 0, maxHeight: 520, overflowY: "auto" }}><table style={{ width: "100%", minWidth: min, borderCollapse: "collapse", fontSize: FZF.sm }}>
  <thead><tr>{head.map((h, i) => <th key={i} style={right.includes(i) ? thR : th}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
const Empty = ({ children }) => <p style={{ margin: 0, color: T.ink500, fontSize: FZF.sm }}>{children}</p>;

const SUBS = [["syn", "Synthèse"], ["mach", "Machines"], ["qual", "Qualité"], ["temps", "Temps"], ["flux", "Flux et andon"], ["stock", "Stock"], ["couts", "Coûts"], ["four", "Fournisseurs"]];
const ANDON_LBL = { red: "arrêt", orange: "besoin d'aide", blue: "attente VE", green: "en production", idle: "en attente" };

export function Dashboard({ ref0, orc, orcApi, terrain, ui, meMail, canFix, onOpenSession, onStock, onPlanning, rwLabel }) {
  const [sub, setSub] = useState("syn"), [ym, setYm] = useState({ y: null, m: null }), [fix, setFix] = useState(null), [crewOpen, setCrewOpen] = useState(false);
  const sessions = terrain.sessionsAll, corr = useMemo(() => (orc && orc.timeCorrections) || {}, [orc]), dash = useMemo(() => (orc && orc.dashboard) || {}, [orc]);
  const cost = useMemo(() => D.costCfgOf(orc && orc.planConfig && orc.planConfig.costs), [orc]);
  const ctx = useMemo(() => ({ ref: ref0, sessions, corr, dash, andon: terrain.andonList, stock: terrain.stockList, manq: terrain.manqList, repl: terrain.replList, flow: (orc && orc.machineFlow) || {}, cost, canFix, ncTypes: ncTypesOf(ref0), rwLabel }),
    [ref0, sessions, corr, dash, terrain.andonList, terrain.stockList, terrain.manqList, terrain.replList, orc, cost, canFix, rwLabel]);
  const by = useMemo(() => D.byYearMonth(sessions), [sessions]), P = D.pickPeriod(by, ym.y, ym.m), list = useMemo(() => (P.y ? by[P.y][P.m] : []) || [], [by, P.y, P.m]);
  const k = useMemo(() => D.monthKpis(list, ctx), [list, ctx]), T0 = useMemo(() => D.todoList(ctx), [ctx]);
  const nva = useMemo(() => D.nvaStats(list, ctx), [list, ctx]), arr = useMemo(() => D.arretStats(list, ctx), [list, ctx]);
  const plan = useMemo(() => { const tasks = Object.entries((orc && orc.planning) || {}).map(([id, v]) => ({ ...v, id })), byId = Object.fromEntries(sessions.map(x => [String(x.id), x])), days = PL.lastDays(7), team = PL.teamOf(orc && orc.planConfig && orc.planConfig.team, ref0);
    const lateN = tasks.filter(t => PL.taskStatus(t, byId, corr).st === "late").length;
    const perTech = team.techs.map(tc => { const r = PL.planRespect(tasks, days, byId, corr, tc), ts = tasks.filter(x => PL.hasTech(x, tc) && days.includes(x.date)).map(x => ({ x, s: PL.taskStatus(x, byId, corr) })).filter(o => o.s.st === "done");
      return { tc, r, real: ts.reduce((a, o) => a + (o.s.real || 0), 0), prev: ts.reduce((a, o) => a + PL.taskStd(o.x), 0) }; });
    return { r: PL.planRespect(tasks, days, byId, corr), lateN, perTech }; }, [orc, sessions, corr, ref0]);
  const todoAll = plan.lateN ? [...T0.todo, { lvl: "o", kind: "plan", txt: plan.lateN + " tâche" + (plan.lateN > 1 ? "s" : "") + " planifiée" + (plan.lateN > 1 ? "s" : "") + " en retard", meta: "", act: { k: "planning" } }] : T0.todo;
  const act = a => { if (a.k === "planning") { onPlanning && onPlanning(); return; } if (a.k === "open") onOpenSession(a.id, a.si); else if (a.k === "stock") onStock(); else if (a.k === "corr") { const s = sessions.find(x => String(x.id) === String(a.id)); if (s) setFix({ s, focus: a }); } };
  const putDash = (s, field, v) => orcApi.put("dashboard", String(s.id), { ...(dash[String(s.id)] || {}), [field]: v, sessionId: s.id });
  const saveCost = next => orcApi.put("planConfig", "costs", D.costDoc(next));
  const monthName = P.m != null ? D.MOIS[+P.m] + " " + P.y : "";
  if (!sessions.length) return <div style={card()}><Empty>Aucune checklist enregistrée</Empty></div>;
  const lv = D.level;
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div className="e-tb" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <label style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: FZF.sm }}>Année<select aria-label="Année" value={P.y || ""} onChange={e => setYm({ y: e.target.value, m: null })} style={inp()}>{P.years.map(y => <option key={y} value={y}>{y}</option>)}</select></label>
      <div role="tablist" aria-label="Mois" style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{P.months.map(m => <button key={m} type="button" role="tab" aria-selected={m === P.m} onClick={() => setYm({ y: P.y, m })} style={{ border: "none", background: "transparent", cursor: "pointer", minHeight: 32, padding: "0 6px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: m === P.m ? 600 : 500, color: m === P.m ? T.ink900 : T.ink500, textDecoration: m === P.m ? "underline" : "none", textUnderlineOffset: 6, textDecorationThickness: 2 }}>{D.MOIS[+m]} <span style={{ fontWeight: 400, color: T.ink500 }}>{by[P.y][m].length}</span></button>)}</div>
      <span style={{ flex: 1 }} /><button type="button" onClick={() => ui.downloadCsv("enogia_kpi_" + D.MOIS[+P.m] + "_" + P.y + ".csv", D.exportRows(list, ref0))} style={{ ...btn(), border: "none", color: T.ink700 }}><NavIcon name="download" size={14} />Exporter le mois (CSV)</button></div>
    <div role="tablist" aria-label="Tableau de bord" style={{ display: "flex", gap: 16, borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      {SUBS.map(([id, l]) => <button key={id} type="button" role="tab" aria-selected={sub === id} onClick={() => setSub(id)} style={{ border: "none", background: "transparent", padding: "6px 0", minHeight: 32, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: sub === id ? 600 : 500, color: sub === id ? T.ink900 : T.ink500, borderBottom: "2px solid " + (sub === id ? T.ink900 : "transparent") }}>{l}{id === "syn" && todoAll.length ? " · " + todoAll.length : ""}</button>)}</div>

    {sub === "syn" && <>
      <KpiBand rule={"Mois choisi = montages démarrés ce mois. 1er passage : sous-étapes validées VE du premier coup et sans NC déclarée (bon ≥ 80 %, à surveiller ≥ 60 %). Livrées à temps : montages terminés au plus tard le jour de fin prévu, parmi ceux qui ont une date de fin. NVA : temps de reprise / (montage chronométré + reprises), bon ≤ 5 %, à surveiller ≤ 10 %. Respect du planning : tâches prévues ces 7 derniers jours ouvrés réalisées au plus tard le jour prévu (bon ≥ 90 %, à surveiller ≥ 70 %)."}>
        <Kpi bare label="En cours" value={k.inProg} sub={k.done + " terminée" + (k.done > 1 ? "s" : "") + " · " + k.total + " en " + monthName} />
        <Kpi bare label="Qualité 1er passage" value={pc(k.fpRate)} sub={k.fpPass + "/" + k.fpTotal + " sous-étapes"} lvl={lv(k.fpRate, 80, 60)} />
        <Kpi bare label="Livrées à temps" value={pc(k.kpiRetard)} sub={k.onTime + "/" + k.nEnd + " avec date de fin"} lvl={lv(k.kpiRetard, 80, 60)} />
        <Kpi bare label="Andon ouverts" value={terrain.andonList.filter(a => !a.resolvedAt).length} sub={terrain.andonList.some(a => !a.resolvedAt) ? terrain.andonList.filter(a => !a.resolvedAt && a.color === "red").length + " rouge(s)" : "tout tourne"} lvl={terrain.andonList.some(a => !a.resolvedAt) ? "bad" : "ok"} />
        <Kpi bare label="À commander" value={T0.alerts.length} sub={T0.rupt.length ? T0.rupt.length + " en rupture" : "aucune rupture"} lvl={T0.alerts.length ? "warn" : "ok"} />
        <Kpi bare label="Arrêts de production" value={arr.L.length ? fmtH(arr.tot) : "0"} sub={(arr.open.length ? arr.open.length + " en cours · " : "") + arr.L.length + " arrêt" + (arr.L.length > 1 ? "s" : "") + " ce mois"} lvl={arr.L.length ? "bad" : "ok"} />
        <Kpi bare label="NVA reprises" value={nva.pct == null ? "—" : String(nva.pct).replace(".", ",") + " %"} sub={nva.n + " reprise" + (nva.n > 1 ? "s" : "") + " · " + hm(nva.nva)} lvl={D.levelLow(nva.pct, 5, 10)} />
        <Kpi bare label="Respect du planning" value={pc(plan.r.pct)} sub={plan.r.ok + "/" + plan.r.plan + " tâches · 7 jours"} lvl={D.level(plan.r.pct, 90, 70)} /></KpiBand>
      <Block title="À traiter maintenant" sub={todoAll.length ? todoAll.length + " point(s)" : ""} rule="Toutes périodes : andons ouverts (rouges d'abord), NC ouvertes, reprises en cours, chronos restés en marche (plus de 10 h ou lancés un jour passé), composants manquants, ruptures et articles sous le seuil, sous-étapes laissées dans les étapes précédentes, sous-étapes à plus de 130 % du temps standard, dates de fin dépassées, tâches planifiées en retard">
        {todoAll.length ? <div style={{ display: "flex", flexDirection: "column" }}>{todoAll.slice(0, 12).map((x, i) => <div key={i} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44, borderTop: i ? "1px solid " + T.line : "none", fontSize: FZF.sm, boxShadow: x.lvl === "r" ? "inset 3px 0 0 " + T.red600 : "none", paddingLeft: x.lvl === "r" ? 12 : 0 }}>
          <span aria-label={x.lvl === "r" ? "urgent" : "à suivre"} style={{ width: 8, height: 8, borderRadius: x.lvl === "r" ? 2 : 8, background: x.lvl === "r" ? T.red600 : T.amber500, flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>{x.txt}{x.meta && <div style={muted}>{x.meta}</div>}</div>
          <button type="button" onClick={() => act(x.act)} style={{ ...btn(), border: "none", color: T.ink700, textDecoration: "underline", textUnderlineOffset: 4, textDecorationColor: T.ink300 }}>{x.act.k === "corr" ? "Corriger" : x.act.k === "stock" ? "Voir le stock" : x.act.k === "planning" ? "Voir le planning" : "Ouvrir"}</button></div>)}
          {todoAll.length > 12 && <p style={{ ...muted, margin: "6px 0 0" }}>+ {todoAll.length - 12} autre(s)</p>}</div> : <Empty>Rien d'urgent : aucune alerte, aucune NC ouverte, aucun retard</Empty>}</Block>
      <Block title="Machines en cours" sub="touchez une ligne pour ouvrir la checklist" rule="Étape = la plus avancée où l'équipe a travaillé (validation OP ou chrono lancé) ; étapes 1 à 5 = montage méca, à partir de 6 = montage élec ; checklist terminée = banc d'essai puis conditionnement selon le flux">
        {T0.live.length ? <div style={{ display: "flex", flexDirection: "column" }}>{T0.live.map(m => <button key={m.id} type="button" onClick={() => onOpenSession(m.id)} style={{ all: "unset", position: "relative", cursor: "pointer", display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.6fr) minmax(36px,1fr) 44px", gap: 10, alignItems: "center", minHeight: 44, borderTop: "1px solid " + T.line, fontSize: FZF.sm }} className="e-hov">
          <span><b style={{ fontFamily: T.fontMono }}>{m.sn}</b><span style={{ ...muted, display: "block" }}>{m.model}</span></span>
          <span>{m.stepName}{m.behind ? " · " + m.behind + " non validée(s) avant" : ""}<span style={{ ...muted, display: "block" }}>{D.ZONE_LBL[m.zone]}{m.op ? " · " + m.op : ""} · {ANDON_LBL[m.andon]}{m.late ? " · en retard" : ""}</span></span>
          <span style={{ height: 6, background: T.surface, borderRadius: 3 }}><span style={{ display: "block", height: "100%", width: m.pct + "%", background: T.ink700, borderRadius: 3 }} /></span><span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{m.pct} %</span></button>)}</div>
          : <Empty>Aucune machine en cours</Empty>}</Block></>}

    {sub === "mach" && <><Gantt list={list} ctx={ctx} />
      {Object.entries(list.reduce((a, s) => { const n = modelNameOf(ref0, s); (a[n] = a[n] || []).push(s); return a; }, {})).map(([name, ms]) => <Block key={name} title={name} sub={ms.length + " machine(s)"} rule="Durées en jours calendaires ; écart = début réel − début prévu ; 1er passage = sous-étapes validées VE du premier coup ; NC = non-conformités de la checklist et NC déclarées">
        <Grid min={280}>{ms.map(s => <MachineCard key={s.id} s={s} dash={dash} canFix={canFix} onPut={putDash} onFix={() => setFix({ s })} corrected={D.isCorrected(corr, s.id)} />)}</Grid></Block>)}</>}

    {sub === "qual" && <Quality list={list} k={k} nva={nva} ref0={ref0} rwLabel={rwLabel} />}
    {sub === "temps" && <Times list={list} ctx={ctx} arr={arr} />}
    {sub === "flux" && <Flux list={list} ctx={ctx} k={k} live={T0.live} plan={plan} />}
    {sub === "stock" && <StockPane k={k} T0={T0} ctx={ctx} terrain={terrain} canFix={canFix} onStock={onStock} />}
    {sub === "couts" && <Costs list={list} ctx={ctx} canFix={canFix} saveCost={saveCost} crewOpen={crewOpen} setCrewOpen={setCrewOpen} orcApi={orcApi} ui={ui} rwLabel={rwLabel} />}
    {sub === "four" && <Block title="Fournisseurs" rule="Score sur 100 : acceptés au 1er passage 35 %, défauts par inspection 25 %, défauts repris 25 %, réception conforme 15 %">
      <Empty>Le classement des fournisseurs se calcule à partir des dossiers de la qualité fournisseur (contrôles TÜV), portée dans un lot suivant. Les dossiers existants sont déjà importés dans le Cockpit</Empty></Block>}

    {fix && <TimeCorr session={fix.s} steps={stepsOf(ref0, modelIdOf(ref0, fix.s))} corr={corr} orcApi={orcApi} ui={ui} me={meMail} rwLabel={rwLabel} modelName={modelNameOf(ref0, fix.s)} focus={fix.focus} onClose={() => setFix(null)} />}
  </div>;
}

function Gantt({ list, ctx }) { const G = useMemo(() => D.ganttModel(list, ctx), [list, ctx]);
  if (!G) return <Block title="Planning Gantt"><Empty>Aucune date sur la période</Empty></Block>;
  const bar = (b, style, label) => <span title={label} style={{ position: "absolute", left: b.l + "%", width: b.w + "%", ...style }} />;
  const KIND = { done: [T.emerald600, "terminé"], late: [T.red600, "en retard"], run: [T.info600, "en cours"] };
  return <Block title="Planning Gantt" sub="en jours ouvrés, hors week-ends et jours fériés" rule="Barre pointillée = dates prévues ; barre pleine = du démarrage à la fin (ou à aujourd'hui) ; hachures rouges = arrêt (andon rouge) ; hachures orange = machine bloquée par un composant manquant ; trait rouge = aujourd'hui">
    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", ...muted, marginBottom: 8 }}>{[["Planifié", { border: "1px dashed " + T.info600 }], ["En cours", { background: T.info600 }], ["Terminé", { background: T.emerald600 }], ["En retard", { background: T.red600 }]].map(([l, st]) => <span key={l} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><span style={{ width: 22, height: 8, borderRadius: 2, ...st }} />{l}</span>)}</div>
    <div style={{ overflowX: "auto", minWidth: 0 }}><div style={{ minWidth: 640 }}>
      <div style={{ display: "flex" }}><span style={{ width: 150, flexShrink: 0 }} /><div style={{ position: "relative", flex: 1, height: 18 }}>{G.ticks.map((t, i) => <span key={i} style={{ position: "absolute", left: t.pct + "%", transform: "translateX(-50%)", fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{t.label}</span>)}
        {G.fer.map((f, i) => <span key={"f" + i} title={f.name + " (" + f.date + ") — jour férié, non compté"} style={{ position: "absolute", left: f.pct + "%", top: 12, width: 6, height: 6, borderRadius: 6, background: T.violet600, transform: "translateX(-50%)" }} />)}</div></div>
      {G.rows.map((r, i) => <div key={r.s.id} style={{ display: "flex", alignItems: "center", minHeight: 38, borderTop: "1px solid " + T.line }}>
        <div style={{ width: 150, flexShrink: 0, paddingRight: 10, minWidth: 0 }}><b style={{ display: "block", fontFamily: T.fontMono, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.pj}</b><span style={{ ...muted, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.model}{r.s.op && r.s.op !== "–" ? " · " + r.s.op : ""}</span></div>
        <div style={{ position: "relative", flex: 1, height: 30 }}>
          {G.ticks.map((t, j) => <span key={j} style={{ position: "absolute", left: t.pct + "%", top: 0, bottom: 0, width: 1, background: T.line }} />)}
          {r.plan && bar(r.plan, { top: 4, height: 22, border: "1px dashed " + T.info600, borderRadius: 4, boxSizing: "border-box" }, "Prévu : " + fmtWd(r.plan.days))}
          {r.real && <span title={KIND[r.real.kind][1] + " · " + fmtWd(r.real.days)} style={{ position: "absolute", left: r.real.l + "%", width: r.real.w + "%", top: 8, height: 14, background: KIND[r.real.kind][0], borderRadius: 3, color: T.onFill, fontSize: 12, fontWeight: 600, lineHeight: "14px", paddingLeft: 4, overflow: "hidden", whiteSpace: "nowrap", boxSizing: "border-box" }}>{fmtWd(r.real.days)}</span>}
          {(r.stops || []).map((b, j) => <span key={"s" + j}>{bar(b, { top: 4, height: 22, border: "2px solid " + T.red600, borderRadius: 4, boxSizing: "border-box", background: "repeating-linear-gradient(45deg," + T.red500 + " 0 3px,transparent 3px 7px)" }, "Arrêt : " + b.reason)}</span>)}
          {(r.manq || []).map((b, j) => <span key={"m" + j}>{bar(b, { top: 4, height: 22, border: "2px solid " + T.amber500, borderRadius: 4, boxSizing: "border-box", background: "repeating-linear-gradient(135deg," + T.amber500 + " 0 3px,transparent 3px 7px)" }, b.comp + " manquant : machine bloquée " + fmtWd(b.block) + " ouvrés")}</span>)}
          <span aria-label="aujourd'hui" style={{ position: "absolute", left: G.today + "%", top: -2, bottom: -2, width: 2, background: T.red600 }} /></div></div>)}
    </div></div></Block>;
}

function MachineCard({ s, dash, canFix, onPut, onFix, corrected }) { const c = D.machineCard(s, dash);
  const ST = { done: ["Terminé", T.emerald600], late: ["En retard", T.red600], run: ["En cours", T.info600], wait: ["Non démarré", T.ink500] }[c.status];
  const date = (label, field, val, edit) => <label style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 12, color: T.ink500 }}>{label}<input type="date" value={val || ""} readOnly={!edit} onChange={edit ? e => onPut(s, field, e.target.value) : undefined} style={{ ...inp(), minHeight: 32, background: edit ? T.card : T.surface }} /></label>;
  const bar = (l, v) => { const col = v >= 80 ? T.emerald600 : v >= 50 ? T.amber500 : T.red600; return <div style={{ fontSize: 12 }}><div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: T.ink500 }}>{l}</span><b style={{ fontWeight: 600 }}>{v} %</b></div><div style={{ height: 6, background: T.surface, borderRadius: 3 }}><div style={{ height: "100%", width: v + "%", background: col, borderRadius: 3 }} /></div></div>; };
  return <div style={{ border: "1px solid " + T.line, borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
    <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><div style={{ flex: 1, minWidth: 0 }}><b style={{ fontFamily: T.fontMono }}>{s.serie || "—"}</b><div style={muted}>{s.projet || "—"} · OP {s.op || "—"}</div></div>
      <span style={{ fontSize: 12, fontWeight: 600, color: ST[1] }}>{ST[0]}</span>{c.nc > 0 && <span style={{ fontSize: 12, borderRadius: 999, padding: "1px 8px", background: T.red100, color: T.red600 }}>{c.nc} NC</span>}</div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>{date("Début prévu", "plannedStart", c.plan.start, canFix)}{date("Fin prévue", "plannedEnd", c.plan.end, canFix)}{date("Début réel", "", c.realStart, false)}{date("Fin réelle", "", c.realEnd, false)}</div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2px 10px", fontSize: FZF.sm, fontVariantNumeric: "tabular-nums" }}>
      <span style={muted}>Durée réelle</span><span>{c.realDays != null ? c.realDays + " j" + (s.completed ? "" : " (en cours)") : "—"}</span>
      <span style={muted}>Durée prévue</span><span>{c.plannedDays != null ? c.plannedDays + " j" : "—"}</span>
      <span style={muted}>Écart de démarrage</span><span style={{ color: c.delay == null ? T.ink900 : c.delay > 0 ? T.red600 : T.emerald600 }}>{c.delay == null ? "—" : c.delay > 0 ? "+" + c.delay + " j retard" : c.delay < 0 ? -c.delay + " j avance" : "dans les temps"}</span>
      <span style={muted}>1er passage</span><span>{pc(c.fpRate)}</span></div>
    {bar("OP", c.opPct)}{bar("VE", c.vePct)}
    <textarea aria-label={"Commentaire " + (s.serie || "")} placeholder="Commentaire / notes" defaultValue={c.plan.comment} readOnly={!canFix} onBlur={canFix ? e => { if (e.target.value !== c.plan.comment) onPut(s, "comment", e.target.value); } : undefined} style={{ ...inp(), minHeight: 50, padding: 8, resize: "vertical", fontSize: 12 }} />
    {canFix && <button type="button" onClick={onFix} style={btn()}><NavIcon name="clock" size={14} />Corriger les temps{corrected ? " (corrigé)" : ""}</button>}</div>;
}

function Quality({ list, k, nva, ref0, rwLabel }) { const req = useMemo(() => D.requestRows(list, ref0), [list, ref0]), NC = ncTypesOf(ref0), SC = stockCausesOf(ref0);
  const types = Object.entries(nva.byType).sort((a, b) => b[1].s - a[1].s), steps = Object.entries(nva.byStep).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return <>
    <Grid><Kpi label="1er passage" value={pc(k.fpRate)} sub={k.fpPass + "/" + k.fpTotal + " sous-étapes VE"} lvl={D.level(k.fpRate, 80, 60)} />
      <Kpi label="Non-conformités" value={k.ncTotal} sub="déclarées et relevées ce mois" lvl={k.ncTotal ? "bad" : "ok"} />
      <Kpi label="Nomenclatures" value={pc(k.kpiNomencl)} sub={k.ncGamme + " gamme · " + k.ncAssemb + " assemblage · " + k.nomenReq + " non-respect"} lvl={D.level(k.kpiNomencl, 90, 70)} />
      <Kpi label="Avancement OP moyen" value={k.avgQ + " %"} sub="des machines du mois" lvl={D.level(k.avgQ, 80, 50)} /></Grid>
    <Rule>Nomenclatures : sous-étapes validées VE sans non-conformité ni requête « non-respect de la nomenclature » (bon ≥ 90 %, à surveiller ≥ 70 %). Avancement OP : part des sous-étapes validées OP, moyenne des machines (bon ≥ 80 %, à surveiller ≥ 50 %)</Rule>
    <Block title="Reprises — temps non à valeur ajoutée" sub={nva.pct == null ? "" : String(nva.pct).replace(".", ",") + " % · " + hm(nva.nva) + " · " + nva.n + " reprise(s)"} rule="Part de NVA = temps de reprise / (temps de montage chronométré, corrigé + reprises). Une reprise ramenée à 0 par le correcteur n'est pas comptée">
      {nva.n ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 16 }}><div><b style={{ fontSize: FZF.sm, fontWeight: 600 }}>Par type</b><Rank rows={types.map(([t, v]) => [rwLabel(t), v.s, v.n + "×"])} fmt={hm} col={T.amber600} /></div>
        <div><b style={{ fontSize: FZF.sm, fontWeight: 600 }}>Étapes qui en génèrent le plus</b><Rank rows={steps} fmt={hm} col={T.amber600} /></div></div> : <Empty>Aucune reprise déclarée ce mois-ci</Empty>}</Block>
    <Block title="Non-conformités par type" rule="NC déclarées depuis la checklist (requêtes terrain « non-conformité »), par type">
      {Object.keys(k.ncByType).length ? <Rank rows={Object.entries(k.ncByType).sort((a, b) => b[1] - a[1]).map(([t, n]) => [NC[t] || t, n])} fmt={v => v} col={T.red600} /> : <Empty>Aucune NC déclarée ce mois-ci</Empty>}</Block>
    <Block title="Requêtes terrain — qualité et stock" sub={req.length + " ce mois · " + req.filter(r => r.status !== "closed").length + " ouverte(s)"} rule="NC qualité, manques en stock et non-respects de la nomenclature déclarés depuis la checklist">
      {req.length ? <Table head={["Date", "Machine", "Étape / sous-étape", "Type", "Détail", "Par", "Statut"]} min={760}>{req.map(r => <tr key={r.sid + "_" + r.id}>
        <td style={td}>{r.date ? new Date(r.date).toLocaleDateString("fr-FR") : "—"}</td><td style={td}>{r.machine}</td><td style={td}>{r.stepName}<div style={muted}>{r.sub}</div></td>
        <td style={td}>{r.kind === "nc" ? "NC — " + (NC[r.type] || r.type) : (SC[r.cause] || r.cause)}</td><td style={td}>{r.kind === "stock" && <b>{r.ref}{r.qty ? " ×" + r.qty : ""} </b>}{r.desc}{(r.photos || []).length ? <span style={muted}> · {r.photos.length} photo(s)</span> : null}</td>
        <td style={td}>{r.by || r.user || "—"}</td><td style={td}>{r.status === "closed" ? "Clôturée" : <b style={{ color: T.amber600, fontWeight: 600 }}>Ouverte</b>}</td></tr>)}</Table> : <Empty>Aucune requête déclarée ce mois-ci</Empty>}</Block></>;
}

function Times({ list, ctx, arr }) { const lead = useMemo(() => D.leadByModel(list, ctx.ref), [list, ctx.ref]), tt = useMemo(() => D.timeTables(list, ctx.ref, ctx.corr), [list, ctx]), ops = useMemo(() => D.opComparison(list), [list]);
  return <>
    <Block title="Arrêts de production" sub={fmtH(arr.tot) + " · " + arr.L.length + " arrêt(s) · part du temps " + (arr.share == null ? "—" : String(arr.share).replace(".", ",") + " %")} rule={"Andons rouges des machines du mois, durée comptée sur les heures d'atelier (" + ATELIER_H.debut.toString().replace(".5", "h30") + "–" + ATELIER_H.fin.toString().replace(".5", "h30") + "), hors week-ends et jours fériés ; part du temps = arrêts / (montage + arrêts)"}>
      {arr.L.length ? <><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 16, marginBottom: 10 }}><div><b style={{ fontSize: FZF.sm, fontWeight: 600 }}>Par machine</b><Rank rows={arr.byMachine} fmt={fmtH} col={T.red600} /></div><div><b style={{ fontSize: FZF.sm, fontWeight: 600 }}>Par motif</b><Rank rows={arr.byReason} fmt={fmtH} col={T.red600} /></div></div>
        <Table head={["PJ", "Étape", "Motif", "Début", "Fin", "Durée"]} right={[5]}>{arr.L.map(x => <tr key={x.a.id}><td style={td}><b style={{ fontFamily: T.fontMono }}>{x.pj}</b><div style={muted}>{x.model}</div></td><td style={td}>{x.step}</td><td style={td}>{x.reason}</td><td style={td}>{dt(x.a.createdAt)}</td>
          <td style={td}>{x.open ? <b style={{ color: T.red600, fontWeight: 600 }}>en cours</b> : dt(x.a.resolvedAt)}</td><td style={{ ...tdR, fontWeight: 600 }}>{fmtH(x.h)}</td></tr>)}</Table></> : <Empty>Aucun arrêt de production ce mois-ci</Empty>}</Block>
    <Block title="Durée moyenne de montage par gamme" rule="Du démarrage de la checklist à sa fin, en jours calendaires, montages terminés du mois">
      {lead.length ? <Rank rows={lead.map(a => [a.name, a.avg, "min " + String(a.min).replace(".", ",") + " · max " + String(a.max).replace(".", ",") + " · " + a.count + " machine(s)"])} fmt={v => String(v).replace(".", ",") + " j"} /> : <Empty>Aucun montage terminé ce mois-ci</Empty>}</Block>
    <Block title="Temps de montage par gamme et par étape" rule="Somme des chronos des sous-étapes (corrigés) de chaque étape, moyenne par relevé">
      {Object.keys(tt.byModel).length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 16 }}>{Object.entries(tt.byModel).map(([mn, steps]) => { const e = Object.entries(steps).sort((a, b) => b[1].seconds - a[1].seconds);
        return <div key={mn}><div style={{ display: "flex", justifyContent: "space-between", fontSize: FZF.sm }}><b style={{ fontWeight: 600 }}>{mn}</b><span style={muted}>{hm(e.reduce((a, [, v]) => a + v.seconds, 0))} cumulé</span></div><Rank rows={e.map(([st, v]) => [st, Math.round(v.seconds / v.count), v.count + " relevé(s)"])} fmt={hm} /></div>; })}</div> : <Empty>Aucun chrono d'étape enregistré ce mois-ci</Empty>}</Block>
    {Object.keys(tt.byOp).length > 0 && <Block title="Temps moyen par technicien et par étape" rule="Moyenne par relevé ; total = somme des chronos du technicien sur le mois">
      <Table head={["Technicien", ...tt.steps, "Total"]} right={tt.steps.map((_, i) => i + 1).concat(tt.steps.length + 1)} min={300 + tt.steps.length * 90}>{Object.entries(tt.byOp).map(([op, st]) => <tr key={op}><td style={{ ...td, fontWeight: 600 }}>{op}</td>{tt.steps.map(x => <td key={x} style={tdR}>{st[x] ? hm(Math.round(st[x].seconds / st[x].count)) : "—"}</td>)}<td style={{ ...tdR, fontWeight: 600 }}>{hm(Object.values(st).reduce((a, v) => a + v.seconds, 0))}</td></tr>)}</Table></Block>}
    {ops.length >= 2 && <Block title="Comparaison des techniciens" rule="Qualité OP / VE = part des sous-étapes validées ; 1er passage = validées VE du premier coup ; NC = non-conformités relevées dans la checklist">
      <Table head={["Technicien", "Machines", "Qualité OP", "Qualité VE", "1er passage", "NC"]} right={[1, 2, 3, 4, 5]}>{ops.map(o => <tr key={o.name}><td style={{ ...td, fontWeight: 600 }}>{o.name}</td><td style={tdR}>{o.sessions}</td><td style={tdR}>{o.opPct} %</td><td style={tdR}>{o.vePct} %</td><td style={tdR}>{pc(o.fpPct)}</td><td style={{ ...tdR, color: o.nc ? T.red600 : T.ink900 }}>{o.nc}</td></tr>)}</Table></Block>}</>;
}

function Flux({ list, ctx, k, live, plan }) { const s = useMemo(() => D.i40Stats(list, ctx), [list, ctx]), late = live.filter(m => m.late);
  return <>
    <Grid><Kpi label="Planification" value={pc(k.kpiPlanif)} sub="démarrées et livrées dans les temps" lvl={D.level(k.kpiPlanif, 80, 60)} />
      <Kpi label="Livrées à temps" value={pc(k.kpiRetard)} sub={k.onTime + "/" + k.nEnd + " machines"} lvl={D.level(k.kpiRetard, 80, 60)} />
      <Kpi label="Appels andon" value={s.n} sub={s.red + " rouges · " + s.orange + " orange"} />
      <Kpi label="Réaction moyenne" value={s.react == null ? "—" : s.react + " min"} sub="appel → prise en charge" />
      <Kpi label="Résolution moyenne" value={s.solve == null ? "—" : s.solve + " min"} sub="appel → résolu" />
      <Kpi label="Lead time moyen" value={s.lead == null ? "—" : s.lead + " h"} sub="démarrage → checklist terminée" />
      <Kpi label="En retard maintenant" value={late.length} sub="sous-étape > 130 % du standard" lvl={late.length ? "warn" : "ok"} />
      <Kpi label="Respect du planning" value={pc(plan.r.pct)} sub={plan.r.ok + "/" + plan.r.plan + " tâches à l'heure · 7 jours"} lvl={D.level(plan.r.pct, 90, 70)} /></Grid>
    <Rule>Planification = (montages démarrés au plus tard le jour prévu + terminés au plus tard le jour de fin prévu) / (2 × montages ayant les deux dates), bon ≥ 80 %. Andon : appels des machines du mois</Rule>
    {plan.perTech.length > 0 && <Block title="Respect du planning par technicien" sub="7 derniers jours ouvrés" rule="Tâches à l'heure = réalisées au plus tard le jour prévu ; temps réel / prévu sur les tâches réalisées (chronos corrigés / temps standard), rouge au-delà de 110 %">
      <Table head={["Technicien", "Respect", "Tâches à l'heure", "Temps réel / prévu"]} right={[1, 2, 3]} min={480}>{plan.perTech.map(o => <tr key={o.tc}><td style={{ ...td, fontWeight: 600 }}>{o.tc}</td>
        <td style={{ ...tdR, fontWeight: 600, color: LVL_COL()[D.level(o.r.pct, 90, 70)] }}>{pc(o.r.pct)}</td><td style={tdR}>{o.r.ok}/{o.r.plan}</td>
        <td style={tdR}>{o.prev ? <>{hm(o.real)} / {hm(o.prev)} <span style={{ color: o.real > o.prev * 1.1 ? T.red600 : T.emerald600 }}>({Math.round(o.real / o.prev * 100)} %)</span></> : "—"}</td></tr>)}</Table></Block>}
    <Block title="Pareto des causes d'arrêt et d'appel" rule="Nombre d'appels andon par motif, machines du mois">{s.pareto.length ? <Rank rows={s.pareto} fmt={v => v} col={T.amber600} /> : <Empty>Aucun appel andon ce mois-ci</Empty>}</Block>
    {late.length > 0 && <Block title="Machines en retard">{late.map(m => <div key={m.id} style={{ fontSize: FZF.sm, minHeight: 28 }}><b style={{ fontFamily: T.fontMono }}>{m.sn}</b> — {m.lateTxt}</div>)}</Block>}
    <Block title="Temps standard par sous-étape" rule="Médiane des chronos terminés (corrigés) d'une même sous-étape d'une gamme, dès deux relevés ; les 12 plus longs">
      {s.stdRows.length ? <Table head={["Gamme", "Étape", "Sous-étape", "Standard"]} right={[3]}>{s.stdRows.map((r, i) => <tr key={i}><td style={td}>{r.m}</td><td style={td}>{r.s}</td><td style={td}>{r.i}</td><td style={{ ...tdR, fontWeight: 600 }}>{hm(r.v)}</td></tr>)}</Table>
        : <Empty>Les temps standard apparaîtront dès que chaque sous-étape aura été chronométrée au moins deux fois</Empty>}</Block></>;
}

function StockPane({ k, T0, ctx, terrain, canFix, onStock }) { const m = useMemo(() => D.manqStats(ctx), [ctx]);
  const loc = iso => iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "";
  const alerts = T0.alerts.slice().sort((a, b) => (stockStatus(a) === "rupture" ? 0 : 1) - (stockStatus(b) === "rupture" ? 0 : 1));
  return <>
    <Grid><Kpi label="Fiabilité stock" value={pc(k.kpiStock)} sub={k.stockOk + "/" + k.nStock + " machines sans manque"} lvl={D.level(k.kpiStock, 80, 60)} />
      <Kpi label="À commander" value={T0.alerts.length} sub={T0.rupt.length + " en rupture"} lvl={T0.alerts.length ? "warn" : "ok"} />
      <Kpi label="Composants en attente" value={m.open.length} sub="non reçus" lvl={m.open.length ? "warn" : "ok"} />
      <Kpi label="Jours bloquants" value={fmtWd(m.blockTot)} sub="machine arrêtée faute de pièce" lvl={m.blockTot > 0 ? "bad" : "ok"} />
      <Kpi label="Impact livraison" value={fmtWd(m.impact)} sub="du dépassement des dates de fin" lvl={m.impact > 0 ? "bad" : "ok"} /></Grid>
    <Rule>Fiabilité stock : machines du mois sans manque en stock déclaré ni composant manquant (bon ≥ 80 %). Jours bloquants : jours ouvrés entre le moment où la machine a eu besoin du composant (1re sous-étape commencée de l'étape concernée) et sa réception. Impact livraison : part du dépassement de la date de fin due aux jours bloquants</Rule>
    <Block title="Articles à recommander" right={<button type="button" onClick={onStock} style={btn()}>Ouvrir le stock</button>} rule="Rupture = quantité nulle ou article marqué manquant ; à commander = sous le seuil (ou commande forcée), hors articles déjà commandés">
      {alerts.length ? alerts.map(a => <div key={a.id} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 40, borderTop: "1px solid " + T.line, fontSize: FZF.sm }}>
        <span style={{ width: 8, height: 8, borderRadius: stockStatus(a) === "rupture" ? 2 : 8, background: stockStatus(a) === "rupture" ? T.red600 : T.amber500 }} /><div style={{ flex: 1, minWidth: 0 }}><b style={{ fontWeight: 600 }}>{a.designation}</b><div style={muted}>{[a.ref, a.emplacement].filter(Boolean).join(" · ")} · stock {a.qty ?? "?"} / seuil {a.seuil || 0} · {stockStatus(a) === "rupture" ? "rupture" : "à commander"}</div></div></div>)
        : <Empty>Tous les articles sont au-dessus de leur seuil</Empty>}</Block>
    {m.byComp.length > 0 && <Block title="Jours bloquants par composant"><Rank rows={m.byComp} fmt={fmtWd} col={T.red600} /></Block>}
    <Block title="Suivi des manquants" rule={canFix ? "Vous pouvez corriger les dates de déclaration et de réception" : undefined}>
      {m.rows.length ? <Table head={["PJ", "Composant", "Manquant depuis", "Besoin réel", "Reçu", "Attente", "Bloquant", ""]} right={[5, 6]} min={820}>{m.rows.map(({ m: x, c }) => <tr key={x.id}>
        <td style={td}><b style={{ fontFamily: T.fontMono }}>{x.pj || ""}</b></td><td style={td}>{x.comp}{x.note && <div style={muted}>{x.note}</div>}</td>
        <td style={td}>{canFix ? <input type="datetime-local" aria-label={"Manquant depuis : " + x.comp} defaultValue={loc(x.declaredAt)} onBlur={e => e.target.value && e.target.value !== loc(x.declaredAt) && terrain.editManq(x.id, "declaredAt", e.target.value)} style={inp()} /> : dt(x.declaredAt)}</td>
        <td style={td}>{c.need && c.need.at ? <>{dt(c.need.at)}<div style={muted}>{c.need.stepName}</div></> : <span style={muted}>{c.need ? "étape " + c.need.step + " pas encore atteinte" : "—"}</span>}</td>
        <td style={td}>{x.receivedAt ? (canFix ? <input type="datetime-local" aria-label={"Reçu : " + x.comp} defaultValue={loc(x.receivedAt)} onBlur={e => e.target.value && e.target.value !== loc(x.receivedAt) && terrain.editManq(x.id, "receivedAt", e.target.value)} style={inp()} /> : dt(x.receivedAt)) : <b style={{ color: T.amber600, fontWeight: 600 }}>en attente</b>}</td>
        <td style={tdR}>{fmtWd(c.wait)}</td><td style={{ ...tdR, fontWeight: 600, color: c.block > 0 ? T.red600 : T.ink500 }}>{fmtWd(c.block)}</td>
        <td style={td}>{c.open && <button type="button" onClick={() => terrain.receiveManq(x.id)} style={btn()}>Reçu</button>}</td></tr>)}</Table> : <Empty>Aucun composant manquant suivi</Empty>}</Block></>;
}

function Costs({ list, ctx, canFix, saveCost, crewOpen, setCrewOpen, orcApi, ui, rwLabel }) { const C = useMemo(() => D.costSummary(list, ctx), [list, ctx]), cfg = ctx.cost, eur = D.eur;
  const nStep = Object.values(cfg.stepCrew || {}).reduce((a, m) => a + Object.keys(m || {}).length, 0);
  const num = (label, val, onSave, w = 70) => <label style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: FZF.sm }}>{label}{canFix ? <input type="number" min="0" step="1" defaultValue={val} key={val} onBlur={e => +e.target.value !== +val && onSave(e.target.value)} style={{ ...inp(), width: w }} /> : <b>{val}</b>}</label>;
  const delRepl = async r => { if (!(await ui.confirm({ title: "Supprimer ce remplacement ?", message: r.designation + " · " + eur(r.total), confirmLabel: "Supprimer", danger: true }))) return; const { id, model, ...rest } = r; await orcApi.del("replacements", id);
    ui.notify("Remplacement supprimé", "ok", { label: "Annuler", onClick: () => orcApi.put("replacements", id, rest) }); };
  if (!C.M.length) return <Block title="Coûts"><Empty>Aucune machine sur la période</Empty></Block>;
  const T1 = C.T;
  return <>
    <div className="e-tb" style={{ ...card(), display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
      {num("Taux horaire chargé (€/h)", cfg.rate, v => saveCost({ ...cfg, rate: +v || 0 }))}{num("Personnes par machine (défaut)", cfg.crew || 2, v => saveCost({ ...cfg, crew: Math.max(1, Math.round(+v) || 2) }), 60)}
      <button type="button" onClick={() => setCrewOpen(true)} style={btn()}>Renforts par étape{nStep ? " (" + nStep + ")" : ""}</button></div>
    <Grid><Kpi label="Coût total" value={eur(T1.tot)} sub={C.M.length + " machine(s) · main-d'œuvre + remplacements"} />
      <Kpi label="Coût opérationnel" value={eur(T1.op)} sub="temps de production" />
      <Kpi label="Coût des reprises" value={eur(T1.rw)} sub={T1.nrw + " reprise(s)"} lvl={T1.rw ? "bad" : "ok"} />
      <Kpi label="Coût des arrêts" value={eur(T1.st)} sub="arrêts de production (andon)" lvl={T1.st ? "bad" : "ok"} />
      <Kpi label="Remplacements" value={eur(T1.rp)} sub={T1.nrp + " remplacement(s) · surcoût matière"} />
      <Kpi label="Coût NVA" value={eur(T1.nva)} sub={(T1.tot ? Math.round(T1.nva / T1.tot * 100) : 0) + " % du coût total"} lvl={T1.nva ? "bad" : "ok"} /></Grid>
    <Rule>Coût = heures × personnes mobilisées × taux. Production : temps chronométrés (corrigés) × équipe de chaque étape. Arrêts : toute l'équipe de la machine est immobilisée. NVA = reprises + arrêts. Remplacements : pièces et matière remplacées en plus de la gamme (quantité × prix unitaire), déclarés depuis la checklist</Rule>
    <Block title="Par gamme" rule="Coût op. moyen par machine terminée = coût opérationnel des machines terminées / leur nombre">
      <Table head={["Gamme", "Machines", "Heures prod.", "Heures-homme", "Coût op.", "Op. moyen / terminée", "Reprises", "Arrêts", "NVA", "% NVA", "Remplacements", "Total"]} right={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]} min={1100}>
        {C.G.map(g => <tr key={g.model}><td style={{ ...td, fontWeight: 600, whiteSpace: "nowrap" }}>{g.model}</td><td style={tdR}>{g.n}<span style={muted}> ({g.nd} term.)</span></td><td style={tdR}>{fmtH(g.vaH)}</td><td style={tdR}>{fmtH(g.hh)}</td><td style={tdR}>{eur(g.op)}</td><td style={{ ...tdR, fontWeight: 600 }}>{g.nd ? eur(g.opDone / g.nd) : "—"}</td>
          <td style={tdR}>{eur(g.rw)}</td><td style={tdR}>{eur(g.st)}</td><td style={{ ...tdR, fontWeight: 600, color: g.nva ? T.red600 : T.ink900 }}>{eur(g.nva)}</td><td style={tdR}>{g.tot ? Math.round(g.nva / g.tot * 100) + " %" : "—"}</td><td style={tdR}>{eur(g.rp)}</td><td style={{ ...tdR, fontWeight: 600 }}>{eur(g.tot)}</td></tr>)}</Table></Block>
    <Block title="Par machine" sub="triées par coût NVA" rule={canFix ? "Équipe : personnes mobilisées sur la machine (vide = défaut)" : undefined}>
      <Table head={["PJ", "Gamme", "Équipe", "Heures prod.", "Heures-homme", "Coût op.", "Reprises", "Coût reprises", "Arrêts", "Coût arrêts", "NVA", "Remplacements", "Total"]} right={[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]} min={1180}>
        {C.byMachine.map(x => <tr key={x.s.id}><td style={td}><b style={{ fontFamily: T.fontMono }}>{x.pj}</b>{x.done && <span style={{ ...muted, color: T.emerald600 }}> terminée</span>}</td><td style={{ ...td, whiteSpace: "nowrap" }}>{x.model}</td>
          <td style={tdR}>{canFix ? <input type="number" min="1" max="9" aria-label={"Équipe " + x.pj} defaultValue={x.crew} key={x.crew} onBlur={e => +e.target.value !== x.crew && saveCost(D.setMachineCrewPatch(cfg, x.s.id, e.target.value))} style={{ ...inp(), width: 56 }} /> : x.crew}</td>
          <td style={tdR}>{fmtH(x.vaH)}</td><td style={tdR}>{fmtH(x.hhVa)}</td><td style={tdR}>{eur(x.op)}</td><td style={tdR}>{x.nrw ? x.nrw + " · " + fmtH(x.rwH) : "—"}</td><td style={tdR}>{eur(x.rwC)}</td>
          <td style={tdR}>{x.stH ? fmtH(x.stH) + " × " + x.crew : "—"}</td><td style={tdR}>{eur(x.stC)}</td><td style={{ ...tdR, fontWeight: 600, color: x.nvaC ? T.red600 : T.ink900 }}>{eur(x.nvaC)}</td><td style={tdR}>{x.nrp ? eur(x.rpC) + " · " + x.nrp : "—"}</td><td style={{ ...tdR, fontWeight: 600 }}>{eur(x.tot)}</td></tr>)}</Table></Block>
    {C.RPL.length > 0 && <Block title="Remplacements de fournitures et matière" sub={C.RPL.length + " · " + eur(T1.rp)}>
      <Rank rows={C.byReason} fmt={eur} col={T.violet600} />
      <div style={{ marginTop: 10 }}><Table head={["Date", "PJ", "Gamme", "Étape", "Article", "Qté", "PU", "Total", "Motif", "Par", ""]} right={[5, 6, 7]} min={980}>{C.RPL.map(r => <tr key={r.id}><td style={td}>{r.at ? new Date(r.at).toLocaleDateString("fr-FR") : "—"}</td><td style={td}><b style={{ fontFamily: T.fontMono }}>{r.pj}</b></td><td style={td}>{r.model}</td><td style={td}>{r.stepName || ""}</td>
        <td style={td}>{r.ref && <div style={muted}>{r.ref}</div>}{r.designation}{r.comment && <div style={muted}>{r.comment}</div>}</td><td style={tdR}>{r.qty}</td><td style={tdR}>{(+r.unit || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</td>
        <td style={{ ...tdR, fontWeight: 600 }}>{(+r.total || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</td><td style={td}>{r.reason}</td><td style={td}>{String(r.by || "").split("@")[0]}</td>
        <td style={td}>{canFix && <button type="button" onClick={() => delRepl(r)} aria-label={"Supprimer le remplacement " + r.designation} style={btn()}><NavIcon name="close" size={14} /></button>}</td></tr>)}</Table></div></Block>}
    {C.rwType.length > 0 && <Block title="Coût des reprises par type"><Rank rows={C.rwType.map(([t, v]) => [rwLabel(t), v])} fmt={eur} col={T.amber600} /></Block>}
    {crewOpen && <StepCrew cfg={cfg} ref0={ctx.ref} canFix={canFix} saveCost={saveCost} onClose={() => setCrewOpen(false)} />}</>;
}

function StepCrew({ cfg, ref0, canFix, saveCost, onClose }) { const models = Object.entries((ref0 && ref0.MODELS) || {}).filter(([id]) => stepsOf(ref0, id).length);
  const [g, setG] = useState(models.some(([id]) => id === "eno180ltv3") ? "eno180ltv3" : (models[0] || [""])[0]), cur = (cfg.stepCrew || {})[g] || {}, def = cfg.crew || 2;
  return <div role="dialog" aria-modal="true" aria-label="Personnes mobilisées par étape" style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,.35)", display: "grid", placeItems: "center", padding: 16 }}>
    <div style={{ ...card(), borderRadius: 20, border: "none", boxShadow: T.shadowCard, width: "min(640px,100%)", maxHeight: "90dvh", overflow: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", gap: 8 }}><b style={{ flex: 1, fontSize: FZF.md }}>Personnes mobilisées par étape</b><button type="button" onClick={onClose} aria-label="Fermer" style={btn()}><NavIcon name="close" size={14} /></button></div>
      <p style={{ margin: 0, ...muted }}>Laisser vide = l'équipe de la machine ({def} par défaut). Indiquer 3 sur les étapes où un technicien vient en renfort</p>
      <select aria-label="Gamme" value={g} onChange={e => setG(e.target.value)} style={inp()}>{models.map(([id, m]) => <option key={id} value={id}>{m.name || id}</option>)}</select>
      {stepsOf(ref0, g).map(st => <div key={st.id || st.name} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 40, borderTop: "1px solid " + T.line, fontSize: FZF.sm }}><span style={{ flex: 1 }}>{st.name}</span>
        <input type="number" min="1" max="9" placeholder={String(def)} aria-label={"Personnes : " + st.name} defaultValue={cur[st.name] || ""} key={g + st.name + (cur[st.name] || "")} disabled={!canFix} onBlur={e => String(e.target.value) !== String(cur[st.name] || "") && saveCost(D.setStepCrewPatch(cfg, g, st.name, e.target.value))} style={{ ...inp(), width: 64 }} />
        <span style={{ ...muted, width: 80 }}>{cur[st.name] > def ? "+" + (cur[st.name] - def) + " renfort" : ""}</span></div>)}
      <div style={{ display: "flex", justifyContent: "flex-end" }}><button type="button" onClick={onClose} style={btn("pri")}>Fermer</button></div></div></div>;
}
