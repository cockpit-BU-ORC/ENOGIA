// v869 : activer la connexion sans internet sur cet appareil (menu du compte) — code personnel, Windows Hello / empreinte en plus
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, FZ, glassPanel } from "../theme";
import { Btn, NavIcon } from "./SharedUI";
import { askConfirm } from "../confirm";
import { AF } from "../autoFocusOk";
import { dateWords } from "../dateWords";
import { readEnroll, enroll, weakCode, helloAvailable, helloEnroll, forget, expiresAt, MAX_FAILS, VALID_DAYS } from "../offlineLogin";

const isoDay = ms => { const d = new Date(ms); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const inpS = () => ({ minHeight: 44, boxSizing: "border-box", width: "100%", border: "1px solid " + T.line, borderRadius: 10, padding: "8px 12px", fontFamily: T.font, fontSize: 18, letterSpacing: ".2em", background: T.card, color: T.ink900 });

export function OfflineLoginSetup({ user, onClose }) {
  const mine = () => { const e = readEnroll(); return e && e.uid === user.uid ? e : null; };
  const [enr, setEnr] = useState(mine);
  const [mode, setMode] = useState(() => (mine() ? "status" : "code"));
  const [a, setA] = useState(""), [b, setB] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [canHello, setCanHello] = useState(false);
  const online = typeof navigator === "undefined" || navigator.onLine !== false;
  const id = useRef("e-offset-" + Math.random().toString(36).slice(2)).current;
  useEffect(() => { helloAvailable().then(setCanHello); }, []);
  useEffect(() => { const k = e => { if (e.key === "Escape" && !busy) { e.stopPropagation(); onClose(); } }; document.addEventListener("keydown", k, true); return () => document.removeEventListener("keydown", k, true); }, [busy, onClose]);
  const save = async e => {
    e.preventDefault(); if (busy) return;
    const w = weakCode(a); if (w) { setErr(w); return; }
    if (a !== b) { setErr("Les deux codes ne sont pas les mêmes"); return; }
    setBusy(true); setErr("");
    try { setEnr(await enroll(user, a)); setA(""); setB(""); setMode(canHello ? "hello" : "done"); } catch (x) { setErr((x && x.message) || "L'activation n'a pas abouti"); }
    setBusy(false);
  };
  const addHello = async () => {
    setBusy(true); setErr("");
    try { await helloEnroll(user); setEnr(mine()); setMode("done"); } catch (x) { setErr(x && x.name === "NotAllowedError" ? "Windows Hello / l'empreinte a été annulé" : (x && x.message) || "Windows Hello / l'empreinte n'a pas pu être ajouté"); }
    setBusy(false);
  };
  const off = async () => {
    if (!(await askConfirm({ title: "Désactiver la connexion sans internet ?", message: "Sur cet appareil, il faudra de nouveau internet et Google pour se connecter. Votre session actuelle reste ouverte.", confirmLabel: "Désactiver", danger: true }))) return;
    forget(); setEnr(null); setMode("code");
  };
  const until = dateWords(isoDay(expiresAt(user)));
  const p = { margin: "0 0 10px", fontSize: FZ.sm, color: T.ink700, lineHeight: 1.5 };
  const codeForm = <form onSubmit={save} style={{ display: "grid", gap: 10 }}>
    {!online && <div role="alert" style={{ ...p, padding: "2px 0 2px 12px", borderLeft: "2px solid " + T.red500 }}>Pas d'internet : l'activation se fait avec du réseau.</div>}
    <label style={{ display: "grid", gap: 4, fontSize: FZ.sm, fontWeight: 500, color: T.ink700 }}>Code personnel (6 à 12 chiffres)
      <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={12} value={a} autoFocus={AF} onChange={e => { setA(e.target.value.replace(/\D/g, "")); setErr(""); }} style={inpS()} /></label>
    <label style={{ display: "grid", gap: 4, fontSize: FZ.sm, fontWeight: 500, color: T.ink700 }}>Le même code, une deuxième fois
      <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={12} value={b} onChange={e => { setB(e.target.value.replace(/\D/g, "")); setErr(""); }} style={inpS()} /></label>
    {err && <div role="alert" style={{ fontSize: FZ.sm, color: T.red600 }}>{err}</div>}
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap", marginTop: 6 }}>
      <Btn v="ghost" onClick={() => (enr ? setMode("status") : onClose())} disabled={busy}>Annuler</Btn>
      <Btn v="pri" type="submit" disabled={busy || !online || a.length < 6 || b.length < 6} title={!online ? "Il faut du réseau pour activer" : a.length < 6 || b.length < 6 ? "Tapez deux fois un code de 6 chiffres au moins" : undefined}>{busy ? "Préparation… (environ 1 s)" : enr ? "Changer le code" : "Activer sur cet appareil"}</Btn>
    </div>
  </form>;
  return createPortal(<div role="dialog" aria-modal="true" aria-labelledby={id} onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }}
    style={{ position: "fixed", inset: 0, zIndex: 10050, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, fontFamily: T.font }}>
    <div className="enogia-modal-pop" style={{ ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowLg, width: "min(460px,100%)", boxSizing: "border-box", maxHeight: "calc(100dvh - 32px)", overflowY: "auto", padding: "20px 22px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <NavIcon name="wifiOff" size={18} /><div id={id} style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 16, lineHeight: 1.3, flex: 1 }}>Connexion sans internet</div>
        <button type="button" aria-label="Fermer" onClick={onClose} disabled={busy} style={{ border: "none", background: "transparent", color: T.ink500, cursor: "pointer", minWidth: 32, minHeight: 32, display: "grid", placeItems: "center", borderRadius: 8 }}><NavIcon name="close" size={16} /></button>
      </div>
      {mode === "code" && <>
        <p style={p}>{enr ? "Choisissez un nouveau code." : "Sans internet, l'écran de connexion vous proposera ce code pour rouvrir votre session sur cet appareil."}</p>
        {!enr && <ul style={{ ...p, paddingLeft: 18, display: "grid", gap: 4 }}>
          <li>Seulement sur cet appareil, et seulement pour votre compte.</li>
          <li>Valable {VALID_DAYS} jours après votre dernière connexion Google.</li>
          <li>Au {MAX_FAILS}e code faux, la session et les données de l'appareil sont effacées.</li>
          <li>Se déconnecter garde alors votre session sur l'appareil (l'écran de connexion la redemande).</li>
        </ul>}
        {codeForm}
      </>}
      {mode === "hello" && <>
        <p style={p}>Code enregistré. Cet appareil connaît aussi Windows Hello ou l'empreinte : vous pourrez vous connecter sans taper le code.</p>
        {err && <div role="alert" style={{ fontSize: FZ.sm, color: T.red600, marginBottom: 8 }}>{err}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
          <Btn v="ghost" onClick={() => setMode("done")} disabled={busy}>Plus tard</Btn>
          <Btn v="pri" onClick={addHello} disabled={busy}>{busy ? "En attente de Windows Hello…" : "Ajouter Windows Hello ou l'empreinte"}</Btn>
        </div>
      </>}
      {(mode === "status" || mode === "done") && enr && <>
        <p style={p}>{mode === "done" ? "C'est prêt. " : ""}Activée sur cet appareil pour <b style={{ fontWeight: 600, color: T.ink900 }}>{enr.name}</b>, valable jusqu'au {until} ({VALID_DAYS} jours après votre dernière connexion Google ; chaque connexion Google prolonge).</p>
        <p style={p}>{enr.hello ? "Windows Hello ou l'empreinte : oui, le code reste en secours." : "Connexion par code personnel."}</p>
        {err && <div role="alert" style={{ fontSize: FZ.sm, color: T.red600, marginBottom: 8 }}>{err}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap", marginTop: 6 }}>
          <Btn v="dan" onClick={off} disabled={busy}>Désactiver</Btn>
          {!enr.hello && canHello && <Btn onClick={addHello} disabled={busy}>{busy ? "En attente…" : "Ajouter Windows Hello"}</Btn>}
          <Btn onClick={() => { setErr(""); setMode("code"); }} disabled={busy}>Changer le code</Btn>
          <Btn v="pri" onClick={onClose} disabled={busy}>Fermer</Btn>
        </div>
      </>}
    </div>
  </div>, document.body);
}
