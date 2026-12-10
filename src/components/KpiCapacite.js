// v670 (demandé : « intégrer cet artefact dans le cockpit et le mettre dans la page KPI, le transformer en React » ; maquette B complète validée,
// « Go pour intégrer l'artefact ») : KPI › Capacité — grandes cartes, chacune avec « Régler » qui ouvre seulement ses réglages, puis tout le
// détail du calcul de l'artefact (capacité restante, machines par mois, ressources, coût d'un arrêt, temps par modèle, charge par modèle,
// détail mensuel). Calculs dans capacite.js ; valeurs fixées dans planning/capacite (propriétaire et admins : prix et CA).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { askConfirm } from "../confirm";
import { ComposedChart, BarChart, LineChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine, LabelList } from "recharts";
import { T, FZF as FZ, btn, inkOn } from "../theme";
import { Segmented, NavIcon, tableTh } from "./SharedUI";
import { Answer } from "./KpiStory";
import { PjPlate, getPjMeta } from "../pjMeta";
import { chartAnim } from "../scrollMode";
import { useCashin } from "../useCashin";
import { getCashinDoc, cashGroupsFor } from "../cashinLink";
import { useCapacite } from "../useAppData";
import { atelierCap } from "../loadWeeks";
import { MOIS, CAP_MODELS, CAP_LEVERS, machinesOfYear, autoModels, effective, capCalc, machinePrice, workWeeks, leverGain, stopCosts } from "../capacite";

const nf = (x, d = 0) => (Number(x) || 0).toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const fCA = k => (Math.abs(k) >= 1000 ? nf(k / 1000, 2) + " M€" : nf(k) + " k€");
const fE = e => (Math.abs(e) >= 1e6 ? nf(e / 1e6, 2) + " M€" : Math.abs(e) >= 1000 ? nf(e / 1000, 1) + " k€" : nf(e) + " €");
// couleurs : une rampe d'une seule teinte, du plus petit modèle au plus gros ; au planning = foncé, à signer = clair
const modColor = i => [T.dvSeq2, T.dvSeq3, T.dvSeq4, T.dvSeq5][i] || T.dvSeq5;
const C_SIG = () => T.dvSeq5, C_PIPE = () => T.dvSeq3;
const card = () => ({ background: T.card, boxShadow: T.shadowCard, borderRadius: 20, padding: "16px 18px", minWidth: 0, position: "relative" });
// v703 (audit d'écran, sauts de titre) : les blocs sont des h2 sous le h1 de la page KPI, les étapes des Hypothèses des h3
const h3 = () => ({ margin: 0, fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 500, color: T.ink900 });
const sub = () => ({ fontSize: FZ.xs, color: T.ink500, marginTop: 2 });
const axis = () => ({ fontSize: 12, fill: T.ink500 });
const tip = () => ({ contentStyle: { background: T.card, border: "1px solid " + T.line, borderRadius: 12, fontSize: 12, color: T.ink900 }, labelStyle: { color: T.ink500 } });

function How({ children }) { return <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 10, borderTop: "1px solid " + T.line, paddingTop: 8 }}>{children}</div>; }
function Gear({ onClick, what }) { return <button type="button" onClick={onClick} aria-label={"Régler : " + what} style={{ ...btn("sec", "sm"), position: "absolute", top: 12, right: 12, gap: 6 }}><NavIcon name="settings" size={14} />Régler</button>; }
function Sw({ c, line, solid, children }) { return <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><i aria-hidden="true" style={line ? { width: 14, borderTop: "2px " + (solid ? "solid " : "dashed ") + c } : { width: 12, height: 12, borderRadius: 3, background: c }} />{children}</span>; }
function Leg({ children }) { return <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: FZ.xs, color: T.ink700, marginTop: 8 }}>{children}</div>; }
function Kpi({ l, v, s, tone }) {
  return <div style={{ ...card(), padding: "14px 16px" }}><div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 500 }}>{l}</div>
    <div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, color: tone || T.ink900, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{v}</div><div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 2 }}>{s}</div></div>;
}
function Src({ s }) { const a = s === "auto"; return <span style={{ fontSize: 12, fontWeight: 500, borderRadius: 999, padding: "2px 8px", background: a ? T.emerald100 : T.amber100, color: a ? T.emerald600 : T.amber600 }}>{a ? "Auto" : "Fixé"}</span>; }
function Toggle({ value, onChange, label, opts = [["auto", "Auto"], ["fix", "Fixé"]] }) { return <Segmented label={label} options={opts} value={value} onChange={onChange} />; }
function Num({ value, onCommit, ro, unit, label }) {
  const [v, setV] = useState(String(value)); const [was, setWas] = useState(value);
  if (was !== value) { setWas(value); setV(String(value)); }
  const commit = () => { const n = parseFloat(String(v).replace(",", ".")); if (isFinite(n) && n !== value) onCommit(n); else setV(String(value)); };
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><input aria-label={label} value={v} readOnly={ro} onChange={e => setV(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
    style={{ width: 76, height: 30, border: "1px solid " + (ro ? "transparent" : T.fieldLine), borderRadius: 8, textAlign: "right", padding: "0 8px", fontFamily: T.font, fontSize: FZ.sm, fontVariantNumeric: "tabular-nums", background: ro ? T.surfaceAlt : T.card, color: ro ? T.ink500 : T.ink900 }} />
    <em style={{ fontStyle: "normal", fontSize: FZ.xs, color: T.ink500, minWidth: 52 }}>{unit}</em></span>;
}
const td = (num, extra) => ({ padding: "7px 8px", borderBottom: "1px solid " + T.line, fontSize: FZ.sm, fontVariantNumeric: "tabular-nums", textAlign: num ? "right" : "left", verticalAlign: "middle", ...extra });
function Step({ n, t, on, children }) {
  return <section data-step={n} aria-label={"Étape " + n + " : " + t} style={{ display: "grid", gridTemplateColumns: "28px minmax(0,1fr)", gap: 12, padding: "14px 0", borderTop: "1px solid " + T.line, marginTop: n === 1 ? 10 : 0 }}>
    <span aria-hidden="true" style={{ width: 28, height: 28, borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: T.fontDisplay, fontWeight: 600, fontSize: FZ.sm, background: on ? T.ink900 : T.surfaceAlt, color: on ? T.onFill : T.ink700 }}>{n}</span>
    <div style={{ minWidth: 0 }}><h3 style={{ margin: "3px 0 8px", fontFamily: T.fontDisplay, fontSize: FZ.md, fontWeight: 500, color: T.ink900 }}>{t}</h3>{children}</div></section>;
}
function Plate({ m, i }) { return <span style={{ display: "inline-flex", fontFamily: T.fontDisplay, fontWeight: 600, fontSize: FZ.xs, borderLeft: "3px solid " + modColor(i), background: T.surfaceAlt, borderRadius: 4, padding: "1px 6px", whiteSpace: "nowrap" }}>{m.n}</span>; }

// tableau des machines reprises du planning (Compté oui / non dans la fenêtre)
// v701 : compact = PJ, configuration et « Compté » seulement (panneau Hypothèses)
function PjTable({ machines, E, edit, onOff, onOpenPj, compact }) {
  const idx = Object.fromEntries(E.mod.map((m, k) => [m.id, k]));
  if (!machines.length) return <div style={{ padding: 18, textAlign: "center", fontSize: FZ.sm, color: T.ink500 }}>Aucune machine du planning ne produit cette année-là</div>;
  if (compact) return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["PJ", "Configuration", "Compté"].map(h => <th key={h} scope="col" style={tableTh()}>{h}</th>)}</tr></thead>
    <tbody>{machines.map(x => { const k = idx[x.cfg], m = k != null ? E.mod[k] : null, off = !!E.off[x.pj] || !m; return <tr key={x.pj} style={{ opacity: off ? 0.55 : 1 }}><td style={td()}><PjPlate pj={x.pj} /></td>
      <td style={td()}>{m ? <Plate m={m} i={k} /> : <span style={{ color: T.amber600, fontSize: FZ.xs }}>inconnue ({x.gamme || "gamme vide"})</span>}</td>
      <td style={td()}>{edit && m ? <Toggle label={"Compter " + x.pj} value={off ? "non" : "oui"} onChange={v => onOff(x.pj, v === "non")} opts={[["oui", "Oui"], ["non", "Non"]]} /> : null}</td></tr>; })}</tbody></table>;
  return <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["PJ", "Client", "Configuration", "Production", "Départ", "Prix", edit ? "Compté" : ""].map((h, i) => <th key={i} scope="col" style={tableTh({ num: i === 5 })}>{h}</th>)}</tr></thead>
    <tbody>{machines.map(x => { const k = idx[x.cfg], m = k != null ? E.mod[k] : null, off = !!E.off[x.pj] || !m; return <tr key={x.pj} style={{ opacity: off ? 0.55 : 1 }}>
      <td style={td()}>{onOpenPj ? <button type="button" onClick={() => onOpenPj(x.pj)} aria-label={"Ouvrir la fiche de " + x.pj} style={{ all: "unset", cursor: "pointer", position: "relative" }}><PjPlate pj={x.pj} /></button> : <PjPlate pj={x.pj} />}</td>
      <td style={td()}>{x.client || "—"}</td><td style={td()}>{m ? <Plate m={m} i={k} /> : <span style={{ color: T.amber600, fontSize: FZ.xs }}>configuration inconnue ({x.gamme || "gamme vide"})</span>}</td>
      <td style={td(false, { color: T.ink500 })}>{x.a.slice(8, 10) + "/" + x.a.slice(5, 7) + "/" + x.a.slice(2, 4)} → {x.b.slice(8, 10) + "/" + x.b.slice(5, 7) + "/" + x.b.slice(2, 4)}</td>
      <td style={td(false, { color: x.caMonth < 0 ? T.amber600 : T.ink700 })}>{x.dep.slice(8, 10) + "/" + x.dep.slice(5, 7) + "/" + x.dep.slice(2, 4)}{x.caMonth < 0 ? " · CA hors année" : ""}</td>
      <td style={td(true)}>{m ? fCA(x.price > 0 ? x.price : m.p) : "—"}{x.price > 0 ? null : <div style={{ fontSize: 12, color: T.ink500 }}>prix du modèle</div>}</td>
      <td style={td()}>{edit && m ? <Toggle label={"Compter " + x.pj} value={off ? "non" : "oui"} onChange={v => onOff(x.pj, v === "non")} opts={[["oui", "Oui"], ["non", "Non"]]} /> : null}</td>
    </tr>; })}</tbody></table></div>;
}

// barre de charge sur l'année avec les repères cible / 100 % / toléré
function YearBar({ C, R }) {
  const sc = 100 + R.tol + 28, a = (C.lS / C.cap) * 100, u = (C.lU / C.cap) * 100, P = v => Math.min(100, (v / sc) * 100);
  const marks = [[R.tgt, "cible " + R.tgt + " %", T.ink900, true, { top: -24, transform: "translateX(-50%)" }], [100, "100 %", T.ink900, false, { top: 36, transform: "translateX(calc(-100% - 4px))" }], [100 + R.tol, "+" + R.tol + " % toléré", T.red500, false, { top: 36, transform: "translateX(4px)" }]];
  return <div><div style={{ position: "relative", marginTop: 30 }}>
    <div style={{ display: "flex", height: 28, borderRadius: 8, overflow: "hidden", background: T.surfaceAlt }}>
      <i style={{ width: P(a) + "%", background: C_SIG(), color: inkOn(C_SIG()), fontSize: 12, fontStyle: "normal", display: "flex", alignItems: "center", justifyContent: "center" }}>{a >= 8 ? nf(a) + " %" : ""}</i>
      <i style={{ width: P(u) + "%", background: C_PIPE(), color: inkOn(C_PIPE()), fontSize: 12, fontStyle: "normal", display: "flex", alignItems: "center", justifyContent: "center" }}>{u >= 8 ? nf(u) + " %" : ""}</i></div>
    {marks.map(([v, l, c, dash, pos]) => <React.Fragment key={l}><div aria-hidden="true" style={{ position: "absolute", left: P(v) + "%", top: -6, height: 40, borderLeft: "2px " + (dash ? "dashed " : "solid ") + c }} />
      <div style={{ position: "absolute", left: P(v) + "%", fontSize: FZ.xs, color: c, whiteSpace: "nowrap", ...pos }}>{l}</div></React.Fragment>)}
  </div><div style={{ height: 30 }} />
    <Leg><Sw c={C_SIG()}>Au planning · {nf(C.lS)} h</Sw><Sw c={C_PIPE()}>À signer · {nf(C.lU)} h</Sw><span style={{ color: T.ink500 }}>Capacité {nf(C.cap)} h</span></Leg></div>;
}
function Ring({ C, R }) {
  const r = 46, L = 2 * Math.PI * r, v = Math.min(C.pct, 100) / 100, c = C.pct > 100 + R.tol ? T.red500 : C.pct > R.tgt ? T.amber500 : C_SIG();
  return <svg width="120" height="120" viewBox="0 0 120 120" role="img" aria-label={"Charge " + nf(C.pct) + " %"}><circle cx="60" cy="60" r={r} fill="none" stroke={T.surfaceAlt} strokeWidth="12" />
    <circle cx="60" cy="60" r={r} fill="none" stroke={c} strokeWidth="12" strokeDasharray={L * v + " " + L} transform="rotate(-90 60 60)" />
    <line x1="60" y1="8" x2="60" y2="20" stroke={T.ink900} strokeWidth="2" transform={"rotate(" + (R.tgt / 100) * 360 + " 60 60)"} /></svg>;
}

export function KpiCapacite({ rows, plan, closurePeriods, authorName, onOpenPj }) {
  const y0 = new Date().getFullYear() + 1, [year, setYear] = useState(y0);
  const [doc, save] = useCapacite(true, authorName);
  const cashVer = useCashin();
  const [hyp, setHyp] = useState(0), [det, setDet] = useState(false), [hid, setHid] = useState({}), hypRef = useRef(null);
  // « Régler » d'un bloc des détails : ouvre le panneau à la bonne étape et l'amène à l'écran
  const openHyp = n => setHyp(n);
  useEffect(() => { const el = hypRef.current, st = el && el.querySelector('[data-step="' + hyp + '"]'); if (st && hyp > 1) st.scrollIntoView({ block: "nearest" }); else if (el) el.scrollIntoView({ block: "nearest" }); }, [hyp]);
  const saved = (doc && doc.years && doc.years[year]) || {};
  const setY = patch => save({ years: { [year]: patch } });
  const model = useMemo(() => {
    const priceOf = pj => machinePrice(cashGroupsFor(pj)), metaOf = (pj, r) => getPjMeta(pj, r);
    const machines = machinesOfYear(rows, year, metaOf, priceOf), auto = autoModels(rows, metaOf, priceOf);
    const hw = (saved.R && saved.R.hw) || 35, autoR = { start: plan ? Math.max(1, Math.round(atelierCap(plan) / hw)) : 5, wy: workWeeks(year, closurePeriods) };
    const E = effective(saved, auto, autoR), C = capCalc(E, machines);
    return { machines, auto, autoR, E, C, hasCash: (() => { const c = getCashinDoc(); return !!(c && c.rows && c.rows.length); })() };
  }, [rows, year, plan, closurePeriods, saved, cashVer]); // eslint-disable-line react-hooks/exhaustive-deps -- cashVer force le recalcul quand le Cash in change
  const { machines, E, C, autoR, hasCash } = model, R = E.R;
  const caTot = C.caSig + C.caPipe, pot = caTot + C.caLibre;
  const pctM = C.capM.map((c, i) => ((C.loadS[i] + C.loadU[i]) / (c || 1)) * 100);
  const worst = C.capM.map((c, i) => (C.loadS[i] + C.loadU[i]) / c).reduce((b, x, i, a) => (x > a[b] ? i : b), 0);
  const worstPct = pctM[worst] || 0;
  const levers = useMemo(() => CAP_LEVERS.map(([l, o]) => ({ l, ...leverGain(E, machines, C, o) })), [E, machines, C]);
  const month = C.capM.map((c, i) => ({ m: MOIS[i], s: Math.round(C.loadS[i]), u: Math.round(C.loadU[i]), cap: Math.round(c), over: C.loadS[i] + C.loadU[i] > c, mach: +C.mach[i].toFixed(2), heads: C.heads[i], ...Object.fromEntries(E.mod.map((m, k) => [m.id, Math.round(C.byMod[k][i])])), ...Object.fromEntries(E.mod.map(m => ["t" + m.id, Math.round(m.h * C.f(i))])) }));
  let cum = 0, cp = 0; const cumul = C.caS.map((v, i) => { cum += v; cp += C.caPipe / 12; return { m: MOIS[i], sig: Math.round(cum), all: Math.round(cum + cp) }; });
  const stops = stopCosts(E, C), stopMax = Math.max(1, ...stops.map(x => x.day));
  const rest = E.mod.map((m, k) => ({ m, k, n: Math.max(0, Math.floor(C.ref / (m.h * C.f(6)))) })), restMax = Math.max(1, ...rest.map(x => x.n));
  const setR = (k, v) => setY({ R: { [k]: v } }), setMod = (id, patch) => setY({ mod: { [id]: patch } });
  const nFix = E.mod.filter(m => m.hs === "fix").length + E.mod.filter(m => m.ps === "fix").length + (R.startS === "fix") + (R.wyS === "fix");
  const resetAuto = async () => { if (!(await askConfirm({ title: "Tout remettre en auto ?", message: "Heures et prix par configuration, effectif et semaines travaillées de " + year + " reprennent les valeurs du site. Le pipe, les machines non comptées et les autres réglages sont gardés.", confirmLabel: "Remettre en auto" }))) return;
    setY({ R: { startS: "auto", wyS: "auto" }, mod: Object.fromEntries(E.mod.map(m => [m.id, { hs: "auto", ps: "auto" }])) }); };
  const grid = cols => ({ display: "grid", gap: 12, gridTemplateColumns: cols, marginTop: 12 });
  const rowR = (l, k, unit, src, from) => <tr key={k}><td style={td()}>{l}{from && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{from}</div>}</td>
    <td style={td(true)}><Num label={l} value={R[k]} unit={unit} ro={src === "auto"} onCommit={v => setR(k, v)} /></td>
    <td style={td()}>{src ? <Toggle label={l + " : source"} value={src} onChange={v => setY({ R: { [k + "S"]: v, ...(v === "fix" ? { [k]: R[k] } : {}) } })} /> : <Src s="fix" />}</td></tr>;
  const ax = { tick: axis(), axisLine: false, tickLine: false };

  // v701 (maquette v700-planificateur-capacite.html, onglet Capacité ; demandé : « les pop-up sont trop petits et il y a trop d'info de base
  // sur la page, on ne sait plus où noter l'info ») : une question en tête (combien de machines de plus ?), un seul graphique, un seul endroit
  // pour écrire (panneau « Hypothèses » en 4 étapes, à droite, à la place des petites fenêtres « Régler »), le reste replié dans « Détails ».
  // v776 : la question en tête, comme les autres onglets KPI
  const capAns = (C.add ? "+" + C.add + " machine" + (C.add > 1 ? "s" : "") + " en " + E.mod[3].n + " jusqu'à " + R.tgt + " % de charge" : "Aucune machine de plus jusqu'à " + R.tgt + " % de charge") + " ; " + MOIS[worst] + " est le mois le plus chargé (" + nf(worstPct) + " %).";
  return <div style={{ display: "flex", flexDirection: "column", gap: 0, minWidth: 0 }}>
    <Answer q={"Combien de machines peut-on encore faire en " + year + " ?"} a={capAns} ctx={[machines.length + " machine" + (machines.length > 1 ? "s" : "") + " reprise" + (machines.length > 1 ? "s" : "") + " du planning", hasCash ? "prix de Finance" : "prix des configurations (Finance indisponible)"]} />
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
      <Segmented label="Année" options={[y0 - 1, y0, y0 + 1].map(y => [y, String(y)])} value={year} onChange={setYear} />
      <span style={{ flex: 1 }} />
      <button type="button" aria-expanded={!!hyp} aria-controls="cap-hyp" onClick={() => setHyp(h => (h ? 0 : 1))} style={{ ...btn("sec", "sm"), gap: 6 }}><NavIcon name="settings" size={14} />Hypothèses{nFix ? " · " + nFix + " fixée" + (nFix > 1 ? "s" : "") : ""}</button>
    </div>
    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,210px),1fr))" }}>
      <Kpi l={"Machines encore possibles en " + year} v={C.add ? "+" + C.add : "0"} tone={C.add ? T.emerald600 : T.amber600} s={"en " + E.mod[3].n + " (+ " + fCA(C.caLibre) + ") jusqu'à " + R.tgt + " % de charge"} />
      <Kpi l={"Chiffre d'affaires " + year} v={fCA(caTot)} s={"dont " + fCA(C.caSig) + " au planning · " + fCA(C.caPipe) + " à signer"} />
      <Kpi l="Charge de l'atelier" v={nf(C.pct) + " %"} tone={C.pct > 100 + R.tol ? T.red600 : undefined} s={"de " + nf(C.cap) + " h sur l'année"} />
      <Kpi l="Mois le plus chargé" v={MOIS[worst] + " · " + nf(worstPct) + " %"} tone={worstPct > 100 + R.tol ? T.red600 : undefined} s={worstPct > 100 + R.tol ? "au-dessus de la tolérance (+" + R.tol + " %)" : worstPct > 100 ? "dans la tolérance (+" + R.tol + " %)" : "sous la capacité"} />
    </div>

    <div style={{ display: "grid", gap: 12, marginTop: 12, alignItems: "start", gridTemplateColumns: hyp ? "repeat(auto-fit,minmax(min(100%,480px),1fr))" : "minmax(0,1fr)" }}>
      <section style={card()} aria-label="Mois par mois"><h2 style={h3()}>Mois par mois</h2><div style={sub()}>Heures de fabrication demandées face à la capacité de l'atelier</div>
        <div style={{ height: 300, marginTop: 10 }}><ResponsiveContainer><ComposedChart data={month} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="m" {...ax} /><YAxis {...ax} width={44} /><Tooltip {...tip()} formatter={(v, n) => [nf(v) + " h", n]} />
          <Bar {...chartAnim()} dataKey="s" name="Au planning" stackId="a" fill={C_SIG()} /><Bar {...chartAnim()} dataKey="u" name="À signer" stackId="a" fill={C_PIPE()}>{month.map((d, i) => <Cell key={i} fill={d.over ? T.red500 : C_PIPE()} />)}</Bar>
          <Line {...chartAnim()} dataKey="cap" name="Capacité" stroke={T.ink900} strokeWidth={1.5} dot={false} /></ComposedChart></ResponsiveContainer></div>
        <Leg><Sw c={C_SIG()}>Machines au planning</Sw><Sw c={C_PIPE()}>Pipe à signer</Sw><Sw c={T.red500}>Mois au-dessus de la capacité</Sw><Sw c={T.ink900} line solid>Capacité</Sw></Leg>
        <How>Capacité du mois = effectif × {R.hw} h × {R.wy} semaines ÷ 12 + appoint {R.extra} h/sem ; pipe réparti sur l'année.</How></section>
      {hyp ? <aside id="cap-hyp" ref={hypRef} aria-label={"Hypothèses " + year} style={{ ...card(), padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}><h2 style={h3()}>Hypothèses {year}</h2><span style={{ flex: 1 }} />
          <button type="button" onClick={() => setHyp(0)} aria-label="Fermer les hypothèses" style={{ ...btn("ghost", "sm"), minWidth: 32 }}><NavIcon name="close" size={16} /></button></div>
        <div style={sub()}>Tout se saisit ici. « Auto » = repris du site ; une valeur tapée devient « Fixé »</div>
        <Step n={1} on={hyp === 1} t="L'atelier"><table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
          {rowR("Effectif en janvier", "start", "pers.", R.startS === "fix" ? "fix" : "auto", "Auto : capacité hebdomadaire du planificateur ÷ durée hebdomadaire (" + autoR.start + ")")}
          {rowR("Semaines travaillées", "wy", "sem", R.wyS === "fix" ? "fix" : "auto", "Auto : jours ouvrés de " + year + " hors fermetures de l'atelier (" + autoR.wy + ")")}
          {rowR("Durée hebdomadaire", "hw", "h")}{rowR("Cible de remplissage", "tgt", "%")}{rowR("Dépassement toléré", "tol", "%")}{rowR("Appoint chef d'équipe", "extra", "h/sem")}{rowR("Mois de l'embauche (1 à 12, 0 = aucune)", "hireM", "mois")}{rowR("Personnes embauchées", "hireN", "pers.")}{rowR("Gain de temps visé en décembre", "gain", "%")}
        </tbody></table></Step>
        <Step n={2} on={hyp === 2} t="Temps et prix par configuration">
          {E.mod.map((m, k) => <div key={m.id} style={{ padding: "10px 0", borderBottom: "1px solid " + T.line }}><Plate m={m} i={k} />
            <div style={{ display: "grid", gridTemplateColumns: "auto auto auto", gap: "6px 10px", alignItems: "center", justifyContent: "start", marginTop: 6 }}>
              <span style={{ fontSize: FZ.sm, minWidth: 54 }}>Heures</span><Num label={"Heures " + m.n} value={m.h} unit="h" ro={m.hs === "auto"} onCommit={v => setMod(m.id, { hs: "fix", h: v })} /><Toggle label={"Heures " + m.n + " : source"} value={m.hs} onChange={v => setMod(m.id, { hs: v, h: m.h })} />
              <span style={{ fontSize: FZ.sm }}>Prix</span><Num label={"Prix " + m.n} value={m.p} unit="k€" ro={m.ps === "auto"} onCommit={v => setMod(m.id, { ps: "fix", p: v })} /><Toggle label={"Prix " + m.n + " : source"} value={m.ps} onChange={v => setMod(m.id, { ps: v, p: m.p })} />
            </div><div style={{ fontSize: 12, color: T.ink500, marginTop: 4 }}>auto : {nf(m.ha)} h ({m.hn} PJ) · {fCA(m.pa)} ({m.pn} PJ)</div></div>)}
          <How>Auto : heures = moyenne des heures atelier du planning des PJ de cette configuration ; prix = part des jalons de Finance qui revient à chaque machine, hors EPC (sinon valeur de départ).</How></Step>
        <Step n={3} on={hyp === 3} t="Machines de l'année">
          <div style={{ fontSize: FZ.sm, fontWeight: 500, margin: "2px 0 4px" }}>Pipe à signer</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>{E.mod.map((m, k) => <tr key={m.id}><td style={td()}><Plate m={m} i={k} /></td><td style={td(true)}><Num label={"Pipe " + m.n} value={E.pipe[m.id]} unit="machines" onCommit={v => setY({ pipe: { [m.id]: Math.max(0, Math.round(v)) } })} /></td></tr>)}</tbody></table>
          <div style={{ fontSize: FZ.sm, fontWeight: 500, margin: "14px 0 4px" }}>Machines du planning comptées</div>
          <div style={{ ...sub(), marginBottom: 6 }}>Production en {year} (auto) ; « Non » = ne pas la compter (annulée, décalée…)</div>
          <PjTable compact machines={machines} E={E} edit onOff={(pj, v) => setY({ off: { [pj]: v } })} /></Step>
        <Step n={4} on={hyp === 4} t="Coût d'un arrêt (facultatif)"><table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
          {rowR("Surface de production", "surf", "m²")}{rowR("Part du coût dans le prix (BFR)", "share", "%")}
          {E.mod.map((m, k) => <tr key={m.id}><td style={td()}>Surface · <Plate m={m} i={k} /></td><td style={td(true)}><Num label={"Surface " + m.n} value={m.s} unit="m²" onCommit={v => setMod(m.id, { s: v })} /></td><td style={td()} /></tr>)}
        </tbody></table></Step>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 14 }}>
          <button type="button" onClick={resetAuto} style={btn("sec", "sm")}>Tout remettre en auto</button>
          <button type="button" onClick={() => setHyp(0)} style={btn("pri", "sm")}>Fermer</button></div>
      </aside> : null}
    </div>

    <details style={{ marginTop: 16 }} open={det} onToggle={e => setDet(e.currentTarget.open)}>
      <summary style={{ cursor: "pointer", fontFamily: T.fontDisplay, fontSize: FZ.xl, fontWeight: 500, color: T.ink900, padding: "8px 0", minHeight: 32 }}>Détails <span style={{ fontFamily: T.font, fontSize: FZ.xs, fontWeight: 400, color: T.ink500 }}>d'où vient le CA, charge sur l'année, machines, CA cumulé, leviers, coût d'un arrêt, temps par configuration, détail mensuel</span></summary>
      {det ? <>
    <div style={grid("repeat(auto-fit,minmax(min(100%,420px),1fr))")}>
      <section style={card()} aria-label={"D'où vient le CA " + year}><Gear what="machines comptées et pipe" onClick={() => openHyp(3)} />
        <div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 500 }}>D'où vient le CA {year}</div>
        <div style={{ fontFamily: T.fontDisplay, fontSize: 44, fontWeight: 500, lineHeight: 1.05, marginTop: 6, fontVariantNumeric: "tabular-nums" }}>{fCA(caTot)}</div>
        <div style={{ color: T.ink500, fontSize: FZ.sm }}>dont <b style={{ color: T.ink900, fontWeight: 500 }}>{fCA(C.caSig)}</b> déjà au planning · potentiel <b style={{ color: T.emerald600, fontWeight: 500 }}>{fCA(pot)}</b></div>
        <div style={{ display: "flex", height: 34, borderRadius: 8, overflow: "hidden", marginTop: 12, background: T.surfaceAlt }}>
          {[[C.caSig, C_SIG(), inkOn(C_SIG())], [C.caPipe, C_PIPE(), inkOn(C_PIPE())], // v691 : texte lisible en clair et en sombre (V433)
 [C.caLibre, T.emerald100, T.emerald600]].map(([v, bg, ink], i) => <i key={i} style={{ width: (v / (pot || 1)) * 100 + "%", background: bg, color: ink, fontStyle: "normal", fontSize: 12.5, fontWeight: 500, display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", overflow: "hidden", ...(i === 2 ? { backgroundImage: "repeating-linear-gradient(135deg,transparent 0 6px," + T.surfaceAlt + " 6px 12px)" } : {}) }}>{v ? fCA(v) : ""}</i>)}</div>
        <Leg><Sw c={C_SIG()}>Déjà au planning · {C.nCa} départs</Sw><Sw c={C_PIPE()}>Pipe à signer · {C.nU} machines</Sw><Sw c={T.emerald100}>Place libre · {C.add} × {E.mod[3].n}</Sw></Leg>
        <How>CA = prix par machine (part des jalons de Finance qui lui revient, hors EPC) des machines du planning qui partent dans l'année + pipe à signer × prix du modèle + place libre jusqu'à {R.tgt} % de charge comblée en {E.mod[3].n}.</How></section>
      <section style={card()} aria-label="Charge de l'atelier"><Gear what="cible de charge" onClick={() => openHyp(1)} />
        <div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 500 }}>Charge de l'atelier</div>
        <div style={{ display: "flex", gap: 16, alignItems: "center", marginTop: 6 }}><Ring C={C} R={R} /><div>
          <div style={{ fontFamily: T.fontDisplay, fontSize: 44, fontWeight: 500, lineHeight: 1.05, fontVariantNumeric: "tabular-nums" }}>{nf(C.pct)} %</div>
          <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{nf(C.lS + C.lU)} h sur {nf(C.cap)} h · trait = cible {R.tgt} %</div>
          <div style={{ display: "inline-flex", borderRadius: 999, padding: "3px 10px", fontSize: FZ.xs, fontWeight: 500, marginTop: 8, background: C.add ? T.emerald100 : T.amber100, color: C.add ? T.emerald600 : T.amber600 }}>{C.add ? "Place pour " + C.add + " × " + E.mod[3].n + " de plus" : "Plus de place pour un " + E.mod[3].n}</div></div></div>
        <YearBar C={C} R={R} /><How>Charge = heures des machines au planning (réparties sur leurs jours de production dans l'année) + pipe, face à la capacité de l'atelier sur l'année.</How></section>
    </div>
    <div style={grid("repeat(auto-fit,minmax(min(100%,420px),1fr))")}>
      <section style={card()} aria-label="Machines de l'année"><Gear what="temps et prix par modèle" onClick={() => openHyp(2)} /><h2 style={h3()}>Machines {year} · {C.nS + C.nU}</h2><div style={sub()}>Foncé = au planning (auto) · clair = à signer (fixé)</div>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 8 }}><thead><tr>{["Configuration", "Machines", "CA"].map((h, i) => <th key={h} scope="col" style={tableTh({ num: i === 2 })}>{h}</th>)}</tr></thead>
          <tbody>{E.mod.map((m, k) => { const n = C.sched[k], u = C.uns[k]; return <tr key={m.id}><td style={td()}><Plate m={m} i={k} /></td>
            <td style={td()}><span style={{ display: "inline-flex", gap: 2, verticalAlign: "middle", flexWrap: "wrap", maxWidth: 160 }}>{Array.from({ length: n }, (_, j) => <i key={"s" + j} style={{ width: 14, height: 14, borderRadius: 3, background: C_SIG() }} />)}{Array.from({ length: u }, (_, j) => <i key={"u" + j} style={{ width: 14, height: 14, borderRadius: 3, background: C_PIPE() }} />)}</span> <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{n + u || "—"}</span></td>
            <td style={td(true)}>{n + u ? fCA((n + u) * m.p) : "—"}</td></tr>; })}</tbody></table>
        <How>Prix moyen au mix de l'année : {fCA(C.avgP)}. Configuration lue dans la fiche projet (Turbines).</How></section>
    </div>
    <section style={{ ...card(), marginTop: 12 }} aria-label="CA cumulé"><Gear what="machines comptées et pipe" onClick={() => openHyp(3)} /><h2 style={h3()}>CA cumulé sur l'année</h2><div style={sub()}>Le CA d'une machine compte au mois de son départ</div>
      <div style={{ height: 230, marginTop: 8 }}><ResponsiveContainer><LineChart data={cumul} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="m" {...ax} /><YAxis {...ax} width={56} domain={[0, Math.max(1, Math.round(pot * 1.08))]} tickFormatter={v => nf(v / 1000, 1) + " M€"} /><Tooltip {...tip()} formatter={(v, n) => [fCA(v), n]} />
        <ReferenceLine y={Math.round(pot)} stroke={T.emerald500} strokeDasharray="4 4" label={{ value: "potentiel " + fCA(pot), position: "insideTopRight", fill: T.emerald600, fontSize: 12 }} />
        <Line {...chartAnim()} dataKey="all" name="+ pipe à signer" stroke={C_PIPE()} strokeWidth={2} dot={false} /><Line {...chartAnim()} dataKey="sig" name="Au planning" stroke={C_SIG()} strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></div>
      <Leg><Sw c={C_SIG()}>CA des machines au planning (au départ)</Sw><Sw c={C_PIPE()}>+ pipe à signer (réparti sur l'année)</Sw><Sw c={T.emerald500} line>Potentiel avec l'atelier à {R.tgt} %</Sw></Leg></section>

    <section style={{ ...card(), marginTop: 12 }} aria-label="Leviers"><Gear what="atelier" onClick={() => openHyp(1)} /><h2 style={h3()}>Leviers : que rapporte…</h2><div style={sub()}>Machines en plus sur l'année au mix actuel, et le CA qu'elles représentent</div>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,200px),1fr))", marginTop: 10 }}>{levers.map(x => <div key={x.l} style={{ background: T.surfaceAlt, borderRadius: 14, padding: 12 }}>
        <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{x.l}</div><div style={{ fontFamily: T.fontDisplay, fontSize: 22, color: T.emerald600, fontVariantNumeric: "tabular-nums" }}>+{fCA(x.ca)}</div><div style={{ fontSize: FZ.xs, color: T.ink700 }}>+{nf(x.dm, 1)} machine{x.dm >= 2 ? "s" : ""} sur l'année</div></div>)}</div>
      <How>Machines fabricables = capacité de chaque mois ÷ temps moyen d'une machine au mix de l'année ; CA = machines en plus × prix moyen ({fCA(C.avgP)}).</How></section>

    <div style={grid("repeat(auto-fit,minmax(min(100%,420px),1fr))")}>
      <section style={card()} aria-label="Capacité restante"><Gear what="cible de charge" onClick={() => openHyp(1)} /><h2 style={h3()}>Capacité restante pour une charge à {R.tgt} %</h2>
        {C.ref <= 0 ? <div style={{ marginTop: 10, display: "inline-flex", borderRadius: 999, padding: "3px 10px", fontSize: FZ.xs, fontWeight: 500, background: T.red100, color: T.red600 }}>Atelier déjà au-delà de {R.tgt} % : {nf(-C.ref)} h de trop</div>
          : <><div style={{ ...sub(), margin: "4px 0 10px" }}>{nf(C.ref)} h libres avant {R.tgt} % de charge, si on ne vend qu'une seule configuration</div>
            {rest.map(({ m, k, n }) => <div key={m.id} style={{ display: "grid", gridTemplateColumns: "110px minmax(0,1fr) 130px", gap: 10, alignItems: "center", margin: "7px 0" }}><Plate m={m} i={k} />
              <div style={{ background: T.surfaceAlt, borderRadius: 4, height: 18 }}><div style={{ width: (n / restMax) * 100 + "%", height: "100%", background: modColor(k), borderRadius: 4 }} /></div>
              <span style={{ fontSize: FZ.xs, textAlign: "right", fontVariantNumeric: "tabular-nums" }}><b style={{ fontWeight: 600 }}>{n}</b> · +{fCA(n * m.p)}</span></div>)}</>}
        <How>Heures libres = capacité × {R.tgt} % − charge ; machines = heures libres ÷ temps du modèle en milieu d'année.</How></section>
      <section style={card()} aria-label="Machines fabricables par mois"><Gear what="atelier" onClick={() => openHyp(1)} /><h2 style={h3()}>Machines fabricables par mois</h2><div style={sub()}>Capacité du mois ÷ temps moyen d'une machine ; effectif sous chaque mois</div>
        <div style={{ height: 210, marginTop: 8 }}><ResponsiveContainer><BarChart data={month} margin={{ top: 18, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} />
          <XAxis dataKey="m" {...ax} interval={0} height={36} tick={({ x, y, payload, index }) => <g transform={`translate(${x},${y})`}><text dy={12} textAnchor="middle" fontSize={12} fill={T.ink500}>{payload.value}</text><text dy={26} textAnchor="middle" fontSize={12} fill={T.ink900}>{C.heads[index]} p.</text></g>} />
          <YAxis {...ax} width={30} /><Tooltip {...tip()} formatter={v => [nf(v, 2), "Machines"]} /><Bar {...chartAnim()} dataKey="mach" fill={T.emerald500}><LabelList dataKey="mach" position="top" formatter={v => nf(v, 1)} style={{ fontSize: 12, fill: T.ink700 }} /></Bar></BarChart></ResponsiveContainer></div>
        <Leg><span>Total sur l'année : <b style={{ fontWeight: 600 }}>{nf(C.machYear, 1)} machines</b> au mix de l'année</span></Leg></section>
    </div>
    <div style={grid("repeat(auto-fit,minmax(min(100%,420px),1fr))")}>
      <section style={card()} aria-label="Ressources et capacité"><Gear what="atelier" onClick={() => openHyp(1)} /><h2 style={h3()}>Ressources et capacité par mois</h2>
        <div style={{ height: 230, marginTop: 8 }}><ResponsiveContainer><ComposedChart data={month} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="m" {...ax} />
          <YAxis yAxisId="h" {...ax} width={48} tickFormatter={v => nf(v) + " h"} /><YAxis yAxisId="p" orientation="right" {...ax} width={28} allowDecimals={false} domain={[0, "dataMax + 2"]} /><Tooltip {...tip()} formatter={(v, n) => [n === "Effectif" ? v + " pers." : nf(v) + " h", n]} />
          <Bar {...chartAnim()} yAxisId="h" dataKey="cap" name="Capacité" fill={T.dvSeq2} /><Line {...chartAnim()} yAxisId="p" dataKey="heads" name="Effectif" stroke={T.ink900} strokeWidth={2} dot={{ r: 3, fill: T.ink900 }} /></ComposedChart></ResponsiveContainer></div>
        <Leg><Sw c={T.dvSeq2}>Capacité (h, axe gauche)</Sw><Sw c={T.ink900}>Effectif (personnes, axe droit)</Sw></Leg>
        <How>Effectif : {R.startS === "fix" ? "fixé" : "auto (capacité hebdomadaire du planificateur ÷ " + R.hw + " h)"}{R.hireN ? " ; +" + R.hireN + " en " + MOIS[(R.hireM || 1) - 1] : ""}. Semaines : {R.wyS === "fix" ? "fixées" : "auto (jours ouvrés hors fermetures ÷ 5)"}.</How></section>
      <section style={card()} aria-label="Coût d'un jour d'arrêt"><Gear what="surfaces et BFR" onClick={() => openHyp(4)} /><h2 style={h3()}>Coût d'un jour d'arrêt</h2>
        <div style={{ overflowX: "auto", marginTop: 6 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["Configuration", "Surface", "BFR immobilisé", "CA perdu par jour (atelier plein)"].map((h, i) => <th key={h} scope="col" style={tableTh({ num: i === 1 || i === 2 })}>{h}</th>)}</tr></thead>
          <tbody>{stops.map((x, k) => <tr key={x.id}><td style={td()}><Plate m={E.mod[k]} i={k} /></td><td style={td(true)}>{x.s} m²</td><td style={td(true)}>{fE(x.bfr)}</td>
            <td style={td()}><div style={{ display: "flex", gap: 8, alignItems: "center" }}><div style={{ flex: 1, background: T.surfaceAlt, borderRadius: 4, height: 14 }}><div style={{ width: (x.day / stopMax) * 100 + "%", height: "100%", background: T.red500, borderRadius: 4 }} /></div><span style={{ width: 64, textAlign: "right", fontSize: FZ.xs }}>{fE(x.day)}</span></div></td></tr>)}</tbody></table></div>
        <How>CA perdu = surface × CA d'un atelier plein en {E.mod[3].n} ÷ {R.surf} m² de production ÷ jours ouvrés ; BFR = prix × {R.share} % (part du coût).</How></section>
    </div>

    <section style={{ ...card(), marginTop: 12 }} aria-label="Temps de fabrication par configuration"><Gear what="temps et prix par modèle" onClick={() => openHyp(2)} /><h2 style={h3()}>Temps de fabrication par configuration, mois par mois</h2>
      <div style={sub()}>Gain de temps visé {nf(R.gain)} % en décembre, réparti de janvier à décembre · cliquez sur la légende pour masquer une configuration</div>
      <div style={{ height: 240, marginTop: 8 }}><ResponsiveContainer><BarChart data={month} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="m" {...ax} /><YAxis {...ax} width={48} tickFormatter={v => nf(v) + " h"} /><Tooltip {...tip()} formatter={(v, n) => [nf(v) + " h", n]} />
        {E.mod.map((m, k) => (hid[m.id] ? null : <Bar {...chartAnim()} key={m.id} dataKey={"t" + m.id} name={m.n} fill={modColor(k)} />))}</BarChart></ResponsiveContainer></div>
      <div role="group" aria-label="Configurations affichées" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>{E.mod.map((m, k) => <button key={m.id} type="button" aria-pressed={!hid[m.id]} onClick={() => setHid(o => ({ ...o, [m.id]: !o[m.id] }))}
        style={{ border: "none", background: "transparent", fontFamily: T.font, fontSize: FZ.xs, color: T.ink700, display: "inline-flex", gap: 6, alignItems: "center", cursor: "pointer", minHeight: 24, opacity: hid[m.id] ? 0.45 : 1, textDecoration: hid[m.id] ? "line-through" : "none" }}>
        <i aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 3, background: modColor(k) }} />{m.n} · {nf(m.h)} → {nf(m.h * C.f(11))} h</button>)}</div></section>

    <section style={{ ...card(), marginTop: 12 }} aria-label="Charge par configuration"><h2 style={h3()}>Charge par configuration, mois par mois</h2>
      <div style={{ height: 230, marginTop: 8 }}><ResponsiveContainer><ComposedChart data={month} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="m" {...ax} /><YAxis {...ax} width={44} /><Tooltip {...tip()} formatter={(v, n) => [nf(v) + " h", n]} />
        {E.mod.map((m, k) => <Bar {...chartAnim()} key={m.id} dataKey={m.id} name={m.n} stackId="m" fill={modColor(k)} />)}<Line {...chartAnim()} dataKey="cap" name="Capacité" stroke={T.ink900} strokeWidth={1.5} dot={false} /></ComposedChart></ResponsiveContainer></div>
      <Leg>{E.mod.map((m, k) => <Sw key={m.id} c={modColor(k)}>{m.n}</Sw>)}<Sw c={T.ink900} line solid>Capacité</Sw></Leg></section>

    <section style={{ ...card(), marginTop: 12 }} aria-label="Détail mois par mois"><Gear what="atelier" onClick={() => openHyp(1)} /><h2 style={h3()}>Détail mois par mois</h2>
      <div style={{ overflowX: "auto", marginTop: 6 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["Mois", "Effectif", "Capacité", "Au planning", "À signer", "Charge", "h / machine", "Fabricables", "Cumul"].map((h, i) => <th key={h} scope="col" style={tableTh({ num: i > 0 })}>{h}</th>)}</tr></thead>
        <tbody>{(() => { let c = 0; return C.capM.map((cap, i) => { c += C.mach[i]; const p = ((C.loadS[i] + C.loadU[i]) / cap) * 100; return <tr key={i}><td style={td()}>{MOIS[i]}</td><td style={td(true)}>{C.heads[i]}</td><td style={td(true)}>{nf(cap)} h</td><td style={td(true)}>{nf(C.loadS[i])} h</td><td style={td(true)}>{nf(C.loadU[i])} h</td>
          <td style={td(true, { color: p > 100 ? T.red600 : p > R.tgt ? T.amber600 : T.ink900 })}>{nf(p)} %</td><td style={td(true)}>{nf(C.hm(i))}</td><td style={td(true)}>{nf(C.mach[i], 1)}</td><td style={td(true, { fontWeight: 600 })}>{nf(c, 1)}</td></tr>; }); })()}</tbody></table></div></section>

    <section style={{ ...card(), marginTop: 12 }} aria-label="Machines reprises du planning"><Gear what="machines comptées et pipe" onClick={() => openHyp(3)} />
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}><h2 style={h3()}>Machines reprises du planning</h2><Src s="auto" /></div>
      <div style={{ ...sub(), margin: "4px 0 8px" }}>PJ dont la production tombe en {year} ; configuration turbine de la fiche, prix de Finance</div>
      <PjTable machines={machines} E={E} onOpenPj={onOpenPj} /></section>
      </> : null}
    </details>
  </div>;
}
export default KpiCapacite;
export { CAP_MODELS };
