// v716 (audit V690, A4) : chiffre qui se compte en 300 ms (ease-out), avec la barre qui l'accompagne.
// fromZero : à la première apparition, part de 0 ; ensuite, part de la valeur affichée quand la valeur change.
// ref (facultatif) : ne commence qu'une fois l'élément à l'écran (une page qui garde ses étapes montées, comme le passeport).
// Immobile si « réduire les animations ».
import { useEffect, useRef, useState } from "react";

export const COUNT_MS = 300;
export const reduceMotion = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
export const easeOut = p => 1 - Math.pow(1 - p, 3);
export const countAt = (from, to, p) => Math.round(from + (to - from) * easeOut(Math.max(0, Math.min(1, p))));

export function useCountUp(to, fromZero, ref) {
  const n = Number(to) || 0, calm = reduceMotion(), start = fromZero && !calm ? 0 : n;
  const [v, setV] = useState(start), cur = useRef(start);
  const [seen, setSeen] = useState(!ref || calm || typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (seen || !ref || !ref.current) return undefined;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }); // à chaque rendu tant que rien n'est vu : l'élément peut n'apparaître qu'avec les données
  useEffect(() => {
    if (!seen) return undefined;
    const from = cur.current; cur.current = n;
    if (from === n || reduceMotion()) { setV(n); return undefined; }
    let raf, t0;
    const f = t => { if (t0 == null) t0 = t; const p = (t - t0) / COUNT_MS; setV(countAt(from, n, p)); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [n, seen]);
  return v;
}
