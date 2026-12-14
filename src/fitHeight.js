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
    const nb = n.getBoundingClientRect().bottom, cs = getComputedStyle(p);
    const gap = /flex|grid/.test(cs.display) ? num(cs.rowGap) : 0; // v662 : l’écart (gap) d’un conteneur flex / grille compte aussi
    for (let s = n.nextElementSibling; s; s = s.nextElementSibling) {
      const r = s.getBoundingClientRect();
      if (r.height > 0 && r.top >= nb - 1) b += r.height + num(getComputedStyle(s).marginTop) + gap;
    }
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
    // v669 : une mesure déjà prévue n’est plus annulée (un observateur qui se déclenche à chaque image l’empêchait de jamais avoir lieu)
    const calc = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!el.isConnected) return;
        const main = el.closest("main") || document.body;
        const top = el.getBoundingClientRect().top + window.scrollY;
        // v662 (« supprimer au max les défilements inutiles, comme sur Configurations du parc machines ») : sur une fenêtre basse, le minimum
        // ne dépasse pas 40 % de la hauteur, sinon la page défile en plus de la zone (deux barres)
        // v857 (téléphone couché, ≤ 500 px de haut) : la place restante sous l’en-tête n’y laisse qu’une ligne ; la zone prend alors toute
        // la hauteur sous la barre du haut, et un défilement de la page l’amène en plein écran
        const bar = document.getElementById("enogia-bar"), barH = bar && getComputedStyle(bar).position === "sticky" ? bar.offsetHeight : 0;
        const lo = window.innerHeight <= 500 ? Math.max(160, window.innerHeight - barH - 16) : Math.min(min, Math.round(window.innerHeight * 0.4));
        const v = Math.max(lo, Math.floor(window.innerHeight - top - spaceBelow(el, main) - slack));
        setH(o => (o === v ? o : v));
      });
    };
    calc();
    window.addEventListener("resize", calc);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(calc) : null;
    // v662 : l’en-tête au-dessus prend sa hauteur après coup (polices, barre d’outils qui passe à la ligne) : on observe aussi les
    // parents proches et on recalcule une fois les polices chargées, sinon la page garde quelques pixels à défiler
    if (ro) { ro.observe(el.closest("main") || document.body); for (let p = el.parentElement, k = 0; p && k < 4 && p !== document.body; p = p.parentElement, k++) ro.observe(p); }
    let alive = true; if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (alive) calc(); });
    const t = setTimeout(calc, 400);
    return () => { alive = false; clearTimeout(t); cancelAnimationFrame(raf); window.removeEventListener("resize", calc); if (ro) ro.disconnect(); };
  }, [el, min, slack]);
  return [setEl, h];
}
