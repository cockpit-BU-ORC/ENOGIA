// v869 : écran de connexion sans internet — la session Google gardée sur l'appareil s'ouvre avec le code personnel
// ou Windows Hello / l'empreinte (src/offlineLogin.js) ; 5 codes faux vident l'appareil (wipeDevice).
import React, { useState } from "react";
import { T, FZ } from "../theme";
import { NavIcon } from "./SharedUI";
import { dateWords } from "../dateWords";
import { checkCode, helloOpen, MAX_FAILS } from "../offlineLogin";

const isoDay = ms => { const d = new Date(ms); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

export function OfflineLoginPanel({ choice, user, demo, onUnlock, onWipe }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState(null); // { bad, text }
  const [left, setLeft] = useState(choice.left);
  const goS = { width: "100%", maxWidth: 380, minHeight: 48, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, background: T.ink900, color: T.card, border: "none", borderRadius: 10, padding: "10px 16px", fontFamily: T.font, fontSize: 15, fontWeight: 600, cursor: busy ? "progress" : "pointer" };
  const noteS = { marginTop: 12, maxWidth: 380, fontSize: FZ.sm, color: T.ink700, lineHeight: 1.5 };
  const alertS = { marginTop: 14, maxWidth: 380, padding: "2px 0 2px 12px", borderLeft: "2px solid " + T.red500, fontSize: FZ.sm, lineHeight: 1.5, color: T.ink700 };
  const after = async res => {
    if (res.r === "ok") { onUnlock(); return; }
    if (res.r === "expired") { setMsg({ bad: true, text: "La connexion sans internet a expiré. Reconnectez-vous avec Google dès que le réseau revient." }); return; }
    if (res.r === "wipe") { setMsg({ bad: true, text: MAX_FAILS + " codes faux : la session et les données de cet appareil sont effacées. Reconnectez-vous avec Google dès que le réseau revient." }); setTimeout(onWipe, 2500); return; }
    if (res.r === "bad" && res.left != null) { setLeft(res.left); setMsg({ bad: true, text: "Code faux · encore " + res.left + (res.left > 1 ? " essais" : " essai") + ". Au " + MAX_FAILS + "e code faux, les données de cet appareil sont effacées." }); return; }
    if (res.r === "bad") { setMsg({ bad: true, text: "Windows Hello / l'empreinte n'a pas été reconnu. Utilisez votre code." }); return; }
    if (res.r === "cancel") setMsg(null);
  };
  const submit = async e => {
    e.preventDefault(); if (busy || !code) return;
    setBusy("code"); setMsg(null);
    const res = demo ? (await new Promise(r => setTimeout(r, 600)), code === "583921" ? { r: "ok" } : left - 1 <= 0 ? { r: "wipe" } : { r: "bad", left: left - 1 }) : await checkCode(user, code);
    setBusy(""); setCode(""); after(res);
  };
  const hello = async () => { if (busy) return; setBusy("hello"); setMsg(null); const res = demo ? { r: "cancel" } : await helloOpen(user); setBusy(""); after(res); };
  const spin = <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: "50%", border: "2px solid " + T.ink500, borderTopColor: T.card, display: "inline-block", animation: "enogiaSpin .8s linear infinite" }} />;
  return <div style={{ marginTop: 24 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}><NavIcon name="wifiOff" size={16} />Pas d'internet</div>
    <p style={{ margin: "6px 0 0", maxWidth: 380, fontSize: FZ.sm, color: T.ink700, lineHeight: 1.5 }}>Session de <b style={{ fontWeight: 600, color: T.ink900 }}>{choice.name}</b> gardée sur cet appareil{choice.expired ? "" : " jusqu'au " + dateWords(isoDay(choice.expires))}.</p>
    {choice.expired ? <div role="alert" style={alertS}>La connexion sans internet a expiré le {dateWords(isoDay(choice.expires))} (7 jours après la dernière connexion Google). Reconnectez-vous avec Google dès que le réseau revient.</div> : <>
      {choice.hello && <button type="button" onClick={hello} aria-busy={busy === "hello"} style={{ ...goS, marginTop: 18 }}>{busy === "hello" ? spin : <NavIcon name="fingerprint" size={18} />}Windows Hello ou empreinte</button>}
      <form onSubmit={submit} style={{ marginTop: choice.hello ? 14 : 18, maxWidth: 380, display: "grid", gap: 8 }}>
        <label htmlFor="e-off-code" style={{ fontSize: FZ.sm, fontWeight: 500, color: T.ink700 }}>Code personnel</label>
        <input id="e-off-code" type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]*" maxLength={12} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} disabled={!!busy}
          aria-describedby="e-off-help" style={{ minHeight: 44, boxSizing: "border-box", width: "100%", border: "1px solid " + T.line, borderRadius: 10, padding: "8px 12px", fontFamily: T.font, fontSize: 18, letterSpacing: ".2em", background: T.card, color: T.ink900 }} />
        <button type="submit" disabled={!!busy || code.length < 6} aria-busy={busy === "code"} style={{ ...goS, background: choice.hello ? "transparent" : T.ink900, color: choice.hello ? T.ink900 : T.card, border: choice.hello ? "1px solid " + T.line : "none", opacity: !busy && code.length < 6 ? .55 : 1 }}>{busy === "code" ? <>{spin}Vérification…</> : "Se connecter avec mon code"}</button>
        <div id="e-off-help" style={{ fontSize: FZ.sm, color: T.ink500, lineHeight: 1.5 }}>{code.length < 6 ? "6 chiffres au moins. " : ""}Vos modifications partiront à votre nom au retour du réseau.</div>
      </form>
    </>}
    {msg && <div role="alert" style={alertS}>{msg.text}</div>}
    {!msg && !choice.expired && left < MAX_FAILS && <div style={noteS}>Encore {left} {left > 1 ? "essais" : "essai"} avant l'effacement des données de cet appareil.</div>}
  </div>;
}
