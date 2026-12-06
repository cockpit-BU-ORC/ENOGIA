// v730 (maquette maquettes-design/v732-jalons-codir.html, point C validé ; demandé : « une vue codir sans parler de tests ou autre, juste pour
// montrer aux dirigeants et clients comment est l'ordo de la BU ORC ») : une ligne par machine, de la fabrication au départ, sur douze mois ;
// plein jusqu'à aujourd'hui, clair ensuite ; départ = losange daté ; groupes par trimestre de départ. Aucune étape interne (tests, packing,
// retards). « Masquer les clients » (enogia_codir_hide) remplace le nom du projet par la gamme ; « Présenter » = plein écran ; « Exporter en PDF ».
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T, FZF, btn, stageSoft } from "../theme";
import { getPjMeta } from "../pjMeta";
import { toLocalISO } from "../parsers";
import { Segmented } from "./SharedUI";
import { useFitHeight } from "../fitHeight";
import { machineOps, machineMilestones } from "../prodOps";

const SCRIPT_END = "script></body></html>"; // fin du document imprimé, coupée pour ne pas fermer un <script> englobant
const DAY = 864e5, LW = 280, ROW_H = 48;
const dOf = s => new Date(s + "T12:00:00");
const MN = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const fd = s => { const d = dOf(s); return d.getDate() + " " + MN[d.getMonth()]; };
const qOf = s => { const d = dOf(s); return { k: d.getFullYear() * 10 + Math.floor(d.getMonth() / 3) + 1, l: (Math.floor(d.getMonth() / 3) + 1 === 1 ? "1er" : Math.floor(d.getMonth() / 3) + 1 + "e") + " trimestre " + d.getFullYear() }; };
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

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

export function GanttCodir({ data, onMode }) {
  const [hide, setHideRaw] = useState(() => { try { return localStorage.getItem("enogia_codir_hide") === "1"; } catch (e) { return false; } });
  const setHide = v => { setHideRaw(v); try { localStorage.setItem("enogia_codir_hide", v ? "1" : "0"); } catch (e) { /* stockage indisponible */ } };
  const today = toLocalISO(new Date()), t = dOf(today);
  const rows = useMemo(() => codirRows(data, today, hide), [data, today, hide]);
  const G0 = useMemo(() => new Date(t.getFullYear(), t.getMonth() - 1, 1), [t.getFullYear(), t.getMonth()]); // eslint-disable-line react-hooks/exhaustive-deps -- la fenêtre change avec le mois, pas à chaque rendu (20 px ci-dessous = barre de défilement)
  const G1 = new Date(G0.getFullYear(), G0.getMonth() + 12, 1), days = Math.round((G1 - G0) / DAY);
  const box = useRef(null), [fitRef, fitH] = useFitHeight({ min: 320 }), [wBox, setW] = useState(1100);
  useEffect(() => { const el = box.current; if (!el || typeof ResizeObserver === "undefined") return undefined; const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(el); return () => ro.disconnect(); }, []);
  const TW = Math.max(480, wBox - LW - 20), px = TW / days;
  const X = s => Math.max(0, Math.min(TW, Math.round((dOf(s) - G0) / DAY) * px)), xT = X(today);
  const months = Array.from({ length: 12 }, (_, i) => new Date(G0.getFullYear(), G0.getMonth() + i, 1));
  const qNow = qOf(today).k, inFab = rows.filter(r => r.a <= today && today <= r.b).length, depQ = rows.filter(r => qOf(r.b).k === qNow).length, dep12 = rows.filter(r => r.b >= today).length;
  const navy = stageSoft().production.solid;
  const groups = []; rows.forEach(r => { const q = qOf(r.b); if (!groups.length || groups[groups.length - 1].k !== q.k) groups.push({ ...q, rows: [] }); groups[groups.length - 1].rows.push(r); });
  const present = () => { const el = box.current; if (el && el.requestFullscreen) el.requestFullscreen().catch(() => {}); };
  const exportPdf = () => { // document imprimable, paysage, chaque valeur échappée
    const W = 1000, L = 260, P = W / days, XX = s => Math.max(0, Math.min(W, Math.round((dOf(s) - G0) / DAY) * P));
    const head = months.map(m => '<div class="m" style="left:' + (L + XX(toLocalISO(m))) + 'px">' + esc(MN[m.getMonth()] + (m.getMonth() === 0 || +m === +G0 ? " " + m.getFullYear() : "")) + "</div>").join("");
    const body = groups.map(g => '<div class="g">Départs du ' + esc(g.l) + "</div>" + g.rows.map(r => { const x = XX(r.a), w = Math.max(2, XX(r.b) - x), dn = Math.max(0, Math.min(w, XX(today) - x));
      return '<div class="r"><div class="n"><b>' + esc(r.who) + "</b><span>" + esc(r.sub) + '</span></div><div class="t"><i class="bg" style="left:' + x + "px;width:" + w + 'px"></i><i class="fg" style="left:' + x + "px;width:" + dn + 'px"></i><i class="d" style="left:' + (XX(r.b) - 5) + 'px"></i><em style="left:' + (XX(r.b) + 9) + 'px">' + esc(fd(r.b)) + "</em></div></div>"; }).join("")).join("");
    const html = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Ordonnancement BU ORC</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:Satoshi,Arial,sans-serif;color:#15202B;margin:0}h1{font-size:20px;font-weight:500;margin:0}p{font-size:11px;color:#5E6975;margin:2px 0 10px}.hd{position:relative;height:20px;border-bottom:1px solid #CBD2DA;width:' + (L + W) + 'px}.m{position:absolute;top:2px;font-size:10px;color:#5E6975;border-left:1px solid #E2E6EA;padding-left:4px;height:18px}.g{font-size:10px;font-weight:600;color:#5E6975;padding:8px 0 3px;border-bottom:1px solid #E2E6EA;width:' + (L + W) + 'px}.r{display:flex;height:30px;border-bottom:1px solid #EEF1F4;width:' + (L + W) + 'px;break-inside:avoid}.n{width:' + L + 'px;display:flex;flex-direction:column;justify-content:center;font-size:11px}.n span{font-size:9px;color:#5E6975}.t{position:relative;width:' + W + 'px}.t i{position:absolute;top:11px;height:7px;border-radius:4px}.bg{background:' + navy + ';opacity:.22}.fg{background:' + navy + ';border-radius:4px 0 0 4px !important}.d{width:8px !important;height:8px !important;top:10px !important;background:#15202B;transform:rotate(45deg);border-radius:0 !important}.t em{position:absolute;top:8px;font-style:normal;font-size:10px;font-weight:600}.today{position:absolute;top:0;bottom:0;border-left:1.5px solid #D23B21}</style></head><body>'
      + "<h1>Ordonnancement BU ORC</h1><p>Machines ORC de la fabrication au départ · " + esc(new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })) + " · " + inFab + " en fabrication · " + depQ + " départs ce trimestre</p>"
      + '<div style="position:relative"><div class="hd">' + head + '</div><div class="today" style="left:' + (L + XX(today)) + 'px"></div>' + body + "</div><script>setTimeout(function(){window.print()},300)</" + SCRIPT_END;
    const w = window.open("", "_blank"); if (!w) return; w.document.open(); w.document.write(html); w.document.close();
  };
  const fig = (l, v) => <div style={{ display: "flex", flexDirection: "column", gap: 2 }}><span style={{ fontSize: FZF.xs, color: T.ink500 }}>{l}</span><b style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 400, lineHeight: 1, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</b></div>;
  return <div ref={box} className="enogia-view-in enogia-codir" style={{ background: T.card, borderRadius: 20, overflow: "hidden", boxShadow: T.shadowCard, fontFamily: T.font, color: T.ink900 }}>
    <div className="e-tb" style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      {onMode && <Segmented label="Gantt" size="md" value="codir" onChange={v => v !== "codir" && onMode(v)} options={[["ops", "Tâches"], ["detail", "Retards"], ["codir", "CODIR"]]} />}
      <Segmented label="Clients" size="md" value={hide ? "1" : "0"} onChange={v => setHide(v === "1")} options={[["0", "Avec les clients"], ["1", "Masquer les clients"]]} />
      <span style={{ flex: 1 }} />
      <button type="button" onClick={present} style={btn("ghost", "sm")}>Présenter</button>
      <button type="button" onClick={exportPdf} style={btn("ghost", "sm")}>Exporter en PDF</button>
    </div>
    <div style={{ display: "flex", alignItems: "flex-end", gap: 28, padding: "20px 24px 16px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 320px", minWidth: 0 }}>
        <div style={{ fontFamily: T.fontDisplay, fontSize: 26, fontWeight: 500, letterSpacing: "-.01em" }}>Ordonnancement BU ORC</div>
        <div style={{ fontSize: FZF.sm, color: T.ink500, marginTop: 2 }}>Machines ORC de la fabrication au départ · mis à jour le {fd(today)} {t.getFullYear()}</div>
      </div>
      {fig("En fabrication", inFab)}{fig("Départs ce trimestre", depQ)}{fig("Départs sur 12 mois", dep12)}
    </div>
    <div ref={fitRef} style={{ overflow: "auto", maxHeight: fitH || "70dvh", isolation: "isolate" }}>
      <div style={{ width: LW + TW, position: "relative" }}>
        <div style={{ display: "flex", position: "sticky", top: 0, zIndex: 6, background: T.card, borderBottom: "1px solid " + T.line, height: 36 }}>
          <div style={{ width: LW, flex: "none", position: "sticky", left: 0, zIndex: 7, background: T.card, borderRight: "1px solid " + T.line, display: "flex", alignItems: "center", padding: "0 24px", fontSize: FZF.xs, color: T.ink500, boxSizing: "border-box" }}>Projet · pays · machine</div>
          <div style={{ position: "relative", width: TW, flex: "none" }}>{months.map((m, i) => { const cur = m.getMonth() === t.getMonth() && m.getFullYear() === t.getFullYear();
            return <div key={i} style={{ position: "absolute", left: X(toLocalISO(m)), top: 0, bottom: 0, padding: "0 5px", display: "flex", alignItems: "center", borderLeft: "1px solid " + T.line, fontSize: FZF.xs, whiteSpace: "nowrap", color: cur ? T.ink900 : T.ink500, fontWeight: cur ? 600 : 500 }}>{MN[m.getMonth()]}{m.getMonth() === 0 || i === 0 ? " " + String(m.getFullYear()).slice(2) : ""}</div>; })}</div>
        </div>
        {!rows.length && <div style={{ padding: 28, textAlign: "center", color: T.ink500, fontSize: FZF.sm }}>Aucun départ prévu sur les douze prochains mois</div>}
        {groups.map(g => <React.Fragment key={g.k}>
          <div style={{ position: "sticky", left: 0, width: "min(100%, 100vw)", fontSize: FZF.xs, fontWeight: 600, color: T.ink500, padding: "14px 24px 6px", borderBottom: "1px solid " + T.line, background: T.card, boxSizing: "border-box" }}>Départs du {g.l}</div>
          {g.rows.map(r => { const x = X(r.a), w = Math.max(2, X(r.b) - x), dn = Math.max(0, Math.min(w, xT - x)), xd = X(r.b);
            return <div key={r.pj} style={{ display: "flex", borderBottom: "1px solid " + T.line }}>
              <div style={{ width: LW, height: ROW_H, flex: "none", position: "sticky", left: 0, zIndex: 3, background: T.card, borderRight: "1px solid " + T.line, display: "flex", flexDirection: "column", justifyContent: "center", gap: 2, padding: "0 24px", boxSizing: "border-box", minWidth: 0 }}>
                <span style={{ fontSize: FZF.sm, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.who}</span>
                {r.sub && <span style={{ fontSize: FZF.xs, color: T.ink500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.sub}</span>}
              </div>
              <div style={{ position: "relative", width: TW, height: ROW_H, flex: "none" }}>
                {months.map((m, i) => <span key={i} aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: X(toLocalISO(m)), borderLeft: "1px solid " + T.ink100 }} />)}
                <span title={r.who + " : fabrication du " + fd(r.a) + " au " + fd(r.b)} style={{ position: "absolute", left: x, width: w, top: 19, height: 10, borderRadius: 5, background: navy, opacity: 0.22 }} />
                {dn > 0 && <span aria-hidden="true" style={{ position: "absolute", left: x, width: dn, top: 19, height: 10, borderRadius: dn >= w ? 5 : "5px 0 0 5px", background: navy }} />}
                <span aria-hidden="true" style={{ position: "absolute", left: xd - 5, top: 19, width: 10, height: 10, transform: "rotate(45deg)", background: T.ink900, boxShadow: "0 0 0 2px " + T.card, zIndex: 2 }} />
                <span style={{ position: "absolute", left: xd + 10, top: 15, fontSize: FZF.sm, fontWeight: 600, color: T.ink900, whiteSpace: "nowrap", zIndex: 2 }}>{fd(r.b)}</span>
                <span aria-hidden="true" style={{ position: "absolute", left: xT, top: 0, bottom: 0, borderLeft: "1.5px solid " + T.red500, zIndex: 1 }} />
              </div>
            </div>; })}
        </React.Fragment>)}
      </div>
    </div>
    <div style={{ padding: "8px 18px", fontSize: FZF.xs, color: T.ink500, borderTop: "1px solid " + T.line }}>Barre = fabrication de la machine, pleine jusqu'à aujourd'hui · ◆ = départ prévu de l'atelier · trait rouge = aujourd'hui</div>
  </div>;
}
