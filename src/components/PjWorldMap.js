// v522 (demandé : « rajouter en widget une carte du monde avec les PJ des chefs de projet qui clignote (léger) ») : les machines en cours sur
// une carte (fond OpenStreetMap France adouci, inversé en mode sombre ; Leaflet chargé à la demande). Un point par PJ, à la couleur de son état, avec un
// halo qui respire doucement (2,4 s ; immobile si « réduire les animations ») ; plusieurs PJ d'un même pays s'écartent en cercle.
// Clic sur un point = la fiche du PJ. Le chef de projet voit ses PJ ; les autres postes voient tous les PJ, avec le chef de projet.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T } from "../theme";
import { getPjMeta, ETAT_META, chefsOf } from "../pjMeta";
import { loadLeaflet, COUNTRY_CENTER } from "../leafletLoad";

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function PjWorldMap({ rows, mine, onOpenPj, height = 260 }) {
  const el = useRef(null), mapR = useRef(null), layR = useRef(null), [ready, setReady] = useState(false), [err, setErr] = useState(false);
  const dark = T.mode === "dark";
  // un point par PJ : centre du pays, écarté en cercle quand plusieurs PJ partagent le pays
  const pts = useMemo(() => {
    const L = (rows || []).filter(r => r && r.pj && r.etat !== "SHIPPED" && r.etat !== "SLOT_LIBRE" && (!mine || mine.has(r.pj)));
    const byC = {}; L.forEach(r => { const m = getPjMeta(r.pj, r), c = COUNTRY_CENTER[String(m.pays || "").trim()]; if (c) (byC[m.pays] = byC[m.pays] || []).push({ r, m, c }); });
    const out = []; Object.values(byC).forEach(G => G.forEach((x, i) => { const n = G.length, a = (i / n) * 2 * Math.PI, d = n > 1 ? 1.4 + n * 0.15 : 0;
      out.push({ ...x, lat: x.c[0] + d * Math.sin(a), lon: x.c[1] + d * Math.cos(a) * 1.3 }); }));
    return { out, missing: L.length - out.length };
  }, [rows, mine]);
  useEffect(() => { let on = true;
    loadLeaflet().then(L => { if (!on || !el.current || mapR.current) return;
      const m = L.map(el.current, { center: [30, 10], zoom: 1.5, minZoom: 1, maxZoom: 8, zoomSnap: 0.5, scrollWheelZoom: false, attributionControl: true, worldCopyJump: true });
      L.tileLayer("https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", { subdomains: "abc", maxZoom: 19, attribution: "© OpenStreetMap France · © contributeurs OpenStreetMap" }).addTo(m); // même fond que la carte du parc SAV ; adouci (et inversé en sombre) par styles.css
      mapR.current = m; layR.current = L.layerGroup().addTo(m); setReady(true); setTimeout(() => { try { m.invalidateSize(); } catch (e) { /* rien */ } }, 60);
    }).catch(() => { if (on) setErr(true); });
    return () => { on = false; if (mapR.current) { try { mapR.current.stop(); mapR.current.off(); mapR.current.remove(); } catch (e) { /* rien */ } mapR.current = null; } };
  }, [dark]);
  useEffect(() => { const m = mapR.current, lay = layR.current, L = window.L; if (!ready || !m || !lay || !L) return; lay.clearLayers();
    pts.out.forEach(({ r, m: meta, lat, lon }) => { const em = ETAT_META[r.etat] || ETAT_META["NOT ORDERED"], col = em ? em.bar : T.accentInk;
      const icon = L.divIcon({ className: "e-pjmap-pt", iconSize: [18, 18], iconAnchor: [9, 9], html: '<span class="e-pjmap-halo" style="background:' + esc(col) + '"></span><span class="e-pjmap-dot" style="background:' + esc(col) + '"></span>' });
      const chef = chefsOf(meta).filter(c => c && c !== "—").join(", ");
      const mk = L.marker([lat, lon], { icon, keyboard: true, title: r.pj + (meta.nomProjet && meta.nomProjet !== "—" ? " · " + meta.nomProjet : "") }).addTo(lay);
      mk.bindTooltip("<b>" + esc(r.pj) + "</b> " + esc(meta.nomProjet && meta.nomProjet !== "—" ? meta.nomProjet : "") + "<br>" + esc(em ? em.label : "") + (chef ? " · " + esc(chef) : "") + (meta.pays ? " · " + esc(meta.pays) : ""), { direction: "top", offset: [0, -8] });
      mk.on("click", () => onOpenPj && onOpenPj(r.pj)); });
    if (pts.out.length) { try { m.fitBounds(L.latLngBounds(pts.out.map(p => [p.lat, p.lon])).pad(0.5), { maxZoom: 4 }); } catch (e) { /* rien */ } }
  }, [ready, pts, onOpenPj]);
  return <div style={{ position: "relative" }}>
    <div ref={el} className={"e-pjmap" + (dark ? " e-pjmap-dark" : "")} role="img" aria-label={"Carte : " + pts.out.length + " machine" + (pts.out.length > 1 ? "s" : "") + " en cours"} style={{ height, borderRadius: 14, overflow: "hidden", background: dark ? "#1b1f24" : "#eef1f4" }} />
    {err && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 13, color: T.ink500 }}>Carte indisponible (pas de connexion à la bibliothèque)</div>}
    {pts.missing > 0 && <div style={{ fontSize: 12, color: T.ink500, marginTop: 6 }}>{pts.missing} PJ sans pays connu, pas sur la carte</div>}
  </div>;
}
