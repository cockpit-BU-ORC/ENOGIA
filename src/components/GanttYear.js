// v602 (maquette v604 « A · Le fil de l'année » validée : « rendons ça plus pro afin de montrer aux utilisateurs, CODIR et même client
// l'avancée et comment ENOGIA est chargé ; export PDF ; couleurs en fonction de la gamme ; drapeau du pays du projet ») :
// le Gantt de présentation — l'année entière, une machine = un fil de son arrivée à son départ, trois dates écrites
// (arrivée, début des tests, départ), couleur de la gamme, drapeau du pays, charge de l'atelier par mois au-dessus.
// Pas de dérive ni de nom d'étape : ces détails restent dans la vue détaillée, la Liste et la fiche d'un PJ.
import React, { useMemo, useState } from "react";
import { T, FZ, FZF, mixHex } from "../theme";
import { getPjMeta, CountryFlag, GAMME_COLORS, PjPlate, contrastRatio, today } from "../pjMeta";
import { Segmented, Btn, NavIcon } from "./SharedUI";
import { PjDialog } from "./RowDetail";

const MOS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const LAB_W = 248, END_W = 96, ROW_H = 50; // END_W : colonne du départ, toujours au même endroit
const D = v => { if (!v) return null; const d = new Date(v); return isNaN(d) ? null : d; };
const fd = (d, y) => { if (!d) return "—"; const s = String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0"); return y >= 0 && d.getFullYear() !== y ? s + "/" + String(d.getFullYear()).slice(2) : s; };
const day0 = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } return null; };
// Couleur de gamme lisible sur la carte (les tons clairs de la palette sont foncés jusqu'à 3:1)
export const gammeInk = g => { let c = GAMME_COLORS[g] || T.ink500; for (let t = 0; t <= 1.001 && contrastRatio(c, T.card) < 3; t += .1) c = mixHex(GAMME_COLORS[g] || T.ink500, T.ink900, t); return c; };

// Lignes de l'année : machines présentes à l'atelier pendant l'année (arrivée ou départ dans l'année, ou à cheval)
export function yearRows(data, year) {
  const S = new Date(year, 0, 1), E = new Date(year + 1, 0, 1);
  return (data || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE" && !/X{2,}/i.test(r.pj)).map(r => {
    const a = D(r.arrivee), t = D(r.tests), d = D(r.depart);
    return { r, a, t, d };
  }).filter(x => (x.a || x.d) && (x.a || x.d) < E && (x.d || x.a) >= S)
    .sort((x, y) => ((x.d || x.a) - (y.d || y.a)) || String(x.r.pj).localeCompare(String(y.r.pj)));
}
// Charge : nombre de machines à l'atelier chaque mois (entre l'arrivée et le départ, au moins un jour du mois), par gamme
export function monthLoad(rows, year) {
  return MOS.map((m, i) => {
    const s = new Date(year, i, 1), e = new Date(year, i + 1, 1), by = {};
    rows.forEach(({ r, a, d }) => { if ((a || d) < e && (d || a) >= s) by[r.gamme || "?"] = (by[r.gamme || "?"] || 0) + 1; });
    return { m, by, n: Object.values(by).reduce((x, y) => x + y, 0) };
  });
}

function LoadStrip({ load, gammes }) {
  const max = Math.max(1, ...load.map(l => l.n));
  return <div style={{ display: "grid", gridTemplateColumns: LAB_W + "px minmax(0,1fr) " + END_W + "px", alignItems: "end", marginTop: 6 }}>
    <div style={{ paddingRight: 14, paddingBottom: 4 }}>
      <div style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>Charge de l'atelier</div>
      <div style={{ fontSize: FZ.xs, color: T.ink500 }}>machines présentes par mois</div>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(12,minmax(0,1fr))", height: 74, alignItems: "end" }}>
      {load.map(l => <div key={l.m} title={l.m + " : " + l.n + " machine" + (l.n > 1 ? "s" : "")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "0 18%" }}>
        <span style={{ fontSize: FZ.xs, fontWeight: 600, color: l.n ? T.ink900 : T.ink300, fontVariantNumeric: "tabular-nums" }}>{l.n || "–"}</span>
        <div aria-hidden="true" style={{ width: "100%", height: Math.round(l.n / max * 48), display: "flex", flexDirection: "column-reverse", borderRadius: 3, overflow: "hidden" }}>
          {gammes.filter(g => l.by[g]).map(g => <div key={g} style={{ flex: l.by[g], background: gammeInk(g) }} />)}
        </div>
      </div>)}
    </div>
  </div>;
}

function YearRow({ x, year, S, SPAN, anon, onOpen }) {
  const { r, a, t, d } = x, meta = getPjMeta(r.pj, r), col = gammeInk(r.gamme);
  const pos = v => Math.max(0, Math.min(100, (v - S) / 864e5 / SPAN * 100));
  const E = new Date(year + 1, 0, 1), now = day0(today), gone = d && d < now;
  const pa = a ? pos(a) : 0, pt = t ? pos(t) : null, pd = d ? pos(d) : 100;
  const inA = a && a >= S, inD = d && d < E, inT = t && t >= S && t < E;
  const name = anon ? (meta.pays || r.gamme || "") : (meta.nomProjet || "");
  const dl = { position: "absolute", fontSize: FZ.xs, color: T.ink500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", lineHeight: 1 };
  return <button type="button" className="e-gy-row e-hov" onClick={() => onOpen(r.pj)} aria-label={`${r.pj}${name ? " · " + name : ""} : arrivée ${fd(a, year)}, tests ${fd(t, year)}, départ ${fd(d, year)}`}
    style={{ all: "unset", position: "relative", display: "grid", gridTemplateColumns: LAB_W + "px minmax(0,1fr) " + END_W + "px", height: ROW_H, alignItems: "center", cursor: "pointer", opacity: gone ? .5 : 1, width: "100%", boxSizing: "border-box", borderRadius: 8 }}>
    <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, paddingRight: 14 }}>
      <PjPlate pj={r.pj} etat={r.etat} />
      <CountryFlag pays={meta.pays} size={14} />
      <span style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: FZ.sm, color: T.ink900, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name || r.gamme}</span>
        <span style={{ fontSize: FZ.xs, color: col, fontWeight: 600 }}>{r.gamme}</span>
      </span>
    </span>
    <span style={{ position: "relative", height: "100%", display: "block" }}>
      {pt != null && pt > pa && <span style={{ position: "absolute", top: "50%", left: pa + "%", width: (pt - pa) + "%", height: 5, marginTop: -2.5, borderRadius: 3, background: col }} />}
      <span style={{ position: "absolute", top: "50%", left: (pt != null ? pt : pa) + "%", width: Math.max(0, pd - (pt != null ? pt : pa)) + "%", height: 5, marginTop: -2.5, borderRadius: 3, background: mixHex(col, T.card, .55) }} />
      {inA && <><span aria-hidden="true" style={{ position: "absolute", top: "50%", left: pa + "%", width: 12, height: 12, margin: "-6px 0 0 -6px", borderRadius: 999, background: T.card, border: "3px solid " + col, boxSizing: "border-box" }} />
        <span style={{ ...dl, left: pa + "%", top: 5, transform: pa > 92 ? "translateX(-100%)" : "none" }}>{fd(a, year)}</span></>}
      {!inA && a && <span style={{ ...dl, left: 0, top: 5 }}>← {fd(a, year)}</span>}
      {inT && <><span aria-hidden="true" style={{ position: "absolute", top: "50%", left: pt + "%", width: 11, height: 11, margin: "-5.5px 0 0 -5.5px", borderRadius: 999, background: T.amber500 }} />
        <span style={{ ...dl, left: pt + "%", bottom: 5, transform: "translateX(-50%)" }}>tests {fd(t, year)}</span></>}
      {inD && <><span aria-hidden="true" style={{ position: "absolute", top: "50%", left: pd + "%", width: 13, height: 13, margin: "-6.5px 0 0 -6.5px", transform: "rotate(45deg)", borderRadius: 2, background: gone ? T.ink900 : T.card, border: "2.5px solid " + T.ink900, boxSizing: "border-box" }} />
</>}
      {d && !inD && <span aria-hidden="true" style={{ ...dl, top: "50%", marginTop: -7, right: -4, fontSize: FZ.sm, color: T.ink700 }}>›</span>}
    </span>
    <span style={{ paddingLeft: 14, display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
      <span style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 500, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{fd(d, year)}</span>
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{!d ? "départ à fixer" : gone ? "partie" : "départ"}</span>
    </span>
  </button>;
}

function Legend({ gammes }) {
  const it = { display: "inline-flex", alignItems: "center", gap: 6 };
  return <div style={{ display: "flex", gap: "6px 18px", flexWrap: "wrap", alignItems: "center", fontSize: FZ.xs, color: T.ink700, marginTop: 14 }}>
    {gammes.map(g => <span key={g} style={it}><span aria-hidden="true" style={{ width: 22, height: 5, borderRadius: 3, background: gammeInk(g) }} />{g}</span>)}
    <span style={{ width: 1, height: 14, background: T.line }} />
    <span style={it}><span aria-hidden="true" style={{ width: 11, height: 11, borderRadius: 999, border: "3px solid " + T.ink500, boxSizing: "border-box" }} />Arrivée</span>
    <span style={it}><span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 999, background: T.amber500 }} />Début des tests</span>
    <span style={it}><span aria-hidden="true" style={{ width: 10, height: 10, transform: "rotate(45deg)", background: T.ink900 }} />Partie</span>
    <span style={it}><span aria-hidden="true" style={{ width: 10, height: 10, transform: "rotate(45deg)", border: "2.5px solid " + T.ink900, boxSizing: "border-box" }} />Départ prévu</span>
    <span style={it}><span aria-hidden="true" style={{ width: 2, height: 13, background: T.redFill }} />Aujourd'hui</span>
    <span style={it}>trait plein : avant les tests · trait clair : tests et finition</span>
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

export function GanttYear({ data, df, onDetail, ...rest }) {
  const now = day0(today);
  const years = useMemo(() => { const s = new Set([now.getFullYear()]); (data || []).forEach(r => [r.arrivee, r.depart].forEach(v => { const d = D(v); if (d) s.add(d.getFullYear()); })); return [...s].sort(); }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  const [year, setYear] = useState(now.getFullYear());
  const [anon, setAnon] = useState(() => ls("enogia_gy_anon") === "1");
  const [sel, setSel] = useState(null);
  const setAnonP = v => { setAnon(v); ls("enogia_gy_anon", v ? "1" : "0"); };
  const S = new Date(year, 0, 1), E = new Date(year + 1, 0, 1), SPAN = (E - S) / 864e5;
  const rows = useMemo(() => yearRows(data, year), [data, year]);
  const load = useMemo(() => monthLoad(rows, year), [rows, year]);
  const gammes = useMemo(() => [...new Set(rows.map(x => x.r.gamme).filter(Boolean))].sort((a, b) => (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0) || a.localeCompare(b)), [rows]);
  const depY = rows.filter(x => x.d && x.d >= S && x.d < E), gone = depY.filter(x => x.d < now);
  const inShop = rows.filter(x => x.a && x.a <= now && (!x.d || x.d >= now)).length;
  const isNow = now >= S && now < E, tx = (now - S) / 864e5 / SPAN * 100, curM = isNow ? now.getMonth() : -1;
  const iY = years.indexOf(year);
  const stat = (v, l, sub) => <div style={{ minWidth: 110 }}><div style={{ fontFamily: T.fontDisplay, fontSize: 34, fontWeight: 400, lineHeight: 1, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}{sub != null && <span style={{ fontSize: FZF.lg, color: T.ink500 }}> / {sub}</span>}</div><div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 6 }}>{l}</div></div>;
  const yBtn = (dir, lab) => { const y = years[iY + dir]; return <Btn size="sm" aria-label={lab} disabled={y == null} title={y == null ? "Pas de machine sur cette année" : lab} onClick={() => y != null && setYear(y)} style={{ minWidth: 32, padding: "0 8px" }}><NavIcon name={dir < 0 ? "caretLeft" : "caretRight"} size={14} /></Btn>; };
  return <div className="e-gy enogia-view-in" style={{ background: T.card, borderRadius: 20, boxShadow: T.shadowCard, padding: "22px 26px 24px", fontFamily: T.font, minWidth: 0 }}>
    <div className="e-gy-noprint e-tb" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
      {yBtn(-1, "Année précédente")}{yBtn(1, "Année suivante")}
      <Segmented label="Noms des clients" value={anon ? "anon" : "noms"} onChange={v => setAnonP(v === "anon")} options={[["noms", "Noms des clients"], ["anon", "Pays seulement"]]} />
      <span style={{ flex: 1 }} />
      <Btn size="sm" onClick={() => printYear(year)}><NavIcon name="printer" size={14} />Exporter en PDF</Btn>
      {onDetail && <Btn size="sm" onClick={onDetail}>Vue détaillée</Btn>}
    </div>
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24, flexWrap: "wrap" }}>
      <div>
        <div style={{ fontSize: FZ.xs, color: T.ink500, fontWeight: 500 }}>ENOGIA · BU ORC · planning des machines</div>
        <div style={{ fontFamily: T.fontDisplay, fontSize: 56, fontWeight: 400, lineHeight: 1, color: T.ink900, marginTop: 4 }}>{year}</div>
        <div style={{ fontSize: FZ.sm, color: T.ink500, marginTop: 8 }}>Chaque machine de son arrivée à son départ{isNow ? " · état au " + fd(now, -1) + "/" + now.getFullYear() : ""}</div>
      </div>
      <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
        {stat(gone.length, "machines parties en " + year, depY.length)}
        {isNow && stat(inShop, "à l'atelier aujourd'hui")}
        {isNow && stat(depY.length - gone.length, "départs d'ici le 31/12")}
        {stat(rows.length, "machines suivies sur l'année")}
      </div>
    </div>
    <LoadStrip load={load} gammes={gammes} />
    <div style={{ display: "grid", gridTemplateColumns: LAB_W + "px minmax(0,1fr) " + END_W + "px", marginTop: 10 }}>
      <div />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(12,minmax(0,1fr))", borderBottom: "2px solid " + T.ink900 }}>
        {MOS.map((m, i) => <div key={m} style={{ padding: "6px 8px", fontFamily: T.fontDisplay, fontSize: FZF.md, color: i === curM ? T.ink900 : T.ink500, fontWeight: i === curM ? 600 : 400, borderLeft: (i % 3 ? 1 : 2) + "px solid " + (i % 3 ? T.line : T.ink700), background: i === curM ? T.amber100 : "transparent" }}>{m}{i % 3 === 0 && <span style={{ fontFamily: T.font, fontSize: FZ.xs, color: T.ink500, marginLeft: 6 }}>T{i / 3 + 1}</span>}</div>)}
      </div>
      <div style={{ padding: "6px 0 6px 14px", fontFamily: T.fontDisplay, fontSize: FZF.md, color: T.ink500, borderBottom: "2px solid " + T.ink900 }}>Départ</div>
    </div>
    <div style={{ position: "relative" }}>
      <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: LAB_W, right: END_W, display: "grid", gridTemplateColumns: "repeat(12,minmax(0,1fr))", pointerEvents: "none" }}>
        {MOS.map((m, i) => <div key={m} style={{ borderLeft: (i % 3 ? 1 : 2) + "px solid " + (i % 3 ? T.line : T.ink300), opacity: i % 3 ? .6 : .5, background: i === curM ? mixHex(T.amber100, T.card, .35) : "transparent" }} />)}
        {isNow && <span style={{ position: "absolute", top: 0, bottom: 0, left: tx + "%", width: 2, marginLeft: -1, background: T.redFill, zIndex: 3 }} />}
      </div>
      {rows.length ? rows.map(x => <YearRow key={x.r.pj} x={x} year={year} S={S} SPAN={SPAN} anon={anon} onOpen={setSel} />)
        : <div style={{ padding: "40px 0", textAlign: "center", color: T.ink500, fontSize: FZ.sm }}>Aucune machine sur {year}</div>}
    </div>
    <Legend gammes={gammes} />
    <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 8 }}>Charge : une machine compte dans un mois si elle est à l'atelier (entre son arrivée et son départ) au moins un jour de ce mois. Dates du planning publié.</div>
    {sel && <PjDialog pj={sel} data={data} df={df} onClose={() => setSel(null)} {...rest} />}
  </div>;
}
