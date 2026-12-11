// v812 (maquette maquettes-design/v812-actions-lisibles.html validée : « Oui, go maquette ») — une action qui fait avancer un document
// (signer, valider, clôturer) se montre en grand, seulement quand elle attend la personne :
// · ActionDock : barre collée en bas de la zone qui défile — ce qui reste à faire en mots, l'avancement, une seule action pleine (44 px)
//   qui dit ce qu'elle fait, les actions rares en texte à côté ;
// · NextStep : page vide ou presque — la prochaine étape au centre (quoi, pourquoi, qui a déjà signé) et la même action.
import React from "react";
import { T, FZ, btn } from "../theme";

const bigBtn = () => ({ ...btn("pri", "md"), minHeight: 44, padding: "0 20px", fontSize: 15, fontWeight: 600 });

function Main({ action }) {
  if (!action) return null;
  return <button type="button" onClick={action.onClick} disabled={!!action.disabled} title={action.disabled ? action.hint : undefined} style={{ ...bigBtn(), ...(action.disabled ? { opacity: 0.5, cursor: "default" } : {}) }}>{action.label}</button>;
}

// Avancement en traits : done sur total (fait = vert, à faire = filet)
export function StepTicks({ done = 0, total = 0, label }) {
  if (!total) return null;
  return <span role="img" aria-label={label || done + " sur " + total} style={{ display: "flex", gap: 4, marginTop: 6, maxWidth: 220 }}>
    {Array.from({ length: total }, (_, i) => <i key={i} style={{ height: 4, flex: 1, borderRadius: 2, background: i < done ? T.emerald600 : T.line }} />)}</span>;
}

// title : ce qui reste, en mots ; sub : précision (pour qui on signe, pourquoi c'est bloqué) ; done / total : traits d'avancement ;
// action : { label, onClick, disabled, hint } ; children : actions rares (texte) posées avant l'action pleine.
export function ActionDock({ title, sub, done, total, action, children, label = "Action à faire" }) {
  return <section aria-label={label} className="e-dock" style={{ gridColumn: "1 / -1", position: "sticky", bottom: 0, zIndex: 5, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px 14px",
    padding: "12px 16px", margin: "14px 0 0", background: T.card, border: "1px solid " + T.line, borderRadius: 12 }}>
    <div style={{ flex: "1 1 240px", minWidth: 0 }}>
      <b style={{ display: "block", fontSize: 15, fontWeight: 600, color: T.ink900 }}>{title}</b>
      {sub && <span className="e-dock-sub" style={{ fontSize: FZ.sm, color: T.ink500 }}>{sub}</span>}
      <span className="e-dock-ticks"><StepTicks done={done} total={total} /></span>
      {action && action.disabled && action.hint && <span style={{ display: "block", fontSize: FZ.sm, color: T.ink700, marginTop: 4 }}>{action.hint}</span>}
    </div>
    {children && <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>{children}</span>}
    <Main action={action} />
  </section>;
}

// Action rare de la barre : texte, 44 px de haut
export function DockLink({ children, ...rest }) {
  return <button type="button" {...rest} style={{ border: "none", background: "transparent", color: T.ink700, fontFamily: T.font, fontSize: 14, fontWeight: 500, minHeight: 44, padding: "0 10px", cursor: "pointer", whiteSpace: "nowrap" }}>{children}</button>;
}

// kicker : « Prochaine étape » ; who : [{ l, done }] ; action : comme ActionDock
export function NextStep({ kicker = "Prochaine étape", title, text, who, action, children }) {
  return <section aria-label={kicker} style={{ display: "grid", placeItems: "center", padding: "28px 16px", minHeight: 220 }}>
    <div style={{ maxWidth: 440, textAlign: "center" }}>
      <span style={{ fontSize: FZ.sm, color: T.ink500 }}>{kicker}</span>
      <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 22, lineHeight: 1.25, margin: "6px 0 8px", color: T.ink900 }}>{title}</h3>
      {text && <p style={{ color: T.ink700, margin: "0 0 16px", fontSize: 14 }}>{text}</p>}
      {who && who.length > 0 && <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {who.map(w => <span key={w.l} style={{ border: "1px solid " + (w.done ? T.emerald600 : T.line), color: w.done ? T.emerald600 : T.ink700, borderRadius: 999, padding: "3px 10px", fontSize: FZ.sm }}>{w.done ? "✓ " : ""}{w.l}</span>)}</div>}
      <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap", alignItems: "center" }}>{children}<Main action={action} /></div>
      {action && action.disabled && action.hint && <p style={{ fontSize: FZ.sm, color: T.ink700, margin: "8px 0 0" }}>{action.hint}</p>}
    </div>
  </section>;
}
