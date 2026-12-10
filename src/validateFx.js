// v524 (maquette v522-animations-validation.html, choix « A B E F ») : petites animations de validation, sans bibliothèque.
//   A · checkOn(bouton)        : une coche verte se dessine sur le bouton qu'on vient d'appuyer (signer, cocher, fait) — 600 ms
//   B · stampOn(élément, mot)  : un tampon « VALIDÉ » se pose sur le document validé (PV, RAI, fiche de lancement de fab) — 1,6 s
//   E · burstAt(élément)       : la coche avec huit étincelles aux couleurs des étapes (RAI acceptée, machine expédiée) — 900 ms
//   F · le message qui dit ce qui reste : notify(texte, "ok") (déjà en place) ; validated() enchaîne B ou E et F.
// Tout passe par des éléments ajoutés au <body> puis retirés ; « réduire les animations » = rien ne bouge (le message reste).
import { useEffect, useRef } from "react";
import { notify } from "./components/SharedUI";

const calm = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return true; } };
const rectOf = el => { try { return el && el.getBoundingClientRect ? el.getBoundingClientRect() : null; } catch (e) { return null; } };
const layer = (cls, r, w, h, html) => { const d = document.createElement("div"); d.className = "e-vfx " + cls; d.setAttribute("aria-hidden", "true");
  d.style.left = Math.round(r.left + r.width / 2 - w / 2) + "px"; d.style.top = Math.round(r.top + r.height / 2 - h / 2) + "px"; d.style.width = w + "px"; d.style.height = h + "px"; d.innerHTML = html; document.body.appendChild(d); return d; };
const CHECK = '<svg viewBox="0 0 24 24" width="60%" height="60%"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function checkOn(el) { const r = rectOf(el); if (!r || calm()) return; const s = Math.max(24, Math.min(40, r.height + 4));
  const d = layer("e-vfx-check", r, s, s, CHECK); setTimeout(() => d.remove(), 700); }
export function stampOn(el, word = "VALIDÉ") { const r = rectOf(el); if (!r || calm()) return;
  const box = { left: r.left + r.width - 190, top: r.top + 18, width: 160, height: 52 };
  const d = layer("e-vfx-stamp", box, 160, 52, "<span>" + String(word).replace(/[<>&]/g, "") + "</span>"); setTimeout(() => d.remove(), 2700); }
export function burstAt(el) { const r = rectOf(el) || { left: window.innerWidth / 2 - 20, top: window.innerHeight / 2 - 20, width: 40, height: 40 }; if (calm()) return;
  const d = layer("e-vfx-burst", r, 64, 64, '<i class="e-vfx-dot">' + CHECK + "</i>" + [0, 1, 2].map(i => '<span class="e-vfx-ring" style="--s:' + (2.2 + i) + ';animation:eFxRing ' + (0.7 + i * 0.25) + "s cubic-bezier(.2,.7,.3,1) " + (i * 0.08) + 's forwards"></span>').join("")); // v653 : ondes (n° 7)
  const C = ["#8ECAE6", "#1D3557", "#FFB703", "#2A9D8F", "#2D6A4F", "#F9A620", "#8ECAE6", "#2A9D8F"]; // v794 : couleurs des étapes (A2)
  C.forEach((c, i) => { const a = i / 8 * Math.PI * 2, s = document.createElement("span"); s.className = "e-vfx-sp"; s.style.background = c; s.style.setProperty("--x", Math.round(Math.cos(a) * 70) + "px"); s.style.setProperty("--y", Math.round(Math.sin(a) * 56) + "px"); d.appendChild(s); });
  setTimeout(() => d.remove(), 1500); }
// un document vient d'être validé : tampon (ou étincelles pour un grand moment) + le message qui dit ce qui reste
export function validated({ el, text, big, word }) { if (big) burstAt(el); else stampOn(el, word); if (text) notify(text, "ok"); }

// ── v653 (maquette v653-animations, « toutes les 10 » ; reprises de la page Onboarding RH) ───────────────────────────
// Rejoue une animation de styles.css sur un élément (classe retirée puis remise) ; vars = variables CSS (couleur du halo, du flash).
export function fxPlay(el, cls, vars) {
  if (!el || calm()) return; if (vars) Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el.__fxT); el.__fxT = setTimeout(() => el.classList.remove(cls), 2200);
}
// Crochet : rejoue l'animation quand la valeur change (jamais au premier affichage) ; when(avant, après) filtre (ex. seulement en hausse)
export function useFxOnChange(value, cls, when, vars) {
  const ref = useRef(null), prev = useRef(value);
  useEffect(() => { const p = prev.current; prev.current = value; if (p !== value && (!when || when(p, value))) fxPlay(ref.current, cls, vars); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement quand la valeur change
  return ref;
}
// 1 · case qui rebondit : toute case à cocher du site, quand on la coche (un seul écouteur pour tout le site)
export function installCheckboxFx() {
  if (typeof document === "undefined" || document.__eFxBox) return; document.__eFxBox = true;
  document.addEventListener("change", e => { const t = e.target; if (t && t.type === "checkbox" && t.checked) fxPlay(t, "e-fx-box"); }, true);
}
// 5 · « +1 » qui monte au-dessus d'un élément (tâche faite, test réussi)
export function riseAt(el, text = "+1") {
  const r = rectOf(el); if (!r || calm()) return; const d = document.createElement("span"); d.className = "e-vfx-rise"; d.setAttribute("aria-hidden", "true");
  d.textContent = text; d.style.left = Math.round(r.left + r.width / 2) + "px"; d.style.top = Math.round(r.top - 6) + "px"; document.body.appendChild(d); setTimeout(() => d.remove(), 1700);
}
// 8 · confettis : moments rares (machine expédiée)
export function confetti() {
  if (typeof document === "undefined" || calm()) return; const L = document.createElement("div"); L.className = "e-vfx-conf"; L.setAttribute("aria-hidden", "true");
  const C = ["#8ECAE6", "#1D3557", "#FFB703", "#2A9D8F", "#F9A620", "#E15759"]; // v794
  for (let i = 0; i < 48; i++) { const p = document.createElement("i"); p.style.left = Math.random() * 100 + "%"; p.style.width = 6 + Math.random() * 5 + "px"; p.style.height = 8 + Math.random() * 6 + "px"; p.style.background = C[i % C.length];
    p.style.setProperty("--sx", (Math.random() - 0.5) * 70 + "px"); p.style.setProperty("--r", Math.random() * 720 + "deg"); p.style.setProperty("--t", 1.6 + Math.random() * 1.3 + "s"); p.style.setProperty("--dl", Math.random() * 0.4 + "s"); L.appendChild(p); }
  document.body.appendChild(L); setTimeout(() => L.remove(), 3600);
}
// 10 · message de félicitations (publication, import, point de la semaine) ; « réduire les animations » : le message simple
export function celebrate({ title, sub, card, ink }) {
  if (calm() || typeof document === "undefined") { notify(title + (sub ? " · " + sub : ""), "ok"); return; }
  const d = document.createElement("div"); d.className = "e-vfx-toast"; d.setAttribute("role", "status");
  if (card) d.style.setProperty("--tc", card); if (ink) d.style.setProperty("--ti", ink);
  const esc = t => String(t || "").replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
  d.innerHTML = '<span>' + CHECK.replace('stroke="#fff"', 'stroke="#3B6620"') + '</span><span><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
  document.body.appendChild(d); setTimeout(() => d.remove(), 3100);
}
// v672 (demandé : « il doit y avoir plus d'animation quand je mets une nouvelle info ») : champ enregistré = pulsation + « ✓ » qui monte
export function savedAt(el, text = "✓") { if (!el) return; fxPlay(el, "e-fx-pulse"); riseAt(el, text); }
