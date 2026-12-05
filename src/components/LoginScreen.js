import React, { useState, useEffect, useRef } from "react";
import { signInWithPopup, signInWithCredential, GoogleAuthProvider, signOut } from "firebase/auth";
import { auth, googleProvider, ALLOWED_EMAIL_DOMAIN, GOOGLE_CLIENT_ID } from "../firebase";
import { loadGsi, oneTap, cancelOneTap } from "../googleOneTap";
import { T, FZ, cycleTokens } from "../theme";
import { NavIcon, Hl } from "./SharedUI";
import { SITE_NAME, SITE_SCOPE, SITE_SUB } from "../siteName";
import { lazyPage } from "../chunkReload";

export const ROBOTO="'Satoshi',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif"; // v177 : Satoshi (nom de constante conservé)

// v450 (maquettes v452 / v453 ; demandé : « l'écran de connexion peut être totalement revu, avec un cycle thermo en activité », puis
// « le lancement se fait en même temps que la connexion Google ») : connexion à gauche, cycle ORC animé à droite, sur le même fond
// quadrillé, en clair comme en sombre. Le cycle est à l'arrêt à l'arrivée ; le clic sur « Continuer avec Google » le démarre (la source
// chaude arrive, le liquide bout, la turbine accélère, la puissance monte), et il se stabilise quand la connexion est faite. Si la
// connexion est abandonnée ou refusée, le cycle s'arrête. Remplace l'écran V179 (panneau marine) et l'écran de transition V183.
const LoginCycle = lazyPage(() => import("./LoginCycle").then(m => ({ default: m.LoginCycle })));
const STEPS = ["La source chaude arrive", "Le liquide bout, la pression monte", "La turbine accélère", "La puissance monte", "Cycle stabilisé"];
const SHORT = ["Source chaude", "Ébullition", "Turbine", "Puissance", "Stabilisé"];
const TS_LOOP = "M95,190 L100,120 L190,120 C205,120 215,100 230,95 L250,190 Z";

// v469 (« le fond est trop terne », idées retenues : le rotor en grand et le diagramme T-s vivant) : derrière le cycle, un grand rotor
// de turbine qui tourne lentement et s'emballe quand le cycle démarre, et le diagramme T-s où un point parcourt la boucle.
// Dessinés dans la page (pas en image de fond) pour pouvoir bouger ; à l'arrêt complet si l'appareil demande moins de mouvement.
function LoginBackdrop({ fast }) {
  const C = cycleTokens(), rot = useRef(null);
  const still = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => { const a = rot.current && rot.current.getAnimations ? rot.current.getAnimations() : []; if (a[0]) a[0].playbackRate = fast ? 6 : 1; }, [fast]);
  const op = T.mode === "dark" ? .32 : .36;
  return <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
    <svg viewBox="-360 -360 720 720" style={{ position: "absolute", top: "-38%", right: "-26%", width: "min(820px, 80%)", height: "auto", opacity: op }}>
      <g ref={rot} fill="none" stroke={C.hxs} strokeWidth="2.2" style={{ transformBox: "fill-box", transformOrigin: "center", animation: still ? "none" : "enogiaSpin 120s linear infinite" }}>
        <circle r="352" /><circle r="330" strokeWidth="3.4" /><circle r="110" strokeWidth="3.4" /><circle r="60" />
        {Array.from({ length: 24 }, (_, i) => <path key={i} d="M0,110 C-50,180 -80,250 -80,330" transform={"rotate(" + i * 15 + ")"} />)}
        {Array.from({ length: 8 }, (_, i) => <circle key={"b" + i} cx="0" cy="85" r="7" transform={"rotate(" + i * 45 + ")"} />)}
      </g></svg>
    <svg className="e-login-ts" viewBox="20 0 290 240" style={{ position: "absolute", top: 14, left: 14, width: "min(250px, 26%)", height: "auto" }}>
      <g fill="none" stroke={C.hxs} strokeWidth="2" opacity={op + .15}><path d="M40,220 V20 M40,220 H290" /><path d="M70,215 C110,60 170,40 200,45 C230,52 250,120 270,215" strokeDasharray="5 5" /></g>
      <path d={TS_LOOP} fill={C.hot} fillOpacity=".08" stroke={fast ? C.hot : C.hxs} strokeWidth="3" strokeLinejoin="round" opacity={fast ? .9 : op + .15} style={{ transition: "stroke .6s ease, opacity .6s ease" }} />
      {fast && !still && <circle r="6" fill={C.hot}><animateMotion dur="3.6s" repeatCount="indefinite" path={TS_LOOP} /></circle>}
      <text x="28" y="26" textAnchor="end" style={{ fontFamily: T.font, fontSize: 14, fontWeight: 600, fill: C.txt, opacity: .7 }}>T</text><text x="290" y="238" textAnchor="end" style={{ fontFamily: T.font, fontSize: 14, fontWeight: 600, fill: C.txt, opacity: .7 }}>s</text>
    </svg></div>;
}

// v469 (« en bas à droite, ce n'est pas assez clair par rapport à la connexion et à l'animation ») : la frise des cinq étapes passe
// sous le cycle, là où l'on regarde — une phrase en grand qui dit où l'on en est, et cinq segments qui se remplissent.
function LoginSteps({ step, run, welcome }) {
  const n = step, on = run > 0, end = on && n >= 4;
  const title = !on ? "Connectez-vous : le cycle démarre avec vous" : end ? (welcome ? "Cycle stabilisé, vous êtes connecté" : "Cycle stabilisé") : "Étape " + (Math.max(0, n) + 1) + " sur 5 · " + STEPS[Math.max(0, n)];
  return <div style={{ position: "relative", width: "min(660px, 100%)" }}>
    <div role="status" aria-live="polite" style={{ fontFamily: T.fontDisplay, fontSize: "clamp(17px, 1.7vw, 22px)", fontWeight: 600, textAlign: "center", marginBottom: 10, color: T.ink900, minHeight: 28 }}>{title}</div>
    <ol aria-label="Démarrage du cycle" style={{ listStyle: "none", display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 6, margin: 0, padding: 0 }}>
      {SHORT.map((t, i) => { const done = on && (i < n || end), cur = on && i === n && !end; return <li key={t} aria-current={cur ? "step" : undefined}>
        <div style={{ height: 8, borderRadius: 4, background: T.surfaceAlt, overflow: "hidden" }}><div style={{ height: "100%", borderRadius: 4, width: done ? "100%" : cur ? "62%" : "0%", background: done ? T.emerald500 : T.amber500, transition: "width 1.1s cubic-bezier(.16,1,.3,1), background-color .4s ease" }} /></div>
        <div style={{ fontSize: FZ.xs, marginTop: 5, textAlign: "center", color: done || cur ? T.ink900 : T.ink500, fontWeight: cur ? 600 : 500 }}>{done ? "✓ " : ""}{t}</div></li>; })}
    </ol></div>;
}

export function LoginScreen({ welcome, demoRun, demoWrong }){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [wrong,setWrong]=useState(demoWrong||""); // v709 (audit L6) : adresse refusée (hors @enogia.com) → message dédié et « Changer de compte »
  const [step,setStep]=useState(-1);
  const C=cycleTokens(),dark=T.mode==="dark",run=welcome?2:demoRun!=null?demoRun:busy?1:0;
  const firstName=String(welcome||"").trim().split(/\s+/)[0]||"";
  // v454 : la carte Google (en haut à droite, au-dessus de ce panneau) ne cache pas le cycle ; la grande fenêtre reste le secours.
  // tap : "" (rien), "wait" (carte demandée), "gone" (la carte n'a pas pu s'afficher ou a été fermée)
  const [tap,setTap]=useState("");
  const finish=async sign=>{
    try{
      const result=await sign();
      const email=result.user.email||"";
      if(!email.toLowerCase().endsWith("@"+ALLOWED_EMAIL_DOMAIN)){
        await signOut(auth);
        setError("");setWrong(email);
      }
    }catch(e){
      if(!(e && e.code==="auth/popup-closed-by-user")){
        console.error(e);
        setError(e&&e.code==="auth/popup-blocked"?"La fenêtre de connexion a été bloquée par le navigateur. Autorisez les fenêtres pour ce site, puis réessayez.":"La connexion n'a pas abouti. Vérifiez votre réseau et réessayez.");
      }
    }
    setBusy(false);setTap("");
  };
  const openWindow=()=>{cancelOneTap();setBusy(true);setError("");setWrong("");setTap("");finish(()=>signInWithPopup(auth,googleProvider));};
  const handleGoogleSignIn=async ()=>{
    setBusy(true);setError("");setWrong("");setTap("wait");
    if(!(await loadGsi())){setTap("gone");setBusy(false);return;}
    oneTap({clientId:GOOGLE_CLIENT_ID,hd:ALLOWED_EMAIL_DOMAIN,onCredential:jwt=>finish(()=>signInWithCredential(auth,GoogleAuthProvider.credential(jwt))),onGone:()=>{setTap("gone");setBusy(false);}});
  };
  const btnS={display:"flex",alignItems:"center",justifyContent:"center",minHeight:40,width:"100%",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink900,fontFamily:T.font,fontSize:FZ.sm,fontWeight:600,cursor:"pointer"};
  const grid={backgroundColor:C.pan,backgroundImage:"linear-gradient("+C.grid+" 1px,transparent 1px),linear-gradient(90deg,"+C.grid+" 1px,transparent 1px)",backgroundSize:"40px 40px"};
  return(
    <div className="enogia-login e-login" style={{fontFamily:T.font,color:T.ink900,...grid}}>
      <section aria-label="Connexion" style={{minWidth:0,padding:"32px clamp(20px,4vw,44px)",display:"flex",flexDirection:"column",gap:16,borderLeft:"1px solid "+T.line,order:2}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}>
          <img src={process.env.PUBLIC_URL+"/enogia-logo-color-crop.svg"} alt="ENOGIA" width="105" height="42" style={{height:34,width:"auto",filter:dark?"brightness(0) invert(1)":"none"}}/>
          {/* v702 (audit L3) : l'état du cycle n'est plus écrit ici, seulement sous la jauge du cycle */}
        </div>
        <div style={{marginTop:"auto"}}>
          <h1 style={{margin:0,fontFamily:T.fontDisplay,fontWeight:600,fontSize:"clamp(36px,4.4vw,48px)",lineHeight:1.02,letterSpacing:"-.01em"}}>{SITE_NAME} <Hl style={{whiteSpace:"nowrap"}}>{SITE_SCOPE}</Hl></h1>
          <p style={{margin:"10px 0 0",fontSize:FZ.sm,color:T.ink500}}>{SITE_SUB}</p>
        </div>
        {welcome
          ? <div role="status" aria-live="polite" style={{fontSize:FZ.md,fontWeight:600}}>{firstName?"Bienvenue, "+firstName:"Bienvenue"} <span style={{fontWeight:400,color:T.ink500}}>· chargement du planning…</span></div>
          : <div>
            <button type="button" onClick={handleGoogleSignIn} disabled={busy} aria-busy={busy} className="enogia-btn-tap enogia-login-btn"
              style={{width:"100%",maxWidth:380,minHeight:48,display:"flex",alignItems:"center",justifyContent:"center",gap:10,background:T.card,color:T.ink900,border:"1.5px solid "+T.teal500,borderRadius:12,padding:"12px 16px",fontFamily:T.font,fontSize:FZ.md,fontWeight:600,cursor:busy?"progress":"pointer",opacity:busy?.75:1,transition:"background-color var(--e-dur-menu) ease, color var(--e-dur-menu) ease, transform var(--e-dur-menu) ease"}}>
              {busy?
                <span aria-hidden="true" style={{width:16,height:16,borderRadius:"50%",border:"2px solid "+T.line,borderTopColor:T.teal500,display:"inline-block",animation:"enogiaSpin .8s linear infinite"}}/>
                :<svg aria-hidden="true" viewBox="0 0 20 20" style={{width:19,height:19,flexShrink:0}}><path fill="#4285F4" d="M19.6 10.23c0-.68-.06-1.36-.18-2H10v3.79h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.9-1.75 2.99-4.33 2.99-7.31z"/><path fill="#34A853" d="M10 20c2.7 0 4.96-.89 6.62-2.42l-3.23-2.5c-.9.6-2.05.95-3.39.95-2.6 0-4.8-1.76-5.59-4.12H1.07v2.59A10 10 0 0 0 10 20z"/><path fill="#FBBC05" d="M4.41 11.9a6 6 0 0 1 0-3.8V5.51H1.07a10 10 0 0 0 0 8.98l3.34-2.59z"/><path fill="#EA4335" d="M10 3.98c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 10 0 10 10 0 0 0 1.07 5.51L4.41 8.1C5.2 5.74 7.4 3.98 10 3.98z"/></svg>}
              {busy?"Connexion…":"Continuer avec Google"}
            </button>
            {tap==="wait"&&<div role="status" style={{marginTop:12,maxWidth:380,fontSize:FZ.sm,color:T.ink700,lineHeight:1.45}}>Choisissez votre compte dans la carte Google, en haut à droite de l'écran. <button type="button" onClick={openWindow} style={{border:"none",background:"transparent",padding:0,color:T.accentInk,fontFamily:T.font,fontSize:FZ.sm,fontWeight:500,cursor:"pointer",textDecoration:"underline"}}>Elle n'apparaît pas : ouvrir la fenêtre de connexion</button></div>}
            {tap==="gone"&&<div role="status" style={{marginTop:12,maxWidth:380,fontSize:FZ.sm,color:T.ink700,lineHeight:1.45}}>La carte Google ne s'est pas affichée. <button type="button" onClick={openWindow} style={{...btnS,marginTop:8}}>Ouvrir la fenêtre de connexion</button></div>}
            {wrong&&<div role="alert" style={{marginTop:14,maxWidth:380,background:T.red100,borderLeft:"4px solid "+T.red500,borderRadius:8,padding:"10px 12px",color:T.red600,fontSize:FZ.sm,lineHeight:1.45}}>
              <div style={{fontWeight:600}}>Ce compte n'ouvre pas le Cockpit</div>
              <div style={{marginTop:4}}>Vous avez choisi <b style={{fontWeight:600,wordBreak:"break-all"}}>{wrong}</b>. Seules les adresses @{ALLOWED_EMAIL_DOMAIN} sont acceptées : choisissez votre compte ENOGIA.</div>
              <button type="button" onClick={openWindow} disabled={busy} style={{...btnS,marginTop:10,color:T.ink900}}>Changer de compte</button>
            </div>}
            {error&&<div role="alert" style={{marginTop:14,maxWidth:380,background:T.red100,borderLeft:"4px solid "+T.red500,borderRadius:8,padding:"10px 12px",color:T.red600,fontSize:FZ.sm,lineHeight:1.45}}>{error}</div>}
            <div style={{display:"flex",alignItems:"center",gap:6,marginTop:12,fontSize:FZ.xs,color:T.ink500,fontWeight:500}}><NavIcon name="lock" size={14}/>Réservé aux comptes @{ALLOWED_EMAIL_DOMAIN} · la session se ferme chaque soir à minuit</div>
          </div>}
        <div style={{fontSize:FZ.xs,color:T.ink500,marginTop:"auto"}}>ENOGIA · 43, avenue de Boisbaudran, 13015 Marseille</div>
      </section>
      <section aria-label="Cycle ORC" className="e-login-cyc" style={{minWidth:0,position:"relative",overflow:"hidden",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:10,padding:"8px clamp(8px,2vw,32px) 20px"}}>
        <LoginBackdrop fast={run>0&&step>=2}/>
        <div style={{position:"relative",width:"100%",display:"grid",placeItems:"center"}}><React.Suspense fallback={<div style={{minHeight:320}}/>}><LoginCycle run={run} onStep={setStep}/></React.Suspense></div>
        <LoginSteps step={step} run={run} welcome={welcome}/>
      </section>
    </div>
  );
}
