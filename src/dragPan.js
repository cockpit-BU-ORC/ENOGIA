// v661 (demandé : « je n'arrive pas à défiler vers la droite ou la gauche » dans le Calendrier) : faire glisser une zone qui défile
// (Calendrier, Gantt) à la souris, collé au pointeur ; au-delà de 6 px ce n'est plus un clic (le clic qui suit est annulé).
// Au doigt, le défilement natif suffit. Renvoie une fonction de nettoyage.
import { axeOf } from "./pan";

export function attachDragPan(el) {
  if (!el) return () => {};
  let st = null;
  const down = e => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    if (e.target.closest && e.target.closest("input,select,textarea,[contenteditable=true]")) return;
    st = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop, on: false, id: e.pointerId };
  };
  const move = e => {
    if (!st || e.pointerId !== st.id) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.on) { if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; st.on = true; st.ax = axeOf(dx, dy); el.style.cursor = "grabbing"; try { el.setPointerCapture(st.id); } catch (err) { /* déjà relâché */ } }
    if (st.ax !== "y") el.scrollLeft = st.l - dx; if (st.ax !== "x") el.scrollTop = st.t - dy; // v782 : sens verrouillé (axeOf)
  };
  const up = () => {
    if (!st) return;
    if (st.on) { el.style.cursor = ""; const stop = ev => { ev.stopPropagation(); ev.preventDefault(); }; el.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 0); }
    st = null;
  };
  el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
}
