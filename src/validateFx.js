// v524 (maquette v522-animations-validation.html, choix « A B E F ») : petites animations de validation, sans bibliothèque.
//   A · checkOn(bouton)        : une coche verte se dessine sur le bouton qu'on vient d'appuyer (signer, cocher, fait) — 600 ms
//   B · stampOn(élément, mot)  : un tampon « VALIDÉ » se pose sur le document validé (PV, RAI, fiche de lancement de fab) — 1,6 s
//   E · burstAt(élément)       : la coche avec huit étincelles aux couleurs des étapes (RAI acceptée, machine expédiée) — 900 ms
//   F · le message qui dit ce qui reste : notify(texte, "ok") (déjà en place) ; validated() enchaîne B ou E et F.
// Tout passe par des éléments ajoutés au <body> puis retirés ; « réduire les animations » = rien ne bouge (le message reste).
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
  const d = layer("e-vfx-stamp", box, 160, 52, "<span>" + String(word).replace(/[<>&]/g, "") + "</span>"); setTimeout(() => d.remove(), 1700); }
export function burstAt(el) { const r = rectOf(el) || { left: window.innerWidth / 2 - 20, top: window.innerHeight / 2 - 20, width: 40, height: 40 }; if (calm()) return;
  const d = layer("e-vfx-burst", r, 64, 64, '<i class="e-vfx-dot">' + CHECK + "</i>");
  const C = ["#A8D5E2", "#0D3B66", "#F4D35E", "#548C2F", "#104911", "#F9A620", "#A8D5E2", "#548C2F"];
  C.forEach((c, i) => { const a = i / 8 * Math.PI * 2, s = document.createElement("span"); s.className = "e-vfx-sp"; s.style.background = c; s.style.setProperty("--x", Math.round(Math.cos(a) * 70) + "px"); s.style.setProperty("--y", Math.round(Math.sin(a) * 56) + "px"); d.appendChild(s); });
  setTimeout(() => d.remove(), 1000); }
// un document vient d'être validé : tampon (ou étincelles pour un grand moment) + le message qui dit ce qui reste
export function validated({ el, text, big, word }) { if (big) burstAt(el); else stampOn(el, word); if (text) notify(text, "ok"); }
