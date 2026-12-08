// v730 (maquette maquettes-design/v732-jalons-codir.html, point C validé ; demandé : « une vue codir sans parler de tests ou autre, juste pour
// montrer aux dirigeants et clients comment est l'ordo de la BU ORC ») : une ligne par machine, de la fabrication au départ ;
// départ = losange daté ; groupes par trimestre de départ. Aucune étape interne (tests, packing, retards).
// « Masquer les clients » (enogia_codir_hide) remplace le nom du projet par la gamme ; « Présenter » = plein écran ; « Exporter en PDF ».
// v760 (maquette v760-gantt-codir validée) : aujourd'hui en encre (jamais en rouge), machine partie en gris « ✓ parti le … »,
// fabrication faite = plein, à venir = pâle avec liseré ; frise jusqu'à un mois après le dernier départ (6 à 12 mois) ;
// chiffres « Départs à venir » / « et N déjà partie » ; interrupteur « Masquer les clients » ; légende dessinée ; liste au téléphone.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T, FZF, stageSoft } from "../theme";
import { getPjMeta } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { Segmented, Chip, Btn, linkBtn } from "./SharedUI";
import { useFitHeight } from "../fitHeight";
import { useIsPhone } from "../useIsPhone";
import { machineOps, machineMilestones } from "../prodOps";

const SCRIPT_END = "script></body></html>"; // fin du document imprimé, coupée pour ne pas fermer un <script> englobant
const DAY = 864e5, LW = 300, ROW_H = 52;
const dOf = s => new Date(s + "T12:00:00");
const MN = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export const fd = s => { const d = dOf(s); return d.getDate() + " " + MN[d.getMonth()]; };
const qOf = s => { const d = dOf(s), n = Math.floor(d.getMonth() / 3) + 1; return { k: d.getFullYear() * 10 + n, l: (n === 1 ? "1er" : n + "e") + " trimestre " + d.getFullYear() }; };
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const machines = n => n + (n > 1 ? " machines" : " machine");

// Machines de la vue : début = première tâche (sinon arrivée), fin = départ ; départ dans la fenêtre [début du mois − 1, + 12 mois]
export function codirRows(data, today, hide) {
  const t = dOf(today), lo = toLocalISO(new Date(t.getFullYear(), t.getMonth() - 1, 1)), hi = toLocalISO(new Date(t.getFullYear(), t.getMonth() + 11, 1)), seen = new Set(), out = [];
  (data || []).forEach(r => {
    if (!r || !r.pj || seen.has(r.pj)) return; seen.add(r.pj);
    const jal = machineMilestones(r), dep = (jal.find(j => j.k === "dep") || {}).d; if (!dep || dep < lo || dep >= hi) return;
    const ops = machineOps(r), a = (ops[0] && ops[0].a) || (jal.find(j => j.k === "arr") || {}).d || dep, m = getPjMeta(r.pj, r);
    const nom = m.nomProjet && m.nomProjet !== "—" ? m.nomProjet : r.pj, pays = m.pays && m.pays !== "—" ? m.pays : "";
    out.push({ pj: r.pj, a: a < dep ? a : dep, b: dep, who: hide ? "Machine " + (r.gamme || "ORC") : nom, sub: hide ? pays : [pays, r.gamme, r.pj].filter(Boolean).join(" · ") });
  });
  return out.sort((x, y) => x.b.localeCompare(y.b) || x.a.localeCompare(y.a));
}

// v760 : la frise part du mois précédent et s'arrête un mois après le dernier départ (6 mois au moins, 12 au plus)
export function codirSpan(rows, today) {
  const t = dOf(today), g0 = new Date(t.getFullYear(), t.getMonth() - 1, 1);
  const last = (rows || []).reduce((m, r) => (r.b > m ? r.b : m), ""), l = last ? dOf(last) : t;
  const n = Math.max(6, Math.min(12, (l.getFullYear() - g0.getFullYear()) * 12 + l.getMonth() - g0.getMonth() + 2));
  return { g0, n };
}

// v760 : chiffres de l'en-tête ; une machine partie compte à part (« et N déjà partie »), jamais dans les départs à venir
export function codirStats(rows, today) {
  const qNow = qOf(today).k, R = rows || [];
  const ahead = R.filter(r => r.b >= today);
  return {
    inFab: R.filter(r => r.a <= today && today <= r.b).length,
    depQ: ahead.filter(r => qOf(r.b).k === qNow).length,
    goneQ: R.filter(r => r.b < today && qOf(r.b).k === qNow).length,
    ahead: ahead.length,
    last: ahead.length ? ahead[ahead.length - 1].b : "",
  };
}

// v760 : part de la fabrication faite (0 à 1), pour la barre du téléphone
export const codirDone = (r, today) => r.b < today ? 1 : r.a > today ? 0 : (dOf(today) - dOf(r.a)) / Math.max(DAY, dOf(r.b) - dOf(r.a));

const groupsOf = rows => { const g = []; rows.forEach(r => { const q = qOf(r.b); if (!g.length || g[g.length - 1].k !== q.k) g.push({ ...q, rows: [] }); g[g.length - 1].rows.push(r); }); return g; };

export function GanttCodir({ data, onMode }) {
  const [hide, setHideRaw] = useState(() => { try { return localStorage.getItem("enogia_codir_hide") === "1"; } catch (e) { return false; } });
  const setHide = v => { setHideRaw(v); try { localStorage.setItem("enogia_codir_hide", v ? "1" : "0"); } catch (e) { /* stockage indisponible */ } };
  const phone = useIsPhone();
  const today = toLocalISO(new Date()), t = dOf(today);
  const rows = useMemo(() => codirRows(data, today, hide), [data, today, hide]);
  const { g0: G0, n: NM } = useMemo(() => codirSpan(rows, today), [rows, today]);
  const G1 = new Date(G0.getFullYear(), G0.getMonth() + NM, 1), days = Math.round((G1 - G0) / DAY);
  const box = useRef(null), [fitRef, fitH] = useFitHeight({ min: 320 }), [wBox, setW] = useState(1100);
  useEffect(() => { const el = box.current; if (!el || typeof ResizeObserver === "undefined") return undefined; const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(el); return () => ro.disconnect(); }, []);
  const TW = Math.max(480, wBox - LW - 20), px = TW / days;
  const X = s => Math.max(0, Math.min(TW, Math.round((dOf(s) - G0) / DAY) * px)), xT = X(today);
  const months = Array.from({ length: NM }, (_, i) => new Date(G0.getFullYear(), G0.getMonth() + i, 1));
  const st = codirStats(rows, today), groups = groupsOf(rows);
  const P = stageSoft().production, done = T.ink300;
  const present = () => { const el = box.current; if (el && el.requestFullscreen) el.requestFullscreen().catch(() => {}); };
  const exportPdf = () => { // document imprimable, paysage, chaque valeur échappée ; mêmes repères qu'à l'écran (couleurs du clair, pour l'impression)
    const W = 1000, L = 260, PX = W / days, XX = s => Math.max(0, Math.min(W, Math.round((dOf(s) - G0) / DAY) * PX));
    const head = months.map(m => '<div class="m' + (m.getMonth() % 3 === 0 ? " q" : "") + '" style="left:' + (L + XX(toLocalISO(m))) + 'px">' + esc(MN[m.getMonth()] + (m.getMonth() === 0 || +m === +G0 ? " " + m.getFullYear() : "")) + "</div>").join("")
      + '<div class="tl" style="left:' + (L + XX(today)) + 'px">' + esc(fd(today)) + "</div>";
    const body = groups.map(g => '<div class="g">Départs du ' + esc(g.l) + " · " + machines(g.rows.length) + "</div>" + g.rows.map(r => { const x = XX(r.a), w = Math.max(2, XX(r.b) - x), dn = Math.max(0, Math.min(w, XX(today) - x)), gone = r.b < today;
      return '<div class="r"><div class="n"><b>' + esc(r.who) + "</b><span>" + esc(r.sub) + '</span></div><div class="t">'
        + (gone ? '<i class="ok" style="left:' + x + "px;width:" + w + 'px"></i>' : '<i class="bg" style="left:' + x + "px;width:" + w + 'px"></i>' + (dn > 0 ? '<i class="fg" style="left:' + x + "px;width:" + dn + 'px"></i>' : ""))
        + '<i class="d' + (gone ? " dg" : "") + '" style="left:' + (XX(r.b) - 5) + 'px"></i><em' + (gone ? ' class="eg"' : "") + ' style="left:' + (XX(r.b) + 9) + 'px">' + esc((gone ? "✓ parti le " : "") + fd(r.b)) + "</em></div></div>"; }).join("")).join("");
    const legend = '<div class="lg"><span><i class="fg"></i>fabrication faite</span><span><i class="bg"></i>fabrication à venir</span><span><i class="d"></i>départ prévu de l\'atelier</span><span><i class="lt"></i>aujourd\'hui</span></div>';
    const html = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Ordonnancement BU ORC</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:Satoshi,Arial,sans-serif;color:#101828;margin:0}h1{font-size:20px;font-weight:500;margin:0}p{font-size:11px;color:#52607A;margin:2px 0 10px}.hd{position:relative;height:30px;border-bottom:1px solid #DDE2EA;width:' + (L + W) + 'px}.m{position:absolute;top:0;font-size:10px;color:#52607A;border-left:1px solid #EDF0F4;padding:2px 0 0 4px;height:28px}.m.q{border-left-color:#DDE2EA}.tl{position:absolute;bottom:1px;transform:translateX(-50%);font-size:10px;font-weight:600;text-decoration:underline;background:#fff;padding:0 3px}.g{font-size:10px;font-weight:600;color:#52607A;padding:8px 0 3px;border-bottom:1px solid #DDE2EA;width:' + (L + W) + 'px}.r{display:flex;height:30px;border-bottom:1px solid #EDF0F4;width:' + (L + W) + 'px;break-inside:avoid}.n{width:' + L + 'px;display:flex;flex-direction:column;justify-content:center;font-size:11px}.n span{font-size:9px;color:#52607A}.t{position:relative;width:' + W + 'px}.t i{position:absolute;top:11px;height:7px;border-radius:4px}i.bg{background:#DCE6F0;box-shadow:inset 0 0 0 1px #0D3B66}i.fg{background:#0D3B66}.t i.fg{border-radius:4px 0 0 4px}i.ok{background:#C3C9D2}i.d{width:8px;height:8px;background:#101828;transform:rotate(45deg);border-radius:0}.t i.d{top:10px}i.dg{background:#9AA4B2}.t em{position:absolute;top:8px;font-style:normal;font-size:10px;font-weight:600}.t em.eg{font-weight:500;color:#52607A}.today{position:absolute;top:0;bottom:0;border-left:1px solid #101828;opacity:.55}.lg{display:flex;gap:18px;font-size:10px;color:#52607A;margin-top:10px}.lg span{display:inline-flex;align-items:center;gap:6px}.lg i{display:inline-block;width:18px;height:7px;border-radius:4px}.lg i.d{width:8px;height:8px;border-radius:0}.lg i.lt{width:0;height:12px;border-left:1px solid #101828;border-radius:0}</style></head><body>'
      + "<h1>Ordonnancement BU ORC</h1><p>Machines ORC de la fabrication au départ · " + esc(new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })) + " · " + st.inFab + " en fabrication · " + st.ahead + " départs à venir</p>"
      + '<div style="position:relative"><div class="hd">' + head + '</div><div class="today" style="left:' + (L + XX(today)) + 'px;top:30px"></div>' + body + "</div>" + legend + "<script>setTimeout(function(){window.print()},300)</" + SCRIPT_END;
    const w = window.open("", "_blank"); if (!w) return; w.document.open(); w.document.write(html); w.document.close();
  };
  const fig = (l, v, small) => <div style={{ display: "flex", flexDirection: "column", gap: 2 }}><span style={{ fontSize: FZF.xs, color: T.ink500 }}>{l}</span><b style={{ fontFamily: T.fontDisplay, fontSize: phone ? 24 : 28, fontWeight: 400, lineHeight: 1, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</b>{small && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{small}</span>}</div>;
  const majDay = "mis à jour le " + t.getDate() + " " + MOIS[t.getMonth()] + " " + t.getFullYear();
  const grpHead = (g, pad) => <div style={{ fontSize: FZF.xs, fontWeight: 600, color: T.ink500, padding: pad, borderBottom: "1px solid " + T.line, background: T.card, boxSizing: "border-box" }}>Départs du {g.l} · {machines(g.rows.length)}</div>;
  const legendBar = (style) => <span aria-hidden="true" style={{ display: "inline-block", width: 22, height: 10, borderRadius: 5, ...style }} />;

  return <div ref={box} className="enogia-view-in enogia-codir" style={{ background: T.card, borderRadius: 12, overflow: "hidden", border: "1px solid " + T.line, fontFamily: T.font, color: T.ink900 }}>
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: phone ? 10 : 16, padding: phone ? "10px 14px" : "12px 18px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      {onMode && <Segmented label="Gantt" size="md" value="codir" onChange={v => v !== "codir" && onMode(v)} options={[["ops", "Tâches"], ["detail", "Retards"], ["codir", "CODIR"]]} />}
      <span style={{ flex: 1 }} />
      <Chip toggle on={hide} onClick={() => setHide(!hide)} title="Remplace le nom du projet par la gamme de la machine">Masquer les clients</Chip>
      {!phone && <button type="button" onClick={exportPdf} style={{ ...linkBtn(), fontSize: FZF.sm }}>Exporter en PDF</button>}
      {!phone && <Btn v="pri" size="sm" onClick={present} title="Plein écran, pour une réunion">Présenter</Btn>}
    </div>
    <div style={{ display: "flex", alignItems: "flex-end", gap: phone ? 18 : 40, padding: phone ? 14 : "20px 24px 16px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      <div style={{ flex: phone ? "1 1 100%" : "1 1 320px", minWidth: 0 }}>
        <div style={{ fontFamily: T.fontDisplay, fontSize: phone ? 21 : 26, fontWeight: 500, letterSpacing: "-.01em" }}>Ordonnancement BU ORC</div>
        <div style={{ fontSize: FZF.sm, color: T.ink500, marginTop: 2 }}>{phone ? "M" + majDay.slice(1) : "Machines ORC de la fabrication au départ · " + majDay}</div>
      </div>
      {fig("En fabrication", st.inFab)}
      {fig(phone ? "Ce trimestre" : "Départs ce trimestre", st.depQ, !phone && st.goneQ ? "et " + st.goneQ + " déjà partie" + (st.goneQ > 1 ? "s" : "") : null)}
      {fig(phone ? "À venir" : "Départs à venir", st.ahead, !phone && st.last ? "jusqu'au " + fd(st.last) : null)}
    </div>
    {phone ? <div>
      {!rows.length && <div style={{ padding: 24, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun départ prévu sur les douze prochains mois</div>}
      {groups.map(g => <React.Fragment key={g.k}>
        {grpHead(g, "12px 14px 6px")}
        {g.rows.map(r => { const gone = r.b < today, k = codirDone(r, today);
          return <div key={r.pj} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "2px 10px", padding: "10px 14px", borderBottom: "1px solid " + T.line }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: FZF.sm, fontWeight: 600 }}>{r.who}</div>
              {r.sub && <div style={{ fontSize: FZF.xs, color: T.ink500 }}>{hide ? r.sub : r.sub.split(" · ").slice(0, 2).join(" · ")}</div>}
            </div>
            <div style={{ fontSize: FZF.sm, fontWeight: gone ? 500 : 600, color: gone ? T.ink500 : T.ink900, whiteSpace: "nowrap" }}>{gone ? "✓ parti le " + fd(r.b) : "départ " + fd(r.b)}</div>
            <div role="img" aria-label={gone ? "Fabrication terminée" : "Fabrication faite à " + Math.round(k * 100) + " %"} style={{ gridColumn: "1 / -1", height: 6, borderRadius: 3, marginTop: 6, overflow: "hidden", ...(gone ? { background: done, opacity: 0.5 } : { background: P.bg, boxShadow: "inset 0 0 0 1px " + P.solid }) }}>
              {!gone && <span style={{ display: "block", height: "100%", width: Math.round(k * 100) + "%", background: P.solid }} />}
            </div>
          </div>; })}
      </React.Fragment>)}
    </div> : <div ref={fitRef} style={{ overflow: "auto", maxHeight: fitH || "70dvh", isolation: "isolate" }}>
      <div style={{ width: LW + TW, position: "relative" }}>
        <div style={{ display: "flex", position: "sticky", top: 0, zIndex: 6, background: T.card, borderBottom: "1px solid " + T.line, height: 40 }}>
          <div style={{ width: LW, flex: "none", position: "sticky", left: 0, zIndex: 7, background: T.card, borderRight: "1px solid " + T.line, display: "flex", alignItems: "center", padding: "0 24px", fontSize: FZF.xs, color: T.ink500, boxSizing: "border-box" }}>Projet · pays · machine</div>
          <div style={{ position: "relative", width: TW, flex: "none" }}>
            {months.map((m, i) => { const cur = m.getMonth() === t.getMonth() && m.getFullYear() === t.getFullYear();
              return <div key={i} style={{ position: "absolute", left: X(toLocalISO(m)), top: 0, bottom: 0, padding: "3px 0 0 6px", borderLeft: "1px solid " + T.line, fontSize: FZF.xs, whiteSpace: "nowrap", color: cur ? T.ink900 : T.ink500, fontWeight: cur ? 600 : 500 }}>{MN[m.getMonth()]}{m.getMonth() === 0 || i === 0 ? " " + String(m.getFullYear()).slice(2) : ""}</div>; })}
            <span style={{ position: "absolute", left: xT, bottom: 1, transform: "translateX(-50%)", fontSize: FZF.xs, fontWeight: 600, color: T.ink900, background: T.card, padding: "0 4px", lineHeight: "16px", textDecoration: "underline", textUnderlineOffset: 3, whiteSpace: "nowrap", zIndex: 1 }}>{fd(today)}</span>
          </div>
        </div>
        {!rows.length && <div style={{ padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun départ prévu sur les douze prochains mois</div>}
        {groups.map(g => <React.Fragment key={g.k}>
          <div style={{ position: "sticky", left: 0, width: "min(100%, 100vw)" }}>{grpHead(g, "14px 24px 6px")}</div>
          {g.rows.map(r => { const x = X(r.a), w = Math.max(2, X(r.b) - x), dn = Math.max(0, Math.min(w, xT - x)), xd = X(r.b), gone = r.b < today;
            return <div key={r.pj} style={{ display: "flex", borderBottom: "1px solid " + T.line }}>
              <div style={{ width: LW, height: ROW_H, flex: "none", position: "sticky", left: 0, zIndex: 3, background: T.card, borderRight: "1px solid " + T.line, display: "flex", flexDirection: "column", justifyContent: "center", gap: 2, padding: "0 24px", boxSizing: "border-box", minWidth: 0 }}>
                <span style={{ fontSize: FZF.sm, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: gone ? T.ink500 : T.ink900 }}>{r.who}</span>
                {r.sub && <span style={{ fontSize: FZF.xs, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.sub}</span>}
              </div>
              <div style={{ position: "relative", width: TW, height: ROW_H, flex: "none" }}>
                {months.map((m, i) => <span key={i} aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: X(toLocalISO(m)), borderLeft: "1px solid " + (m.getMonth() % 3 === 0 ? T.line : T.ink100) }} />)}
                {gone
                  ? <span title={r.who + " : parti le " + fd(r.b)} style={{ position: "absolute", left: x, width: w, top: 21, height: 10, borderRadius: 5, background: done, opacity: 0.45 }} />
                  : <span title={r.who + " : fabrication du " + fd(r.a) + " au " + fd(r.b)} style={{ position: "absolute", left: x, width: w, top: 21, height: 10, borderRadius: 5, background: P.bg, boxShadow: "inset 0 0 0 1px " + P.solid }} />}
                {!gone && dn > 0 && <span aria-hidden="true" style={{ position: "absolute", left: x, width: dn, top: 21, height: 10, borderRadius: dn >= w ? 5 : "5px 0 0 5px", background: P.solid }} />}
                <span aria-hidden="true" style={{ position: "absolute", left: xd - 5, top: 21, width: 10, height: 10, transform: "rotate(45deg)", background: gone ? done : T.ink900, boxShadow: "0 0 0 2px " + T.card, zIndex: 2 }} />
                <span style={{ position: "absolute", left: xd + 10, top: 17, fontSize: FZF.sm, fontWeight: gone ? 500 : 600, color: gone ? T.ink500 : T.ink900, whiteSpace: "nowrap", zIndex: 2 }}>{gone ? "✓ parti le " + fd(r.b) : fd(r.b)}</span>
                <span aria-hidden="true" style={{ position: "absolute", left: xT, top: 0, bottom: 0, borderLeft: "1px solid " + T.ink900, opacity: 0.55, zIndex: 1 }} />
              </div>
            </div>; })}
        </React.Fragment>)}
      </div>
    </div>}
    {!phone && <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 22px", alignItems: "center", padding: "10px 24px", fontSize: FZF.xs, color: T.ink500, borderTop: "1px solid " + T.line }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>{legendBar({ background: P.solid })}fabrication faite</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>{legendBar({ background: P.bg, boxShadow: "inset 0 0 0 1px " + P.solid })}fabrication à venir</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><span aria-hidden="true" style={{ width: 9, height: 9, transform: "rotate(45deg)", background: T.ink900 }} />départ prévu de l'atelier</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>{legendBar({ background: done, opacity: 0.45 })}machine partie</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><span aria-hidden="true" style={{ height: 14, borderLeft: "1px solid " + T.ink900, opacity: 0.55 }} />aujourd'hui</span>
    </div>}
  </div>;
}
