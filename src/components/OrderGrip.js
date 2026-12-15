import React from "react";
import { T } from "../theme";

// v864 (audit Tests V758, resté à faire : « l'ordre se change aussi en glissant la poignée ⋮⋮ ») : poignée d'ordre d'une ligne,
// visible au survol (e-act, toujours au doigt) ; glisser la ligne (usePointerDnD, la ligne porte data-order-row) ou flèches
// haut / bas au clavier. dropLine : trait d'encre là où la ligne va se poser.
export function OrderGrip({ dnd, payload, label, onStep }) {
  return (<span role="button" tabIndex={0} className="e-act" aria-label={label + " (glisser, ou flèches haut / bas)"} title="Glisser pour changer l'ordre (ou flèches haut / bas)"
    {...dnd.dragProps(payload, { ghost: el => el.closest("[data-order-row]") })}
    onClick={e => e.stopPropagation()}
    onKeyDown={e => { if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return; e.preventDefault(); e.stopPropagation(); onStep(e.key === "ArrowUp" ? -1 : 1); }}
    style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 24, minHeight: 24, cursor: "grab", color: T.ink500, fontSize: 14, letterSpacing: -2, touchAction: "none", userSelect: "none" }}>⋮⋮</span>);
}
export const dropLine = (dnd, key, i) => (dnd.drag && dnd.over === key ? { boxShadow: (dnd.drag.i < i ? "inset 0 -2px 0 " : "inset 0 2px 0 ") + T.ink900 } : {});
