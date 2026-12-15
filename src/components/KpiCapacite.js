// v830 (demandé : « les hypothèses en pop-up pour éviter de scroller ; bien définir les zones, une liée au CA, une à la charge ; des
// sous-onglets pour voir les détails sans scroller ») : sous-onglets Chiffre d'affaires / Charge de l'atelier / Détails, Hypothèses en fenêtre.
// v829 (demandé : « l'onglet Capacité n'est pas conforme à l'artefact d'origine : il ne m'aide pas à connaître le CA que je pourrais faire
// l'année prochaine avec les machines déjà dans le pipe et combien de machines je pourrais mettre » ; maquette v828-capacite-ca-possible
// validée : « Go pour coder la maquette Capacité ») : la page répond d'abord à « quel CA en N+1 ? » — au planning → pipe à signer → place
// libre remplie plus grosses machines d'abord ; le pipe se règle sur place par gamme (+ / −), la charge visée aussi ; modèles = gammes.
// v670 (demandé : « intégrer cet artefact dans le cockpit et le mettre dans la page KPI, le transformer en React » ; maquette B complète validée,
// « Go pour intégrer l'artefact ») : KPI › Capacité — grandes cartes, chacune avec « Régler » qui ouvre seulement ses réglages, puis tout le
// détail du calcul de l'artefact (capacité restante, machines par mois, ressources, coût d'un arrêt, temps par modèle, charge par modèle,
// détail mensuel). Calculs dans capacite.js ; valeurs fixées dans planning/capacite (propriétaire et admins : prix et CA).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { askConfirm } from "../confirm";
import { ComposedChart, BarChart, LineChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine, LabelList } from "recharts";
import { createPortal } from "react-dom";
import { T, FZF as FZ, btn, inkOn, glassPanel } from "../theme";
import { Segmented, NavIcon, tableTh, Tabs, linkBtn } from "./SharedUI";
import { Answer } from "./KpiStory";
import { PjPlate, GAMME_COLORS } from "../pjMeta";
import { chartAnim } from "../scrollMode";
import { useCashin } from "../useCashin";
import { getCashinDoc, cashGroupsFor } from "../cashinLink";
import { useCapacite } from "../useAppData";
import { atelierCap } from "../loadWeeks";
import { useIsPhone } from "../useIsPhone";
import { MOIS, CAP_MODELS, CAP_LEVERS, machinesOfYear, autoModels, effective, capCalc, machinePrice, workWeeks, leverGain, stopCosts, oneModel, bigModel } from "../capacite";

const nf = (x, d = 0) => (Number(x) || 0).toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const fCA = k => (Math.abs(k) >= 1000 ? nf(k / 1000, 2) + "\u00a0M€" : nf(k) + "\u00a0k€"); // v829 : insécable (jamais « 6,07 » et « M€ » sur deux lignes)
const fE = e => (Math.abs(e) >= 1e6 ? nf(e / 1e6, 2) + " M€" : Math.abs(e) >= 1000 ? nf(e / 1000, 1) + " k€" : nf(e) + " €");
// couleurs : v829 une gamme = sa couleur du site (GAMME_COLORS) ; au planning = foncé, à signer = clair, place libre = vert hachuré
const GKEY = { "10LT": "10LTV3", "20LT": "20LTV3", "40LT": "40LTV3", "100LT": "100LTV3", "100MT": "100MT", "180LT": "180LTV3", "180MT": "180MT" };
const modColor = i => GAMME_COLORS[GKEY[CAP_MODELS[i]]] || T.dvSeq4;
const C_SIG = () => T.dvSeq5, C_PIPE = () => T.dvSeq3, C_FREE = () => T.emerald100, C_FREE_INK = () => T.emerald600;
const hatch = () => "repeating-linear-gradient(135deg,transparent 0 6px," + T.surfaceAlt + " 6px 12px)";
// pas à pas + / − (pipe à signer d'une gamme)
function Stepper({ value, onChange, label }) {
  const b = { all: "unset", cursor: "pointer", width: 30, height: 30, minWidth: "var(--e-tap, 30px)", minHeight: "var(--e-tap, 30px)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: FZ.md, color: T.ink700, position: "relative" };
  return <span role="group" aria-label={label} style={{ display: "inline-flex", alignItems: "center", border: "1px solid " + T.fieldLine, borderRadius: 8, overflow: "hidden", background: T.card }}>
    <button type="button" className="e-hov" aria-label={label + " : une de moins"} disabled={!value} title={value ? undefined : "Aucune à retirer"} onClick={() => onChange(Math.max(0, value - 1))} style={{ ...b, opacity: value ? 1 : 0.4 }}>−</button>
    <span aria-live="polite" style={{ minWidth: 26, textAlign: "center", fontWeight: 600, fontSize: FZ.sm, fontVariantNumeric: "tabular-nums" }}>{value}</span>
    <button type="button" className="e-hov" aria-label={label + " : une de plus"} onClick={() => onChange(value + 1)} style={b}>+</button></span>;
}
const card = () => ({ background: T.card, boxShadow: T.shadowCard, borderRadius: 20, padding: "16px 18px", minWidth: 0, position: "relative" });
// v703 (audit d'écran, sauts de titre) : les blocs sont des h2 sous le h1 de la page KPI, les étapes des Hypothèses des h3
const h3 = () => ({ margin: 0, fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 500, color: T.ink900 });
const sub = () => ({ fontSize: FZ.xs, color: T.ink500, marginTop: 2 });
const axis = () => ({ fontSize: 12, fill: T.ink500 });
const tip = () => ({ contentStyle: { background: T.card, border: "1px solid " + T.line, borderRadius: 12, fontSize: 12, color: T.ink900 }, labelStyle: { color: T.ink500 } });

function How({ children }) { return <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 10, borderTop: "1px solid " + T.line, paddingTop: 8 }}>{children}</div>; }
function Gear({ onClick, what }) { return <button type="button" onClick={onClick} aria-label={"Régler : " + what} style={{ ...btn("sec", "sm"), float: "right", marginLeft: 10, position: "relative", gap: 6 }}><NavIcon name="settings" size={14} />Régler</button>; }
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
// v850 (lot 9 téléphone) : au téléphone, une ligne de tableau devient une ligne de liste (identité à gauche, chiffre clé à droite, détail gris dessous)
function PhRow({ left, right, sub, children }) {
  return <li style={{ borderBottom: "1px solid " + T.line, padding: "8px 0" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 32 }}><span style={{ flex: 1, minWidth: 0 }}>{left}</span><span style={{ fontVariantNumeric: "tabular-nums", fontSize: FZ.sm, whiteSpace: "nowrap" }}>{right}</span></div>
    {sub ? <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 2, fontVariantNumeric: "tabular-nums" }}>{sub}</div> : null}{children}</li>;
}
const phList = { listStyle: "none", margin: "8px 0 0", padding: 0 };
function PjTable({ machines, E, edit, onOff, onOpenPj, compact, phone }) {
  const idx = Object.fromEntries(E.mod.map((m, k) => [m.id, k]));
  if (!machines.length) return <div style={{ padding: 18, textAlign: "center", fontSize: FZ.sm, color: T.ink500 }}>Aucune machine du planning ne produit cette année-là</div>;
  if (compact) return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["PJ", "Gamme", "Compté"].map(h => <th key={h} scope="col" style={tableTh()}>{h}</th>)}</tr></thead>
    <tbody>{machines.map(x => { const k = idx[x.cfg], m = k != null ? E.mod[k] : null, off = !!E.off[x.pj] || !m; return <tr key={x.pj} style={{ opacity: off ? 0.55 : 1 }}><td style={td()}><PjPlate pj={x.pj} /></td>
      <td style={td()}>{m ? <Plate m={m} i={k} /> : <span style={{ color: T.amber600, fontSize: FZ.xs }}>inconnue ({x.gamme || "gamme vide"})</span>}</td>
      <td style={td()}>{edit && m ? <Toggle label={"Compter " + x.pj} value={off ? "non" : "oui"} onChange={v => onOff(x.pj, v === "non")} opts={[["oui", "Oui"], ["non", "Non"]]} /> : null}</td></tr>; })}</tbody></table>;
  const dd = d => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(2, 4);
  if (phone && !edit) return <ul aria-label="Machines reprises du planning" style={phList}>{machines.map(x => { const k = idx[x.cfg], m = k != null ? E.mod[k] : null, off = !!E.off[x.pj] || !m; // v850 (lot 9 téléphone)
    return <PhRow key={x.pj} left={<span style={{ display: "inline-flex", alignItems: "center", gap: 8, opacity: off ? 0.55 : 1 }}>{onOpenPj ? <button type="button" onClick={() => onOpenPj(x.pj)} aria-label={"Ouvrir la fiche de " + x.pj} style={{ all: "unset", cursor: "pointer", position: "relative", minHeight: 32, display: "inline-flex", alignItems: "center" }}><PjPlate pj={x.pj} /></button> : <PjPlate pj={x.pj} />}{m ? <Plate m={m} i={k} /> : <span style={{ color: T.amber600, fontSize: FZ.xs }}>gamme inconnue</span>}</span>}
      right={m ? fCA(x.price > 0 ? x.price : m.p) : "—"} sub={[x.client, "production " + dd(x.a) + " → " + dd(x.b), "départ " + dd(x.dep) + (x.caMonth < 0 ? " (CA hors année)" : ""), x.price > 0 ? "" : "prix du modèle"].filter(Boolean).join(" · ")} />; })}</ul>;
  return <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["PJ", "Client", "Gamme", "Production", "Départ", "Prix", edit ? "Compté" : ""].map((h, i) => <th key={i} scope="col" style={tableTh({ num: i === 5 })}>{h}</th>)}</tr></thead>
    <tbody>{machines.map(x => { const k = idx[x.cfg], m = k != null ? E.mod[k] : null, off = !!E.off[x.pj] || !m; return <tr key={x.pj} style={{ opacity: off ? 0.55 : 1 }}>
      <td style={td()}>{onOpenPj ? <button type="button" onClick={() => onOpenPj(x.pj)} aria-label={"Ouvrir la fiche de " + x.pj} style={{ all: "unset", cursor: "pointer", position: "relative" }}><PjPlate pj={x.pj} /></button> : <PjPlate pj={x.pj} />}</td>
      <td style={td()}>{x.client || "—"}</td><td style={td()}>{m ? <Plate m={m} i={k} /> : <span style={{ color: T.amber600, fontSize: FZ.xs }}>gamme inconnue ({x.gamme || "gamme vide"})</span>}</td>
      <td style={td(false, { color: T.ink500 })}>{x.a.slice(8, 10) + "/" + x.a.slice(5, 7) + "/" + x.a.slice(2, 4)} → {x.b.slice(8, 10) + "/" + x.b.slice(5, 7) + "/" + x.b.slice(2, 4)}</td>
      <td style={td(false, { color: x.caMonth < 0 ? T.amber600 : T.ink700 })}>{x.dep.slice(8, 10) + "/" + x.dep.slice(5, 7) + "/" + x.dep.slice(2, 4)}{x.caMonth < 0 ? " · CA hors année" : ""}</td>
      <td style={td(true)}>{m ? fCA(x.price > 0 ? x.price : m.p) : "—"}{x.price > 0 ? null : <div style={{ fontSize: 12, color: T.ink500 }}>prix du modèle</div>}</td>
      <td style={td()}>{edit && m ? <Toggle label={"Compter " + x.pj} value={off ? "non" : "oui"} onChange={v => onOff(x.pj, v === "non")} opts={[["oui", "Oui"], ["non", "Non"]]} /> : null}</td>
    </tr>; })}</tbody></table></div>;
}

export function KpiCapacite({ rows, plan, closurePeriods, authorName, onOpenPj }) {
  const y0 = new Date().getFullYear() + 1, [year, setYear] = useState(y0);
  const [doc, save] = useCapacite(true, authorName);
  const cashVer = useCashin();
  const phone = useIsPhone(); // v850
  const [hyp, setHyp] = useState(0), [tab, setTab] = useState("ca"), [hid, setHid] = useState({}), hypRef = useRef(null);
  // « Régler » d'un bloc des détails : ouvre le panneau à la bonne étape et l'amène à l'écran
  const openHyp = n => setHyp(n);
  // v830 : dans la fenêtre, « Régler » d'un bloc amène son étape en haut ; « Hypothèses » ouvre sur l'étape 1
  useEffect(() => { const el = hypRef.current, st = el && hyp > 1 && el.querySelector('[data-step="' + hyp + '"]'); if (st) st.scrollIntoView({ block: "start" }); }, [hyp]);
  const saved = (doc && doc.years && doc.years[year]) || {};
  const setY = patch => save({ years: { [year]: patch } });
  const model = useMemo(() => {
    const priceOf = pj => machinePrice(cashGroupsFor(pj));
    const machines = machinesOfYear(rows, year, priceOf), auto = autoModels(rows, priceOf);
    const hw = (saved.R && saved.R.hw) || 35, autoR = { start: plan ? Math.max(1, Math.round(atelierCap(plan) / hw)) : 5, wy: workWeeks(year, closurePeriods) };
    const E = effective(saved, auto, autoR), C = capCalc(E, machines);
    return { machines, auto, autoR, E, C, hasCash: (() => { const c = getCashinDoc(); return !!(c && c.rows && c.rows.length); })() };
  }, [rows, year, plan, closurePeriods, saved, cashVer]); // eslint-disable-line react-hooks/exhaustive-deps -- cashVer force le recalcul quand le Cash in change
  const { machines, E, C, autoR, hasCash } = model, R = E.R;
  const worst = C.capM.map((c, i) => (C.loadS[i] + C.loadU[i]) / (c || 1)).reduce((b, x, i, a) => (x > a[b] ? i : b), 0), worstPct = ((C.loadS[worst] + C.loadU[worst]) / (C.capM[worst] || 1)) * 100;
  const caTot = C.caPipeSig, pot = C.caPot, big = bigModel(E.mod), hMid = h => h * C.f(6);
  const mixTxt = E.mod.map((m, k) => (C.fill[k] ? C.fill[k] + " × " + m.n : "")).filter(Boolean).join(" + ");
  const libM = C.capM.map((_, i) => E.mod.reduce((a, m, k) => a + (C.fill[k] * m.h * C.f(i)) / 12, 0));
  const tgts = [...new Set([85, 90, 100, R.tgt])].sort((a, b) => a - b);
  const pl = n => n + " machine" + (n > 1 ? "s" : "");
  const levers = useMemo(() => CAP_LEVERS.map(([l, o]) => ({ l, ...leverGain(E, machines, C, o) })), [E, machines, C]);
  const month = C.capM.map((c, i) => ({ m: MOIS[i], s: Math.round(C.loadS[i]), u: Math.round(C.loadU[i]), l: Math.round(libM[i]), cap: Math.round(c), over: C.loadS[i] + C.loadU[i] > c, mach: +C.mach[i].toFixed(2), heads: C.heads[i], ...Object.fromEntries(E.mod.map((m, k) => [m.id, Math.round(C.byMod[k][i])])), ...Object.fromEntries(E.mod.map(m => ["t" + m.id, Math.round(m.h * C.f(i))])) }));
  let cum = 0, cp = 0; const cumul = C.caS.map((v, i) => { cum += v; cp += C.caPipe / 12; return { m: MOIS[i], sig: Math.round(cum), all: Math.round(cum + cp) }; });
  const stops = stopCosts(E, C), stopMax = Math.max(1, ...stops.map(x => x.day));
  const rest = E.mod.map((m, k) => ({ m, k, n: oneModel(m, C.ref, hMid) })), restMax = Math.max(1, ...rest.map(x => x.n));
  const setR = (k, v) => setY({ R: { [k]: v } }), setMod = (id, patch) => setY({ mod: { [id]: patch } });
  const nFix = E.mod.filter(m => m.hs === "fix").length + E.mod.filter(m => m.ps === "fix").length + (R.startS === "fix") + (R.wyS === "fix");
  const resetAuto = async () => { if (!(await askConfirm({ title: "Tout remettre en auto ?", message: "Heures et prix par gamme, effectif et semaines travaillées de " + year + " reprennent les valeurs du site. Le pipe, les machines non comptées et les autres réglages sont gardés.", confirmLabel: "Remettre en auto" }))) return;
    setY({ R: { startS: "auto", wyS: "auto" }, mod: Object.fromEntries(E.mod.map(m => [m.id, { hs: "auto", ps: "auto" }])) }); };
  const srcOf = (l, k, src) => (src ? <Toggle label={l + " : source"} value={src} onChange={v => setY({ R: { [k + "S"]: v, ...(v === "fix" ? { [k]: R[k] } : {}) } })} /> : <Src s="fix" />);
  // v853 (téléphone) : une hypothèse sur deux lignes — libellé, puis valeur et source (le tableau à trois colonnes faisait 425 px)
  const rowR = (l, k, unit, src, from) => phone ? <tr key={k}><td colSpan={3} style={td()}>{l}{from && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{from}</div>}
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 6 }}><Num label={l} value={R[k]} unit={unit} ro={src === "auto"} onCommit={v => setR(k, v)} />{srcOf(l, k, src)}</div></td></tr>
    : <tr key={k}><td style={td()}>{l}{from && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{from}</div>}</td>
    <td style={td(true)}><Num label={l} value={R[k]} unit={unit} ro={src === "auto"} onCommit={v => setR(k, v)} /></td>
    <td style={td()}>{srcOf(l, k, src)}</td></tr>;
  const ax = { tick: axis(), axisLine: false, tickLine: false };

  // v829 : la réponse en CA (au planning → pipe → place libre), puis le pipe par gamme et la place libre, réglés sur place
  const capAns = "Jusqu'à " + fCA(pot) + " en " + year + " : " + fCA(C.caSig) + " au planning" + (C.caPipe ? ", " + fCA(C.caPipe) + " de pipe à signer" : " (aucun pipe à signer)") + (C.add ? " et " + fCA(C.caLibre) + " avec " + pl(C.add) + " de plus (" + mixTxt + ")" : ", et plus de place libre") + " jusqu'à " + R.tgt + " % de charge";
  const seg = [[C.caSig, C_SIG(), inkOn(C_SIG()), "Au planning"], [C.caPipe, C_PIPE(), inkOn(C_PIPE()), "Pipe à signer"], [C.caLibre, C_FREE(), C_FREE_INK(), "Place libre"]];
  return <div style={{ display: "flex", flexDirection: "column", gap: 0, minWidth: 0 }}>
    <Answer q={"Quel chiffre d'affaires puis-je faire en " + year + ", et combien de machines puis-je encore prendre ?"} a={capAns} ctx={[machines.length + " machine" + (machines.length > 1 ? "s" : "") + " reprise" + (machines.length > 1 ? "s" : "") + " du planning", hasCash ? "prix de Finance" : "prix des gammes (Finance indisponible)"]} />
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
      <Segmented label="Année" options={[y0 - 1, y0, y0 + 1].map(y => [y, String(y)])} value={year} onChange={setYear} />
      <span style={{ flex: 1 }} />
      <button type="button" aria-haspopup="dialog" onClick={() => setHyp(1)} style={{ ...btn("sec", "sm"), gap: 6 }}><NavIcon name="settings" size={14} />Hypothèses{nFix ? " · " + nFix + " fixée" + (nFix > 1 ? "s" : "") : ""}</button>
    </div>
    <Tabs label="Capacité" value={tab} onChange={setTab} style={{ marginBottom: 12 }} tabs={[{ id: "ca", label: "Chiffre d'affaires", badge: fCA(pot) }, { id: "charge", label: "Charge de l'atelier", badge: nf(C.pct) + " %", warn: C.pct > 100 + R.tol }, { id: "det", label: "Détails" }]} />
    {tab === "ca" ? <div role="tabpanel" aria-label="Chiffre d'affaires" className="enogia-page-in" style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <section style={card()} aria-label={"CA possible en " + year}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}><h2 style={h3()}>CA possible en {year}</h2><span style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{fCA(pot)}</span></div>
      <div role="img" aria-label={seg.map(x => x[3] + " " + fCA(x[0])).join(", ")} style={{ display: "flex", height: 40, borderRadius: 8, overflow: "hidden", marginTop: 10, background: T.surfaceAlt }}>
        {seg.map(([v, bg, ink, l], i) => (v > 0 ? <i key={l} style={{ width: (v / (pot || 1)) * 100 + "%", minWidth: 0, background: bg, color: ink, fontStyle: "normal", fontSize: FZ.sm, fontWeight: 600, display: "flex", alignItems: "center", padding: "0 10px", whiteSpace: "nowrap", overflow: "hidden", ...(i === 2 ? { backgroundImage: hatch(), borderLeft: "2px solid " + C_FREE_INK() } : {}) }}>{(i === 2 ? "+ " : "") + fCA(v)}</i> : null))}</div>
      <Leg><Sw c={C_SIG()}>Au planning : {pl(C.nS)}</Sw><Sw c={C_PIPE()}>Pipe à signer : {pl(C.nU)}</Sw><Sw c={C_FREE_INK()}>Place libre jusqu'à {R.tgt} % : {pl(C.add)}{mixTxt ? " (" + mixTxt + ")" : ""}</Sw></Leg>
      <How>CA = prix par machine (part des jalons de Finance, hors EPC) des machines du planning qui partent en {year} + pipe à signer × prix de la gamme + place libre jusqu'à {R.tgt} % de charge, remplie avec les plus grosses machines d'abord.</How></section>
    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,210px),1fr))" }}>
      <Kpi l="CA déjà au planning" v={fCA(C.caSig)} s={pl(C.nCa) + " qui partent en " + year} />
      <Kpi l="CA si le pipe signe" v={fCA(caTot)} s={"+ " + pl(C.nU) + " à signer"} />
      <Kpi l="CA encore possible" v={"+ " + fCA(C.caLibre)} s={<>en remplissant l'atelier à {R.tgt} % · <button type="button" onClick={() => setTab("charge")} style={{ ...linkBtn(), minHeight: "var(--e-tap, 24px)", margin: "-8px 0" }}>voir la charge</button></>} />
    </div>
    <div style={{ display: "grid", gap: 12, alignItems: "start", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,560px),1fr))" }}>
      <section style={card()} aria-label={"Le pipe " + year + " par gamme"}><h2 style={h3()}>Le pipe {year}, par gamme</h2>
        <div style={sub()}>« Au planning » vient du site (PJ dont la production tombe en {year}) ; « À signer » se règle ici</div>
        {phone ? <ul aria-label={"Le pipe " + year + " par gamme"} style={phList}>{E.mod.map((m, k) => { const n = C.sched[k], u = C.uns[k]; return <PhRow key={m.id} left={<Plate m={m} i={k} />} right={n + u ? <b style={{ fontWeight: 600 }}>{fCA((n + u) * m.p)}</b> : <span style={{ color: T.ink500 }}>—</span>} sub={(n || 0) + " au planning · " + nf(m.h) + " h / machine · " + fCA(m.p) + " / machine"}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6, fontSize: FZ.xs, color: T.ink700 }}>À signer <Stepper label={"À signer en " + m.n} value={u} onChange={v => setY({ pipe: { [m.id]: v } })} /></div></PhRow>; })}
            <PhRow left={<b style={{ fontWeight: 600 }}>Total</b>} right={<b style={{ fontWeight: 600 }}>{fCA(caTot)}</b>} sub={C.nS + " au planning · " + C.nU + " à signer"} /></ul>
        : <div style={{ overflowX: "auto", marginTop: 8 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["Gamme", "Au planning", "À signer", "h / machine", "Prix / machine", "CA"].map((h, i) => <th key={h} scope="col" style={tableTh({ num: i !== 0 && i !== 2 })}>{h}</th>)}</tr></thead>
          <tbody>{E.mod.map((m, k) => { const n = C.sched[k], u = C.uns[k]; return <tr key={m.id}><td style={td()}><Plate m={m} i={k} /></td><td style={td(true, { color: n ? T.ink900 : T.ink500 })}>{n || "—"}</td>
            <td style={td()}><Stepper label={"À signer en " + m.n} value={u} onChange={v => setY({ pipe: { [m.id]: v } })} /></td>
            <td style={td(true, { color: T.ink500 })}>{nf(m.h)} h</td><td style={td(true, { color: T.ink500 })}>{fCA(m.p)}</td><td style={td(true)}>{n + u ? fCA((n + u) * m.p) : <span style={{ color: T.ink500 }}>—</span>}</td></tr>; })}
            <tr><td style={td(false, { fontWeight: 600, borderBottom: "none" })}>Total</td><td style={td(true, { fontWeight: 600, borderBottom: "none" })}>{C.nS}</td><td style={td(false, { fontWeight: 600, borderBottom: "none", paddingLeft: 40 })}>{C.nU}</td><td style={td(false, { borderBottom: "none" })} /><td style={td(false, { borderBottom: "none" })} /><td style={td(true, { fontWeight: 600, borderBottom: "none" })}>{fCA(caTot)}</td></tr></tbody></table></div>}
        <How>Heures : moyenne des heures atelier du planning de la gamme · prix : part des jalons de Finance par machine, hors EPC. <button type="button" onClick={() => openHyp(2)} style={{ all: "unset", cursor: "pointer", color: T.ink900, textDecoration: "underline", position: "relative", padding: "12px 0" }}>Modifier un temps ou un prix</button> · <button type="button" onClick={() => openHyp(3)} style={{ all: "unset", cursor: "pointer", color: T.ink900, textDecoration: "underline", position: "relative", padding: "12px 0" }}>Machines du planning comptées</button></How></section>
    <section style={card()} aria-label="CA cumulé"><Gear what="machines comptées et pipe" onClick={() => openHyp(3)} /><h2 style={h3()}>CA cumulé sur l'année</h2><div style={sub()}>Le CA d'une machine compte au mois de son départ</div>
      <div style={{ height: 230, marginTop: 8 }}><ResponsiveContainer><LineChart data={cumul} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="m" {...ax} /><YAxis {...ax} width={56} domain={[0, Math.max(1, Math.round(pot * 1.08))]} tickFormatter={v => nf(v / 1000, 1) + " M€"} /><Tooltip {...tip()} formatter={(v, n) => [fCA(v), n]} />
        <ReferenceLine y={Math.round(pot)} stroke={T.emerald500} strokeDasharray="4 4" label={{ value: "possible " + fCA(pot), position: "insideTopRight", fill: T.emerald600, fontSize: 12 }} />
        <Line {...chartAnim()} dataKey="all" name="+ pipe à signer" stroke={C_PIPE()} strokeWidth={2} dot={false} /><Line {...chartAnim()} dataKey="sig" name="Au planning" stroke={C_SIG()} strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer></div>
      <Leg><Sw c={C_SIG()}>CA des machines au planning (au départ)</Sw><Sw c={C_PIPE()}>+ pipe à signer (réparti sur l'année)</Sw><Sw c={T.emerald500} line>CA possible avec l'atelier à {R.tgt} %</Sw></Leg></section>
    </div></div> : null}
    {tab === "charge" ? <div role="tabpanel" aria-label="Charge de l'atelier" className="enogia-page-in" style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,210px),1fr))" }}>
      <Kpi l="Charge avec le pipe" v={nf(C.pct) + " %"} tone={C.pct > 100 + R.tol ? T.red600 : undefined} s={nf(C.lS + C.lU) + " h sur " + nf(C.cap) + " h"} />
      <Kpi l={"Heures libres jusqu'à " + R.tgt + " %"} v={nf(Math.max(0, C.ref)) + " h"} tone={C.ref < 0 ? T.red600 : undefined} s={C.ref < 0 ? nf(-C.ref) + " h de trop" : pl(C.add) + " de plus possibles"} />
      <Kpi l="Mois le plus chargé" v={MOIS[worst] + " · " + nf(worstPct) + " %"} tone={worstPct > 100 + R.tol ? T.red600 : undefined} s={worstPct > 100 + R.tol ? "au-dessus de la tolérance (+" + R.tol + " %)" : worstPct > 100 ? "dans la tolérance (+" + R.tol + " %)" : "sous la capacité"} />
    </div>
    <div style={{ display: "grid", gap: 12, alignItems: "start", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,560px),1fr))" }}>
      <section style={card()} aria-label="Combien de machines je peux encore mettre"><h2 style={h3()}>Combien de machines je peux encore mettre</h2>
        <div style={sub()}>Place libre une fois le pipe fabriqué, jusqu'à la charge visée</div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10, flexWrap: "wrap" }}><span style={{ fontSize: FZ.xs, color: T.ink500 }}>Charge visée</span>
          <Segmented label="Charge visée" options={tgts.map(v => [v, v + " %"])} value={R.tgt} onChange={v => setR("tgt", v)} /></div>
        <div role="status" style={{ marginTop: 10, background: T.surfaceAlt, borderRadius: 8, padding: "10px 12px", fontSize: FZ.sm, color: C.ref > 0 ? T.ink900 : T.red600 }}>
          {C.ref > 0 ? (C.add ? <><b style={{ fontWeight: 600 }}>Mélange conseillé :</b> {mixTxt} → <b style={{ fontWeight: 600 }}>+ {fCA(C.caLibre)}</b> · {nf(C.ref)} h libres</> : <>{nf(C.ref)} h libres : pas assez pour une machine de plus</>)
            : <>Le pipe dépasse déjà {R.tgt} % de charge, de {nf(-C.ref)} h : pas de place libre</>}</div>
        {phone ? <ul aria-label="Si je ne prends que des…" style={phList}>{rest.map(({ m, k, n }) => <PhRow key={m.id} left={<span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Plate m={m} i={k} /><span style={{ fontSize: FZ.sm, color: T.ink700 }}>{n} machine{n > 1 ? "s" : ""}</span></span>} right={"+\u00a0" + fCA(n * m.p)} sub={"CA " + year + " : " + fCA(caTot + n * m.p)} />)}</ul>
        : <div style={{ overflowX: "auto", marginTop: 8 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["Si je ne prends que des…", "Machines", "", "CA en plus", "CA " + year].map((h, i) => <th key={i} scope="col" style={tableTh({ num: i === 1 || i > 2 })}>{h}</th>)}</tr></thead>
          <tbody>{rest.map(({ m, k, n }) => <tr key={m.id}><td style={td()}><Plate m={m} i={k} /></td><td style={td(true)}>{n}</td>
            <td style={td(false, { width: "28%" })}><div aria-hidden="true" style={{ height: 8, borderRadius: 2, width: (n / restMax) * 100 + "%", background: C_FREE_INK() }} /></td>
            <td style={td(true, { whiteSpace: "nowrap" })}>{"+\u00a0" + fCA(n * m.p)}</td><td style={td(true, { fontWeight: 600 })}>{fCA(caTot + n * m.p)}</td></tr>)}</tbody></table></div>}
        <How>Heures libres = capacité × {R.tgt} % − (planning + pipe) ; un seul modèle à la fois, temps de la gamme en milieu d'année. Le mélange place d'abord les plus grosses machines, puis comble avec des plus petites.</How></section>
      <section style={card()} aria-label="Charge de l'atelier mois par mois"><h2 style={h3()}>Charge de l'atelier, mois par mois</h2><div style={sub()}>Heures à fabriquer face à la capacité ; le pipe à signer et la place libre sont répartis sur l'année</div>
        <div style={{ height: 300, marginTop: 10 }}><ResponsiveContainer><ComposedChart data={month} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="m" {...ax} /><YAxis {...ax} width={44} /><Tooltip {...tip()} formatter={(v, n) => [nf(v) + " h", n]} />
          <Bar {...chartAnim()} dataKey="s" name="Au planning" stackId="a" fill={C_SIG()} /><Bar {...chartAnim()} dataKey="u" name="À signer" stackId="a" fill={C_PIPE()}>{month.map((d, i) => <Cell key={i} fill={d.over ? T.red500 : C_PIPE()} />)}</Bar>
          <Bar {...chartAnim()} dataKey="l" name="Place libre" stackId="a" fill={C_FREE()} stroke={C_FREE_INK()} strokeDasharray="3 3" />
          <Line {...chartAnim()} dataKey="cap" name="Capacité" stroke={T.ink900} strokeWidth={1.5} dot={false} /></ComposedChart></ResponsiveContainer></div>
        <Leg><Sw c={C_SIG()}>Au planning</Sw><Sw c={C_PIPE()}>Pipe à signer</Sw><Sw c={C_FREE_INK()}>Place libre</Sw><Sw c={T.red500}>Mois au-dessus de la capacité</Sw><Sw c={T.ink900} line solid>Capacité</Sw></Leg>
        <How>Capacité du mois = effectif × {R.hw} h × {R.wy} semaines ÷ 12 + appoint {R.extra} h/sem.</How></section>
    </div>
    <div style={{ display: "grid", gap: 12, alignItems: "start", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,480px),1fr))" }}>
      <section style={card()} aria-label="Leviers"><h2 style={h3()}>Ce que rapporte un levier</h2><div style={sub()}>Machines en plus sur l'année au mix actuel, et le CA qu'elles représentent</div>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 8 }}><thead><tr>{["Levier", "Machines en plus", "CA en plus"].map((h, i) => <th key={h} scope="col" style={tableTh({ num: i > 0 })}>{h}</th>)}</tr></thead>
          <tbody>{levers.map(x => <tr key={x.l}><td style={td()}>{x.l}</td><td style={td(true)}>+{nf(x.dm, 1)}</td><td style={td(true, { color: T.emerald600, fontWeight: 600, whiteSpace: "nowrap" })}>{"+\u00a0" + fCA(x.ca)}</td></tr>)}</tbody></table>
        <How>Machines fabricables = capacité de chaque mois ÷ temps moyen d'une machine au mix de l'année ; CA = machines en plus × prix moyen ({fCA(C.avgP)}).</How></section>
      <section style={card()} aria-label="Machines fabricables par mois"><Gear what="atelier" onClick={() => openHyp(1)} /><h2 style={h3()}>Machines fabricables par mois</h2><div style={sub()}>Capacité du mois ÷ temps moyen d'une machine ; effectif sous chaque mois</div>
        <div style={{ height: 210, marginTop: 8 }}><ResponsiveContainer><BarChart data={month} margin={{ top: 18, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} />
          <XAxis dataKey="m" {...ax} interval={0} height={36} tick={({ x, y, payload, index }) => <g transform={`translate(${x},${y})`}><text dy={12} textAnchor="middle" fontSize={12} fill={T.ink500}>{payload.value}</text><text dy={26} textAnchor="middle" fontSize={12} fill={T.ink900}>{C.heads[index]} p.</text></g>} />
          <YAxis {...ax} width={30} /><Tooltip {...tip()} formatter={v => [nf(v, 2), "Machines"]} /><Bar {...chartAnim()} dataKey="mach" fill={T.emerald500}><LabelList dataKey="mach" position="top" formatter={v => nf(v, 1)} style={{ fontSize: 12, fill: T.ink700 }} /></Bar></BarChart></ResponsiveContainer></div>
        <Leg><span>Total sur l'année : <b style={{ fontWeight: 600 }}>{nf(C.machYear, 1)} machines</b> au mix de l'année</span></Leg></section>
    </div></div> : null}
    {tab === "det" ? <div role="tabpanel" aria-label="Détails" className="enogia-page-in" style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
    <div style={{ display: "grid", gap: 12, alignItems: "start", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,480px),1fr))" }}>
      <section style={card()} aria-label="Ressources et capacité"><Gear what="atelier" onClick={() => openHyp(1)} /><h2 style={h3()}>Ressources et capacité par mois</h2>
        <div style={{ height: 230, marginTop: 8 }}><ResponsiveContainer><ComposedChart data={month} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="m" {...ax} />
          <YAxis yAxisId="h" {...ax} width={48} tickFormatter={v => nf(v) + " h"} /><YAxis yAxisId="p" orientation="right" {...ax} width={28} allowDecimals={false} domain={[0, "dataMax + 2"]} /><Tooltip {...tip()} formatter={(v, n) => [n === "Effectif" ? v + " pers." : nf(v) + " h", n]} />
          <Bar {...chartAnim()} yAxisId="h" dataKey="cap" name="Capacité" fill={T.dvSeq2} /><Line {...chartAnim()} yAxisId="p" dataKey="heads" name="Effectif" stroke={T.ink900} strokeWidth={2} dot={{ r: 3, fill: T.ink900 }} /></ComposedChart></ResponsiveContainer></div>
        <Leg><Sw c={T.dvSeq2}>Capacité (h, axe gauche)</Sw><Sw c={T.ink900}>Effectif (personnes, axe droit)</Sw></Leg>
        <How>Effectif : {R.startS === "fix" ? "fixé" : "auto (capacité hebdomadaire du planificateur ÷ " + R.hw + " h)"}{R.hireN ? " ; +" + R.hireN + " en " + MOIS[(R.hireM || 1) - 1] : ""}. Semaines : {R.wyS === "fix" ? "fixées" : "auto (jours ouvrés hors fermetures ÷ 5)"}.</How></section>
      <section style={card()} aria-label="Coût d'un jour d'arrêt"><Gear what="surfaces et BFR" onClick={() => openHyp(4)} /><h2 style={h3()}>Coût d'un jour d'arrêt</h2>
        {phone ? <ul aria-label="Coût d'un jour d'arrêt" style={phList}>{stops.map((x, k) => <PhRow key={x.id} left={<Plate m={E.mod[k]} i={k} />} right={<span style={{ color: T.red600 }}>{fE(x.day) + " / jour"}</span>} sub={x.s + " m² · BFR immobilisé " + fE(x.bfr)} />)}</ul>
        : <div style={{ overflowX: "auto", marginTop: 6 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["Gamme", "Surface", "BFR immobilisé", "CA perdu par jour (atelier plein)"].map((h, i) => <th key={h} scope="col" style={tableTh({ num: i === 1 || i === 2 })}>{h}</th>)}</tr></thead>
          <tbody>{stops.map((x, k) => <tr key={x.id}><td style={td()}><Plate m={E.mod[k]} i={k} /></td><td style={td(true)}>{x.s} m²</td><td style={td(true)}>{fE(x.bfr)}</td>
            <td style={td()}><div style={{ display: "flex", gap: 8, alignItems: "center" }}><div style={{ flex: 1, background: T.surfaceAlt, borderRadius: 4, height: 14 }}><div style={{ width: (x.day / stopMax) * 100 + "%", height: "100%", background: T.red500, borderRadius: 4 }} /></div><span style={{ width: 64, textAlign: "right", fontSize: FZ.xs }}>{fE(x.day)}</span></div></td></tr>)}</tbody></table></div>}
        <How>CA perdu = surface × CA d'un atelier plein en {big.n} ÷ {R.surf} m² de production ÷ jours ouvrés ; BFR = prix × {R.share} % (part du coût).</How></section>
    </div>
    <div style={{ display: "grid", gap: 12, alignItems: "start", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,480px),1fr))" }}>
    <section style={card()} aria-label="Temps de fabrication par gamme"><Gear what="temps et prix par modèle" onClick={() => openHyp(2)} /><h2 style={h3()}>Temps de fabrication par gamme, mois par mois</h2>
      <div style={sub()}>Gain de temps visé {nf(R.gain)} % en décembre, réparti de janvier à décembre · cliquez sur la légende pour masquer une gamme</div>
      <div style={{ height: 240, marginTop: 8 }}><ResponsiveContainer><BarChart data={month} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="m" {...ax} /><YAxis {...ax} width={48} tickFormatter={v => nf(v) + " h"} /><Tooltip {...tip()} formatter={(v, n) => [nf(v) + " h", n]} />
        {E.mod.map((m, k) => (hid[m.id] ? null : <Bar {...chartAnim()} key={m.id} dataKey={"t" + m.id} name={m.n} fill={modColor(k)} />))}</BarChart></ResponsiveContainer></div>
      <div role="group" aria-label="Gammes affichées" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>{E.mod.map((m, k) => <button key={m.id} type="button" aria-pressed={!hid[m.id]} onClick={() => setHid(o => ({ ...o, [m.id]: !o[m.id] }))}
        style={{ border: "none", background: "transparent", fontFamily: T.font, fontSize: FZ.xs, color: T.ink700, display: "inline-flex", gap: 6, alignItems: "center", cursor: "pointer", minHeight: 24, opacity: hid[m.id] ? 0.45 : 1, textDecoration: hid[m.id] ? "line-through" : "none" }}>
        <i aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 3, background: modColor(k) }} />{m.n} · {nf(m.h)} → {nf(m.h * C.f(11))} h</button>)}</div></section>
    <section style={card()} aria-label="Charge par gamme"><h2 style={h3()}>Charge par gamme, mois par mois</h2>
      <div style={{ height: 230, marginTop: 8 }}><ResponsiveContainer><ComposedChart data={month} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="m" {...ax} /><YAxis {...ax} width={44} /><Tooltip {...tip()} formatter={(v, n) => [nf(v) + " h", n]} />
        {E.mod.map((m, k) => <Bar {...chartAnim()} key={m.id} dataKey={m.id} name={m.n} stackId="m" fill={modColor(k)} />)}<Line {...chartAnim()} dataKey="cap" name="Capacité" stroke={T.ink900} strokeWidth={1.5} dot={false} /></ComposedChart></ResponsiveContainer></div>
      <Leg>{E.mod.map((m, k) => <Sw key={m.id} c={modColor(k)}>{m.n}</Sw>)}<Sw c={T.ink900} line solid>Capacité</Sw></Leg></section>
    </div>
    <section style={card()} aria-label="Détail mois par mois"><Gear what="atelier" onClick={() => openHyp(1)} /><h2 style={h3()}>Détail mois par mois</h2>
      {phone ? <ul aria-label="Détail mois par mois" style={phList}>{(() => { let c = 0; return C.capM.map((cap, i) => { c += C.mach[i]; const p = ((C.loadS[i] + C.loadU[i]) / cap) * 100;
        return <PhRow key={i} left={<span style={{ fontSize: FZ.sm, color: T.ink900, fontWeight: 500 }}>{MOIS[i]} <span style={{ color: T.ink500, fontWeight: 400 }}>· {C.heads[i]} pers.</span></span>} right={<span style={{ color: p > 100 ? T.red600 : T.ink900, fontWeight: 600 }}>{nf(p)} %</span>}
          sub={"capacité " + nf(cap) + " h · planning " + nf(C.loadS[i]) + " h · à signer " + nf(C.loadU[i]) + " h · " + nf(C.mach[i], 1) + " fabricables (cumul " + nf(c, 1) + ")"} />; }); })()}</ul>
      : <div style={{ overflowX: "auto", marginTop: 6 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["Mois", "Effectif", "Capacité", "Au planning", "À signer", "Charge", "h / machine", "Fabricables", "Cumul"].map((h, i) => <th key={h} scope="col" style={tableTh({ num: i > 0 })}>{h}</th>)}</tr></thead>
        <tbody>{(() => { let c = 0; return C.capM.map((cap, i) => { c += C.mach[i]; const p = ((C.loadS[i] + C.loadU[i]) / cap) * 100; return <tr key={i}><td style={td()}>{MOIS[i]}</td><td style={td(true)}>{C.heads[i]}</td><td style={td(true)}>{nf(cap)} h</td><td style={td(true)}>{nf(C.loadS[i])} h</td><td style={td(true)}>{nf(C.loadU[i])} h</td>
          <td style={td(true, { color: p > 100 ? T.red600 : p > R.tgt ? T.amber600 : T.ink900 })}>{nf(p)} %</td><td style={td(true)}>{nf(C.hm(i))}</td><td style={td(true)}>{nf(C.mach[i], 1)}</td><td style={td(true, { fontWeight: 600 })}>{nf(c, 1)}</td></tr>; }); })()}</tbody></table></div>}</section>
    <section style={card()} aria-label="Machines reprises du planning"><Gear what="machines comptées et pipe" onClick={() => openHyp(3)} />
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}><h2 style={h3()}>Machines reprises du planning</h2><Src s="auto" /></div>
      <div style={{ ...sub(), margin: "4px 0 8px" }}>PJ dont la production tombe en {year} ; gamme du planning, prix de Finance</div>
      <PjTable machines={machines} E={E} onOpenPj={onOpenPj} phone={phone} /></section>
    </div> : null}
    {hyp ? createPortal(<div role="dialog" aria-modal="true" aria-label={"Hypothèses " + year} onKeyDown={e => { if (e.key === "Escape") setHyp(0); }} onMouseDown={e => { if (e.target === e.currentTarget) setHyp(0); }}
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(14,23,38,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: "3dvh 12px" }}>
      <div id="cap-hyp" style={{ width: "min(760px,100%)", maxHeight: "94dvh", display: "flex", flexDirection: "column", ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowCard, padding: "16px 20px", color: T.ink900, fontFamily: T.font }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}><h2 style={h3()}>Hypothèses {year}</h2><span style={{ flex: 1 }} />
          <button type="button" onClick={() => setHyp(0)} aria-label="Fermer les hypothèses" style={{ ...btn("ghost", "sm"), minWidth: 32 }}><NavIcon name="close" size={16} /></button></div>
        <div style={sub()}>Tout se saisit ici. « Auto » = repris du site ; une valeur tapée devient « Fixé »</div>
        <div ref={hypRef} data-no-spring style={{ overflowY: "auto", minHeight: 0, flex: 1, margin: "0 -20px", padding: "0 20px", borderBottom: "1px solid " + T.line }}>
        <Step n={1} on={hyp === 1} t="L'atelier"><table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
          {rowR("Effectif en janvier", "start", "pers.", R.startS === "fix" ? "fix" : "auto", "Auto : capacité hebdomadaire du planificateur ÷ durée hebdomadaire (" + autoR.start + ")")}
          {rowR("Semaines travaillées", "wy", "sem", R.wyS === "fix" ? "fix" : "auto", "Auto : jours ouvrés de " + year + " hors fermetures de l'atelier (" + autoR.wy + ")")}
          {rowR("Durée hebdomadaire", "hw", "h")}{rowR("Cible de remplissage", "tgt", "%")}{rowR("Dépassement toléré", "tol", "%")}{rowR("Appoint chef d'équipe", "extra", "h/sem")}{rowR("Mois de l'embauche (1 à 12, 0 = aucune)", "hireM", "mois")}{rowR("Personnes embauchées", "hireN", "pers.")}{rowR("Gain de temps visé en décembre", "gain", "%")}
        </tbody></table></Step>
        <Step n={2} on={hyp === 2} t="Temps et prix par gamme">
          {E.mod.map((m, k) => <div key={m.id} style={{ padding: "10px 0", borderBottom: "1px solid " + T.line }}><Plate m={m} i={k} />
            <div style={{ display: "grid", gridTemplateColumns: phone ? "auto minmax(0,1fr)" : "auto auto auto", gap: "6px 10px", alignItems: "center", justifyContent: "start", marginTop: 6 }}>{/* v853 : au téléphone, la source passe sous la valeur */}
              <span style={{ fontSize: FZ.sm, minWidth: 54 }}>Heures</span><Num label={"Heures " + m.n} value={m.h} unit="h" ro={m.hs === "auto"} onCommit={v => setMod(m.id, { hs: "fix", h: v })} /><span style={{ gridColumn: phone ? 2 : undefined }}><Toggle label={"Heures " + m.n + " : source"} value={m.hs} onChange={v => setMod(m.id, { hs: v, h: m.h })} /></span>
              <span style={{ fontSize: FZ.sm }}>Prix</span><Num label={"Prix " + m.n} value={m.p} unit="k€" ro={m.ps === "auto"} onCommit={v => setMod(m.id, { ps: "fix", p: v })} /><span style={{ gridColumn: phone ? 2 : undefined }}><Toggle label={"Prix " + m.n + " : source"} value={m.ps} onChange={v => setMod(m.id, { ps: v, p: m.p })} /></span>
            </div><div style={{ fontSize: 12, color: T.ink500, marginTop: 4 }}>auto : {nf(m.ha)} h ({m.hn} PJ) · {fCA(m.pa)} ({m.pn} PJ)</div></div>)}
          <How>Auto : heures = moyenne des heures atelier du planning des PJ de cette gamme ; prix = part des jalons de Finance qui revient à chaque machine, hors EPC (sinon valeur de départ).</How></Step>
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
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 14 }}>
          <button type="button" onClick={resetAuto} style={btn("sec", "sm")}>Tout remettre en auto</button>
          <button type="button" onClick={() => setHyp(0)} style={btn("pri", "sm")}>Fermer</button></div>
      </div></div>, document.body) : null}

  </div>;
}
export default KpiCapacite;
export { CAP_MODELS };
