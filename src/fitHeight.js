// v601 (demandé : « les tableaux ne prennent pas toujours toute la taille de page ; pas de barre de défilement sur la page si elle ne sert à rien ») :
// une zone qui défile (tableau, Gantt, calendrier) descend jusqu'au bas de la fenêtre, et pas plus loin.
// Remplace les « calc(100dvh - 170px) » réglés à la main, faux dès que l'en-tête change de hauteur.
// Ce qui est sous la zone (légende, barre de défilement, marges du <main>) est mesuré et gardé visible.
import { useLayoutEffect, useState } from "react";

const num = v => parseFloat(v) || 0;

// Hauteur occupée sous l'élément jusqu'au bas de <main> : frères placés dessous + marges intérieures des parents.
export function spaceBelow(el, stop) {
  let b = 0;
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const p = n.parentElement;
    if (!p) break;
    const nb = n.getBoundingClientRect().bottom;
    for (let s = n.nextElementSibling; s; s = s.nextElementSibling) {
      const r = s.getBoundingClientRect();
      if (r.height > 0 && r.top >= nb - 1) b += r.height + num(getComputedStyle(s).marginTop);
    }
    const cs = getComputedStyle(p);
    b += num(cs.paddingBottom) + num(cs.borderBottomWidth);
    if (p === stop) break;
  }
  return b;
}

// [ref, hauteur] : ref à poser sur la zone qui défile ; hauteur = null tant qu'elle n'est pas mesurée (garder un repli).
export function useFitHeight({ min = 240, slack = 4 } = {}) {
  const [el, setEl] = useState(null);
  const [h, setH] = useState(null);
  useLayoutEffect(() => {
    if (!el || typeof window === "undefined") return undefined;
    let raf = 0;
    const calc = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!el.isConnected) return;
        const main = el.closest("main") || document.body;
        const top = el.getBoundingClientRect().top + window.scrollY;
        const v = Math.max(min, Math.floor(window.innerHeight - top - spaceBelow(el, main) - slack));
        setH(o => (o === v ? o : v));
      });
    };
    calc();
    window.addEventListener("resize", calc);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(calc) : null;
    if (ro) { ro.observe(el.closest("main") || document.body); if (el.parentElement) ro.observe(el.parentElement); }
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", calc); if (ro) ro.disconnect(); };
  }, [el, min, slack]);
  return [setEl, h];
}
