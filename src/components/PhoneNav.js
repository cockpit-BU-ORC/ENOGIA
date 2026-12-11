// v836 (maquette maquettes-design/v836-telephone.html validée : « Go, lot 1 ») : le menu au téléphone (≤ 700 px).
// En bas : Accueil, trois entrées choisies par chacun, « Plus ». « Plus » (et le ☰ de la barre du haut) ouvre une feuille qui monte
// du bas : tout le menu par rubrique, une recherche, et « ＋ » pour mettre une entrée dans le menu du bas (au plus 3).
// Le choix est gardé pour la personne sur cet appareil (localStorage enogia_phone_nav_<adresse>) ; au départ il suit le poste
// (phoneDefaults). Le nombre d'une entrée s'écrit en gris, en rouge seulement pour un retard (V736) ; Demandes n'est pas imposée.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZF as FZ, navTokens } from "../theme";
import { NavIcon } from "./SharedUI";

export const PHONE_SLOTS = 3;
const keyOf = email => "enogia_phone_nav_" + String(email || "").toLowerCase();
// entrées de départ selon le poste (profiles.js), complétées dans l'ordre du menu
const BY_ROLE = { testeur: ["tests", "planning", "passport"], resptest: ["tests", "planning", "passport"], sav: ["sav", "planning", "passport"],
  cdp: ["planning", "passport", "projets"], atelier: ["prodatelier", "planning", "tests"], turbines: ["turbines", "planning", "achats"],
  achats: ["achats", "planning", "passport"], direction: ["planning", "pilotage", "passport"] };
// toutes les entrées du menu (hors Accueil), dans l'ordre, avec leur rubrique
export function phoneItems(tree) {
  const out = [];
  (tree || []).forEach(g => (g.items || []).forEach(it => { if (it && it.id && it.id !== "home") out.push({ ...it, g: g.g }); }));
  return out;
}
export function phoneDefaults(items, role) {
  const ids = items.map(i => i.id), want = (BY_ROLE[role] || ["planning", "passport", "tests"]).filter(id => ids.includes(id));
  ids.forEach(id => { if (want.length < PHONE_SLOTS && !want.includes(id)) want.push(id); });
  return want.slice(0, PHONE_SLOTS);
}
export function readPins(email) { try { const v = JSON.parse(localStorage.getItem(keyOf(email)) || "null"); return Array.isArray(v) ? v : null; } catch (e) { return null; } }
function savePins(email, ids) { try { localStorage.setItem(keyOf(email), JSON.stringify(ids)); } catch (e) { /* stockage plein ou refusé : le choix reste pour la séance */ } }
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function Count({ it, inSheet }) {
  if (!it.badge) return null;
  return <span aria-hidden="true" style={inSheet ? { fontSize: FZ.xs, fontWeight: 600, color: it.late ? T.red600 : T.ink500 }
    : { position: "absolute", top: 4, left: "calc(50% + 8px)", fontSize: FZ.xs, fontWeight: 600, lineHeight: 1, color: it.late ? T.red600 : "inherit", opacity: it.late ? 1 : .8 }}>{it.badge > 99 ? "99+" : it.badge}</span>;
}

export function PhoneNav({ tree, email, role, open, setOpen }) {
  const items = useMemo(() => phoneItems(tree), [tree]), NAV = navTokens();
  const [pins, setPins] = useState(() => readPins(email));
  useEffect(() => { setPins(readPins(email)); }, [email]);
  const ids = items.map(i => i.id);
  const chosen = (pins || phoneDefaults(items, role)).filter(id => ids.includes(id)).slice(0, PHONE_SLOTS);
  const home = ((tree || [])[0] || { items: [] }).items.find(i => i.id === "home");
  const bar = [home, ...chosen.map(id => items.find(i => i.id === id))].filter(Boolean);
  const moreOn = open || !bar.some(i => i.on);
  const pin = id => { const cur = chosen.slice(); const i = cur.indexOf(id);
    if (i >= 0) cur.splice(i, 1); else { if (cur.length >= PHONE_SLOTS) cur.shift(); cur.push(id); }
    setPins(cur); savePins(email, cur); };
  return (<>
    <nav className="e-phone-nav" aria-label="Menu du bas" style={{ fontFamily: T.font, background: NAV.bg, color: NAV.ink, borderTop: "1px solid " + NAV.border, "--pn-on": NAV.inkOn, "--pn-mark": NAV.mark === "currentColor" ? NAV.inkOn : NAV.mark }}>
      {bar.map(it => <button key={it.id} type="button" className={"e-pn-btn" + (it.on && !open ? " on" : "")} aria-current={it.on && !open ? "page" : undefined}
        aria-label={it.l + (it.badge ? " (" + it.badge + (it.late ? " en retard" : "") + ")" : "")} onClick={() => { setOpen(false); it.go(); }}>
        <NavIcon name={it.icon || "circle"} size={22} /><span className="e-pn-lab">{it.id === "passport" ? "Passeport" : it.l}</span><Count it={it} /></button>)}
      <button type="button" className={"e-pn-btn" + (moreOn ? " on" : "")} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
        <NavIcon name="more" size={22} /><span className="e-pn-lab">Plus</span></button>
    </nav>
    {open && <PhoneSheet items={items} chosen={chosen} pin={pin} onClose={() => setOpen(false)} />}
  </>);
}

function PhoneSheet({ items, chosen, pin, onClose }) {
  const [q, setQ] = useState(""), box = useRef(null);
  useEffect(() => {
    const key = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key); const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [onClose]);
  const k = norm(q.trim());
  const list = k ? items.filter(it => norm(it.l + " " + (it.subs || []).map(s => s.l).join(" ")).includes(k)) : items;
  const groups = [];
  list.forEach(it => { let g = groups.find(x => x.g === it.g); if (!g) { g = { g: it.g, items: [] }; groups.push(g); } g.items.push(it); });
  const go = f => { onClose(); f(); };
  return createPortal(<div className="e-pn-layer">
    <div className="e-pn-dim" aria-hidden="true" onClick={onClose} />
    <div ref={box} className="e-pn-sheet" role="dialog" aria-modal="true" aria-label="Tout le menu" style={{ background: T.card, color: T.ink900, fontFamily: T.font }}>
      <div className="e-pn-head">
        <label className="e-pn-search" style={{ background: T.surfaceAlt, color: T.ink500 }}>
          <NavIcon name="search" size={18} />
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Aller à une page" aria-label="Chercher une page du menu" style={{ color: T.ink900 }} />
        </label>
        <button type="button" className="e-pn-close" onClick={onClose} aria-label="Fermer le menu" style={{ color: T.ink700 }}><NavIcon name="close" size={20} /></button>
      </div>
      <div className="e-pn-list">
        {groups.map(g => <div key={g.g || "-"} role="group" aria-label={g.g || "Pages"}>
          {g.g && <div className="e-pn-grp" style={{ color: T.ink500 }}>{g.g}</div>}
          {g.items.map(it => { const on = chosen.includes(it.id);
            return <div key={it.id} className="e-pn-row" style={{ borderColor: T.line }}>
              <button type="button" className="e-pn-go" onClick={() => go(it.go)} aria-current={it.on ? "page" : undefined} style={{ color: T.ink900, fontWeight: it.on ? 600 : 500 }}>
                <span style={{ color: T.ink500, display: "inline-flex" }}><NavIcon name={it.icon || "circle"} size={20} /></span>
                <span className="e-pn-txt">{it.l}{it.subs && it.subs.length > 1 && <small style={{ color: T.ink500 }}>{it.subs.map(s => s.l).join(", ")}</small>}</span>
                <Count it={it} inSheet /></button>
              <button type="button" className={"e-pn-pin" + (on ? " on" : "")} aria-pressed={on} onClick={() => pin(it.id)}
                aria-label={(on ? "Retirer " : "Mettre ") + it.l + (on ? " du menu du bas" : " dans le menu du bas")}
                style={{ borderColor: on ? T.ink900 : T.line, color: on ? T.ink900 : T.ink700 }}>{on ? "Dans le menu" : <NavIcon name="plus" size={16} />}</button>
            </div>; })}
        </div>)}
        {!groups.length && <p style={{ color: T.ink500, fontSize: FZ.sm, margin: "16px 4px" }}>Aucune page ne s'appelle ainsi</p>}
        <p style={{ color: T.ink500, fontSize: FZ.xs, margin: "14px 4px 4px" }}>« ＋ » met une page dans le menu du bas (3 au plus) ; ce choix est gardé sur ce téléphone</p>
      </div>
    </div>
  </div>, document.body);
}
