// v522 (demandé : « un widget carte du monde avec les PJ des chefs de projet qui clignote (léger) ») ; v525 (« on ne voit rien, ce n'est pas
// clair, et elle passe par-dessus le panneau de gauche ») : une bulle par pays (drapeau + nombre de machines, halo léger) au lieu d'un point
// par PJ, et à côté la liste des pays avec leurs PJ (plaques cliquables) ; en petit, la liste seule. La carte est isolée (isolation) :
// ses calques Leaflet ne passent plus au-dessus du menu. Fond OpenStreetMap France adouci, inversé en mode sombre.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T, inkOn } from "../theme";
import { getPjMeta, PjPlate, CountryFlag } from "../pjMeta";
import { loadLeaflet, COUNTRY_CENTER } from "../leafletLoad";

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
// v539 (maquette v535-widgets.html ; « la carte reste un peu illisible : un défilement automatique pour mettre en avant les régions où il y a des PJ,
// avec des cartes plus zoomées ») : la carte visite seule les régions qui ont des machines (6 s chacune, vol doux de 1,2 s) ; nom de la région,
// nombre de PJ et liste en surimpression ; les points en bas choisissent une région et arrêtent la visite (aussi au survol). Pas de visite si
// « réduire les animations ».
const REGIONS = [["eu", "Europe", (la, lo) => la >= 34 && lo >= -25 && lo < 45], ["af", "Afrique et Moyen-Orient", (la, lo) => la < 34 && lo >= -25 && lo < 60], ["as", "Asie et Océanie", (la, lo) => lo >= 45], ["am", "Amériques", (la, lo) => lo < -25]];
const regionOf = c => (REGIONS.find(([, , t]) => t(c[0], c[1])) || REGIONS[0])[0];
const reduced = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

export function PjWorldMap({ rows, mine, onOpenPj, size = "m" }) {
  const el = useRef(null), mapR = useRef(null), layR = useRef(null), [ready, setReady] = useState(false), [err, setErr] = useState(false);
  const [reg, setReg] = useState(0), [paused, setPaused] = useState(false);
  const dark = T.mode === "dark", withMap = size !== "s";
  const groups = useMemo(() => {
    const L = (rows || []).filter(r => r && r.pj && r.etat !== "SHIPPED" && r.etat !== "SLOT_LIBRE" && (!mine || mine.has(r.pj)));
    const g = {}; L.forEach(r => { const m = getPjMeta(r.pj, r), p = String(m.pays || "").trim() || "—"; (g[p] = g[p] || []).push(r); });
    return Object.entries(g).map(([pays, rs]) => ({ pays, rs: rs.sort((a, b) => String(a.depart || "9").localeCompare(String(b.depart || "9"))), c: COUNTRY_CENTER[pays] || null }))
      .sort((a, b) => b.rs.length - a.rs.length || a.pays.localeCompare(b.pays));
  }, [rows, mine]);
  const regs = useMemo(() => REGIONS.map(([id, label]) => ({ id, label, gs: groups.filter(g => g.c && regionOf(g.c) === id) })).filter(x => x.gs.length), [groups]);
  // v546 (maquette v545-pages.html, carte A : « une carte claire, mais qu'on puisse reconnaître les pays ») : plus de visite automatique
  const TOUR = false, cur = TOUR && regs.length > 1 ? regs[reg % regs.length] : null;
  useEffect(() => { if (!TOUR || !ready || !withMap || regs.length < 2 || paused || reduced()) return undefined; const t = setInterval(() => setReg(i => (i + 1) % regs.length), 6000); return () => clearInterval(t); }, [ready, withMap, regs.length, paused, TOUR]);
  useEffect(() => { const m = mapR.current, L = window.L; if (!ready || !m || !L || !cur) return;
    try { m.flyToBounds(L.latLngBounds(cur.gs.map(g => g.c)).pad(cur.gs.length > 1 ? 0.45 : 0.1), { maxZoom: cur.gs.length > 1 ? 5 : 4, duration: reduced() ? 0 : 1.2 }); } catch (e) { /* rien */ } }, [ready, cur]);
  useEffect(() => { if (!withMap) return undefined; let on = true;
    loadLeaflet().then(L => { if (!on || !el.current || mapR.current) return;
      const m = L.map(el.current, { center: [30, 10], zoom: 1.5, minZoom: 1, maxZoom: 6, zoomSnap: 0.5, scrollWheelZoom: false, attributionControl: true, worldCopyJump: true });
      // v546 : fond clair (sombre en mode sombre) avec les noms et frontières des pays, sans relief ni rues
      L.tileLayer("https://{s}.basemaps.cartocdn.com/" + (dark ? "dark_all" : "light_all") + "/{z}/{x}/{y}{r}.png", { subdomains: "abcd", maxZoom: 19, attribution: "© OpenStreetMap · © CARTO" }).addTo(m);
      mapR.current = m; layR.current = L.layerGroup().addTo(m); setReady(true); setTimeout(() => { try { m.invalidateSize(); } catch (e) { /* rien */ } }, 60);
    }).catch(() => { if (on) setErr(true); });
    return () => { on = false; if (mapR.current) { try { mapR.current.stop(); mapR.current.off(); mapR.current.remove(); } catch (e) { /* rien */ } mapR.current = null; } };
  }, [dark, withMap]);
  useEffect(() => { const m = mapR.current, lay = layR.current, L = window.L; if (!ready || !m || !lay || !L) return; lay.clearLayers();
    const pts = groups.filter(g => g.c);
    pts.forEach(g => { const n = g.rs.length, s = Math.min(40, 24 + n * 3);
      // v546 : une épingle par pays = le nombre de PJ, sans drapeau ni halo
      const icon = L.divIcon({ className: "e-pjmap-pt", iconSize: [s, s], iconAnchor: [s / 2, s / 2],
        html: '<span class="e-pjmap-pin" style="width:' + s + "px;height:" + s + 'px"><b>' + n + "</b></span>" });
      const mk = L.marker(g.c, { icon, keyboard: true, title: g.pays + " : " + n + " machine" + (n > 1 ? "s" : "") }).addTo(lay);
      mk.bindTooltip("<b>" + esc(g.pays) + "</b><br>" + g.rs.map(r => esc(r.pj) + (r.depart ? " · départ " + esc(fd(r.depart)) : "")).join("<br>"), { direction: "top", offset: [0, -s / 2] });
      mk.on("click", () => onOpenPj && n === 1 && onOpenPj(g.rs[0].pj)); });
    if (pts.length) { try { m.fitBounds(L.latLngBounds(pts.map(g => g.c)).pad(0.35), { maxZoom: 4 }); } catch (e) { /* rien */ } }
  }, [ready, groups, onOpenPj]);
  const list = <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, overflow: "auto", maxHeight: size === "xl" ? 320 : 240 }}>
    {groups.slice(0, size === "s" ? 4 : 12).map(g => <div key={g.pays} style={{ display: "grid", gridTemplateColumns: "22px minmax(0,1fr) auto", gap: 8, alignItems: "center", padding: "6px 4px", borderBottom: "1px solid " + T.line }}>
      <CountryFlag pays={g.pays} size={16} /><span style={{ minWidth: 0 }}><b style={{ fontWeight: 600, fontSize: 13 }}>{g.pays}</b>
        <span style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 3 }}>{g.rs.slice(0, 4).map(r => <button key={r.pj} type="button" onClick={() => onOpenPj && onOpenPj(r.pj)} aria-label={"Ouvrir " + r.pj} style={{ all: "unset", position: "relative", cursor: "pointer" }}><PjPlate pj={r.pj} etat={r.etat} /></button>)}
          {g.rs.length > 4 && <span style={{ fontSize: 12, color: T.ink500, alignSelf: "center" }}>+{g.rs.length - 4}</span>}</span></span>
      <b style={{ fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{g.rs.length}</b></div>)}
    {!groups.length && <span style={{ fontSize: 13, color: T.ink500 }}>Aucune machine en cours</span>}
    {size === "s" && groups.length > 4 && <span style={{ fontSize: 12, color: T.ink500, paddingTop: 4 }}>et {groups.length - 4} autre{groups.length > 5 ? "s" : ""} pays</span>}
  </div>;
  if (!withMap) return list;
  return <div style={{ display: "grid", gridTemplateColumns: size === "xl" ? "minmax(0,1.6fr) minmax(240px,1fr)" : "minmax(0,1fr)", gap: 12 }}>
    <div style={{ position: "relative", isolation: "isolate", zIndex: 0 }} onMouseEnter={() => regs.length > 1 && setPaused(true)}>
      <div ref={el} className={"e-pjmap" + (dark ? " e-pjmap-dark" : "")} role="img" aria-label={"Carte : machines en cours dans " + groups.length + " pays"} style={{ height: size === "xl" ? 340 : 260, borderRadius: 14, overflow: "hidden", background: dark ? "#1b1f24" : "#eef1f4" }} />
      {err && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 13, color: T.ink500 }}>Carte indisponible (pas de connexion à la bibliothèque)</div>}
      {cur && !err && <><div aria-live="polite" style={{ position: "absolute", left: 10, top: 10, zIndex: 500, background: "color-mix(in srgb, " + T.navy900 + " 78%, transparent)", color: inkOn(T.navy900), borderRadius: 12, padding: "8px 12px", maxWidth: "62%", pointerEvents: "none", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}>
          <b key={cur.id} className="enogia-view-in" style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 600 }}>{cur.label}</b>
          <span style={{ fontSize: 12, opacity: .85 }}>{cur.gs.reduce((n, g) => n + g.rs.length, 0)} PJ · {cur.gs.length} pays · {cur.gs.map(g => g.pays).join(", ")}</span></div>
        <div role="group" aria-label="Régions" style={{ position: "absolute", right: 10, bottom: 10, zIndex: 500, display: "flex", gap: 6, alignItems: "center", background: "color-mix(in srgb, " + T.navy900 + " 62%, transparent)", borderRadius: 999, padding: "6px 8px" }}>
          {regs.map((x, i) => { const on = x.id === cur.id; return <button key={x.id} type="button" aria-pressed={on} aria-label={x.label} title={x.label} onClick={() => { setPaused(true); setReg(i); }}
            style={{ border: "none", cursor: "pointer", height: 8, width: on ? 22 : 8, borderRadius: 99, padding: 0, background: on ? T.amber500 : "color-mix(in srgb, " + inkOn(T.navy900) + " 45%, transparent)", transition: "width var(--e-dur-micro), background var(--e-dur-micro)" }} />; })}
          {paused && <button type="button" onClick={() => setPaused(false)} style={{ border: "none", background: "transparent", color: inkOn(T.navy900), cursor: "pointer", fontSize: 11, fontWeight: 600, padding: "0 2px" }}>reprendre</button>}</div></>}
    </div>
    {size === "xl" ? list : <div style={{ fontSize: 12, color: T.ink500 }}>{groups.map(g => g.pays + " " + g.rs.length).join(" · ")}</div>}
  </div>;
}
