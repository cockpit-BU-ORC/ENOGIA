// v602 (maquette v604 « A · Le fil de l'année » validée : « rendons ça plus pro afin de montrer aux utilisateurs, CODIR et même client
// l'avancée ; export PDF ; drapeau du pays du projet ») : le Gantt de présentation — l'année entière, une machine = un fil de son
// arrivée à son départ, trois dates écrites (arrivée, début des tests, départ), drapeau du pays.
// v604 (maquettes v605 → v609 validées : « sans la charge, le départ comme la date d'arrivée, enlève le décompte en haut ; barres plus
// épaisses ; les couleurs qu'on utilise dans le calendrier ») : plus de charge ni de chiffres en tête, date de départ écrite sur le fil
// comme celle d'arrivée, barres de 12 px aux couleurs des étapes du calendrier (production marine, tests or), repères arrivée / tests / départ
// aux couleurs du calendrier ; la gamme est écrite sous le client.
// Pas de dérive ni de nom d'étape : ces détails restent dans la vue détaillée, la Liste et la fiche d'un PJ.
import React, { useMemo, useState } from "react";
import { T, FZ, FZF, mixHex, stageSoft } from "../theme";
import { getPjMeta, CountryFlag, PjPlate, today } from "../pjMeta";
import { Segmented, Btn, NavIcon } from "./SharedUI";
import { PjDialog } from "./RowDetail";

const MOS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const LAB_W = 248, ROW_H = 58, BAR_H = 12;
const D = v => { if (!v) return null; const d = new Date(v); return isNaN(d) ? null : d; };
const fd = (d, y) => { if (!d) return "—"; const s = String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0"); return y >= 0 && d.getFullYear() !== y ? s + "/" + String(d.getFullYear()).slice(2) : s; };
const day0 = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } return null; };
// Couleurs du calendrier (étapes) ; l'arrivée bleu clair est foncée en clair pour rester visible en anneau sur la carte
const colors = () => { const S = stageSoft(); return { prod: S.production.solid, tests: S.tests.solid, dep: S.depart.solid, arr: T.mode === "dark" ? S.arrivee.solid : mixHex(S.arrivee.solid, S.arrivee.ink, .45) }; };

// Lignes de l'année : machines présentes à l'atelier pendant l'année (arrivée ou départ dans l'année, ou à cheval)
export function yearRows(data, year) {
  const S = new Date(year, 0, 1), E = new Date(year + 1, 0, 1);
  return (data || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE" && !/X{2,}/i.test(r.pj)).map(r => {
    const a = D(r.arrivee), t = D(r.tests), d = D(r.depart);
    return { r, a, t, d };
  }).filter(x => (x.a || x.d) && (x.a || x.d) < E && (x.d || x.a) >= S)
    .sort((x, y) => ((x.d || x.a) - (y.d || y.a)) || String(x.r.pj).localeCompare(String(y.r.pj)));
}

function YearRow({ x, year, S, SPAN, anon, onOpen }) {
  const { r, a, t, d } = x, meta = getPjMeta(r.pj, r), C = colors();
  const pos = v => Math.max(0, Math.min(100, (v - S) / 864e5 / SPAN * 100));
  const E = new Date(year + 1, 0, 1), now = day0(today), gone = d && d < now;
  const pa = a ? pos(a) : 0, pt = t ? pos(t) : null, pd = d ? pos(d) : 100;
  const inA = a && a >= S, inD = d && d < E, inT = t && t >= S && t < E;
  const name = anon ? (meta.pays || r.gamme || "") : (meta.nomProjet || "");
  const close = inA && inD && pd - pa < 12; // arrivée et départ trop proches : la date de départ passe à droite de son losange
  const dl = { position: "absolute", fontSize: FZ.xs, color: T.ink500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", lineHeight: 1 };
  const bar = { position: "absolute", top: "50%", height: BAR_H, marginTop: -BAR_H / 2, borderRadius: 3 };
  const ring = "0 0 0 2px " + T.card;
  return <button type="button" className="e-gy-row e-hov" onClick={() => onOpen(r.pj)} aria-label={`${r.pj}${name ? " · " + name : ""} : arrivée ${fd(a, year)}, tests ${fd(t, year)}, départ ${fd(d, year)}`}
    style={{ all: "unset", position: "relative", display: "grid", gridTemplateColumns: LAB_W + "px minmax(0,1fr)", height: ROW_H, alignItems: "center", cursor: "pointer", opacity: gone ? .5 : 1, width: "100%", boxSizing: "border-box", borderRadius: 8 }}>
    <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, paddingRight: 14 }}>
      <PjPlate pj={r.pj} etat={r.etat} />
      <CountryFlag pays={meta.pays} size={14} />
      <span style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: FZ.sm, color: T.ink900, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name || r.gamme}</span>
        <span style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 500 }}>{r.gamme}</span>
      </span>
    </span>
    <span style={{ position: "relative", height: "100%", display: "block" }}>
      {pt != null && pt > pa && <span style={{ ...bar, left: pa + "%", width: (pt - pa) + "%", background: C.prod }} />}
      <span style={{ ...bar, left: (pt != null ? pt : pa) + "%", width: Math.max(0, pd - (pt != null ? pt : pa)) + "%", background: pt != null ? C.tests : C.prod }} />
      {inA && <><span aria-hidden="true" style={{ position: "absolute", top: "50%", left: pa + "%", width: 16, height: 16, margin: "-8px 0 0 -8px", borderRadius: 999, background: T.card, border: "3.5px solid " + C.arr, boxSizing: "border-box", boxShadow: ring, zIndex: 2 }} />
        <span style={{ ...dl, left: pa + "%", top: 4, transform: pa > 92 ? "translateX(-100%)" : "none" }}>{fd(a, year)}</span></>}
      {!inA && a && <span style={{ ...dl, left: 0, top: 4 }}>← {fd(a, year)}</span>}
      {inT && <><span aria-hidden="true" style={{ position: "absolute", top: "50%", left: pt + "%", width: 14, height: 14, margin: "-7px 0 0 -7px", borderRadius: 999, background: C.tests, border: "2px solid " + T.card, boxSizing: "border-box", zIndex: 2 }} />
        <span style={{ ...dl, left: pt + "%", bottom: 3, transform: "translateX(-50%)" }}>tests {fd(t, year)}</span></>}
      {inD && <><span aria-hidden="true" style={{ position: "absolute", top: "50%", left: pd + "%", width: 17, height: 17, margin: "-8.5px 0 0 -8.5px", transform: "rotate(45deg)", borderRadius: 3, background: gone ? C.dep : T.card, border: "3px solid " + C.dep, boxSizing: "border-box", boxShadow: ring, zIndex: 2 }} />
        <span style={{ ...dl, left: pd + "%", top: 4, ...(close ? { marginLeft: 12 } : { transform: "translateX(-100%)", marginLeft: -12 }) }}>{fd(d, year)}</span></>}
      {d && !inD && <span style={{ ...dl, right: 0, ...(inA && pa > 78 ? { bottom: 3 } : { top: 4 }) }}>{fd(d, year)} →</span>}
    </span>
  </button>;
}

function Legend() {
  const C = colors(), it = { display: "inline-flex", alignItems: "center", gap: 6 };
  return <div style={{ display: "flex", gap: "6px 18px", flexWrap: "wrap", alignItems: "center", fontSize: FZ.xs, color: T.ink700, marginTop: 14 }}>
    <span style={it}><span aria-hidden="true" style={{ width: 24, height: 10, borderRadius: 3, background: C.prod }} />Production</span>
    <span style={it}><span aria-hidden="true" style={{ width: 24, height: 10, borderRadius: 3, background: C.tests }} />Tests et finition</span>
    <span style={{ width: 1, height: 14, background: T.line }} />
    <span style={it}><span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 999, border: "3px solid " + C.arr, boxSizing: "border-box" }} />Arrivée</span>
    <span style={it}><span aria-hidden="true" style={{ width: 11, height: 11, borderRadius: 999, background: C.tests }} />Début des tests</span>
    <span style={it}><span aria-hidden="true" style={{ width: 10, height: 10, transform: "rotate(45deg)", background: C.dep }} />Partie</span>
    <span style={it}><span aria-hidden="true" style={{ width: 10, height: 10, transform: "rotate(45deg)", border: "2.5px solid " + C.dep, boxSizing: "border-box" }} />Départ prévu</span>
    <span style={it}><span aria-hidden="true" style={{ width: 2, height: 13, background: T.redFill }} />Aujourd'hui</span>
  </div>;
}

function printYear(year) {
  const st = document.createElement("style"); st.id = "e-gy-page";
  st.textContent = "@page{size:A4 landscape;margin:9mm}";
  document.head.appendChild(st); document.body.classList.add("e-print-gy");
  const t0 = document.title; document.title = "ENOGIA - Planning des machines ORC " + year;
  const done = () => { document.body.classList.remove("e-print-gy"); st.remove(); document.title = t0; window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
  setTimeout(() => { if (document.body.classList.contains("e-print-gy")) done(); }, 1500);
}

export function GanttYear({ data, df, onDetail, onOps, ...rest }) {
  const now = day0(today);
  const years = useMemo(() => { const s = new Set([now.getFullYear()]); (data || []).forEach(r => [r.arrivee, r.depart].forEach(v => { const d = D(v); if (d) s.add(d.getFullYear()); })); return [...s].sort(); }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  const [year, setYear] = useState(now.getFullYear());
  const [anon, setAnon] = useState(() => ls("enogia_gy_anon") === "1");
  const [sel, setSel] = useState(null);
  const setAnonP = v => { setAnon(v); ls("enogia_gy_anon", v ? "1" : "0"); };
  const S = new Date(year, 0, 1), E = new Date(year + 1, 0, 1), SPAN = (E - S) / 864e5;
  const rows = useMemo(() => yearRows(data, year), [data, year]);
  const isNow = now >= S && now < E, tx = (now - S) / 864e5 / SPAN * 100, curM = isNow ? now.getMonth() : -1;
  const iY = years.indexOf(year);
  const yBtn = (dir, lab) => { const y = years[iY + dir]; return <Btn size="sm" aria-label={lab} disabled={y == null} title={y == null ? "Pas de machine sur cette année" : lab} onClick={() => y != null && setYear(y)} style={{ minWidth: 32, padding: "0 8px" }}><NavIcon name={dir < 0 ? "caretLeft" : "caretRight"} size={14} /></Btn>; };
  return <div className="e-gy enogia-view-in" style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "22px 26px 24px", fontFamily: T.font, minWidth: 0 }}>
    <div className="e-gy-noprint e-tb" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
      {yBtn(-1, "Année précédente")}{yBtn(1, "Année suivante")}
      <Segmented label="Noms des clients" value={anon ? "anon" : "noms"} onChange={v => setAnonP(v === "anon")} options={[["noms", "Noms des clients"], ["anon", "Pays seulement"]]} />
      <span style={{ flex: 1 }} />
      <Btn size="sm" onClick={() => printYear(year)}><NavIcon name="printer" size={14} />Exporter en PDF</Btn>
      {onOps && <Btn size="sm" onClick={onOps}>Gantt de production</Btn>}{/* v657 */}
      {onDetail && <Btn size="sm" onClick={onDetail}>Vue détaillée</Btn>}
    </div>
    <div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 500 }}>ENOGIA · BU ORC · planning des machines</div>
    <div style={{ fontFamily: T.fontDisplay, fontSize: 56, fontWeight: 400, lineHeight: 1, color: T.ink900, marginTop: 4 }}>{year}</div>
    <div style={{ fontSize: FZ.sm, color: T.ink500, marginTop: 8 }}>Chaque machine de son arrivée à son départ{isNow ? " · état au " + fd(now, -1) + "/" + now.getFullYear() : ""}</div>
    <div style={{ display: "grid", gridTemplateColumns: LAB_W + "px minmax(0,1fr)", marginTop: 18 }}>
      <div />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(12,minmax(0,1fr))", borderBottom: "2px solid " + T.ink900 }}>
        {MOS.map((m, i) => <div key={m} style={{ padding: "6px 8px", fontFamily: T.fontDisplay, fontSize: FZF.md, color: i === curM ? T.ink900 : T.ink500, fontWeight: i === curM ? 600 : 400, borderLeft: (i % 3 ? 1 : 2) + "px solid " + (i % 3 ? T.line : T.ink700), background: i === curM ? T.amber100 : "transparent" }}>{m}{i % 3 === 0 && <span style={{ fontFamily: T.font, fontSize: FZ.xs, color: T.ink500, marginLeft: 6 }}>T{i / 3 + 1}</span>}</div>)}
      </div>
    </div>
    <div style={{ position: "relative" }}>
      <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: LAB_W, right: 0, display: "grid", gridTemplateColumns: "repeat(12,minmax(0,1fr))", pointerEvents: "none" }}>
        {MOS.map((m, i) => <div key={m} style={{ borderLeft: (i % 3 ? 1 : 2) + "px solid " + (i % 3 ? T.line : T.ink300), opacity: i % 3 ? .6 : .5, background: i === curM ? mixHex(T.amber100, T.card, .35) : "transparent" }} />)}
        {isNow && <span style={{ position: "absolute", top: 0, bottom: 0, left: tx + "%", width: 2, marginLeft: -1, background: T.redFill, zIndex: 3 }} />}
      </div>
      {rows.length ? rows.map(x => <YearRow key={x.r.pj} x={x} year={year} S={S} SPAN={SPAN} anon={anon} onOpen={setSel} />)
        : <div style={{ padding: "40px 0", textAlign: "center", color: T.ink500, fontSize: FZ.sm }}>Aucune machine sur {year}</div>}
    </div>
    <Legend />
    <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 8 }}>Dates du planning publié</div>
    {sel && <PjDialog pj={sel} data={data} df={df} onClose={() => setSel(null)} {...rest} />}
  </div>;
}
