import React, { useState, useEffect, useRef } from "react";
import { signInWithPopup, signInWithCredential, GoogleAuthProvider, signOut } from "firebase/auth";
import { auth, googleProvider, ALLOWED_EMAIL_DOMAIN, GOOGLE_CLIENT_ID } from "../firebase";
import { loadGsi, oneTap, cancelOneTap } from "../googleOneTap";
import { T, FZ, cycleTokens } from "../theme";
import { NavIcon, Hl, Btn } from "./SharedUI";
import { SITE_NAME, SITE_SCOPE, SITE_TAGLINE } from "../siteName";
import { lazyPage } from "../chunkReload";
import { paperStyle } from "../pageBackdrop";
import { offlineChoice, softUid, clearSoft, forget as forgetOffline } from "../offlineLogin"; // v869 : connexion sans internet
import { OfflineLoginPanel } from "./OfflineLoginPanel";
import { wipeDevice, signOutClean } from "../offline";

export const ROBOTO="'Satoshi',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif"; // v177 : Satoshi (nom de constante conservé)

// v450 (maquettes v452 / v453 ; demandé : « l'écran de connexion peut être totalement revu, avec un cycle thermo en activité », puis
// « le lancement se fait en même temps que la connexion Google ») : connexion à droite, cycle ORC animé à gauche, sur le même fond
// quadrillé, en clair comme en sombre. Le cycle est à l'arrêt à l'arrivée ; le clic sur « Continuer avec Google » le démarre, et il se
// stabilise quand la connexion est faite. Si la connexion est abandonnée ou refusée, le cycle s'arrête.
// v733 (audit premium, maquette v735 validée, version A) : bouton plein en encre, compte refusé en trait rouge avec un seul bouton,
// tout gris au repos, frise seulement au démarrage, colonne de connexion en un bloc centré, sous-titre « Chaque ORC, de la commande au
// premier kilowatt », diagramme T-h du R1233zd(E) calculé (petit, en haut à gauche), rotor calmé dans la colonne du cycle ; après la
// connexion, ce qui se charge se coche ligne par ligne, puis le cadran s'ouvre comme une fenêtre sur l'accueil.
const LoginCycle = lazyPage(() => import("./LoginCycle").then(m => ({ default: m.LoginCycle })));
const STEPS = ["La source chaude arrive", "Le liquide bout, la pression monte", "La turbine accélère", "La puissance monte", "Cycle stabilisé"];
const SHORT = ["Source chaude", "Ébullition", "Turbine", "Puissance", "Stabilisé"];
const reducedMotion = () => typeof window !== "undefined" && !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

// v733 : diagramme température – enthalpie du R1233zd(E), calculé par l'équation de Peng-Robinson (1,54 bar à 30 °C, ébullition à 18 °C
// sous 1 atm) : 1→2 pompe et préchauffage, évaporation à 120 °C (15,8 bar), surchauffe de 20 K jusqu'au point 3 (140 °C, hors de la
// cloche), détente dans la turbine jusqu'à 77 °C (coin sans numéro, fluide sec), désurchauffe jusqu'au point 4 (vapeur saturée à 30 °C),
// condensation 4→1. Coordonnées : h de 180 à 530 kJ/kg, T de 0 à 175 °C.
const TH_TICKS_H = [[44.1, 200], [94.3, 300], [144.6, 400], [194.9, 500]], TH_TICKS_T = [[146, 0], [107.8, 50], [69.5, 100], [31.3, 150]];
const TH_DOME = "M44.1,146 L49.8,138.4 L55.6,130.7 L61.5,123.1 L67.5,115.4 L73.8,107.8 L80.1,100.1 L86.6,92.5 L93.3,84.8 L100.2,77.2 L107.4,69.5 L114.9,61.9 L122.8,54.2 L131.2,46.6 L140.2,38.9 L150.3,31.3 L162.7,23.6 L167.6,21.4 L171.8,19.8 L175,19.1 L181.6,19.1 L183.7,19.8 L185.8,21.4 L187.5,23.6 L189.4,31.3 L189,38.9 L187.6,46.6 L185.6,54.2 L183.1,61.9 L180.4,69.5 L177.4,77.2 L174.2,84.8 L170.9,92.5 L167.5,100.1 L164,107.8 L160.4,115.4 L156.8,123.1 L153.1,130.7 L149.5,138.4 L145.8,146";
const TH_LOOP = "M61.5,123.1 L67.5,115.4 L73.8,107.8 L80.1,100.1 L86.6,92.5 L93.3,84.8 L100.2,77.2 L107.4,69.5 L114.9,61.9 L122.8,54.2 L185.6,54.2 L196.6,38.9 L176.8,87.3 L173.3,93.2 L170,99.2 L166.6,105.2 L163.3,111.1 L160,117.1 L156.8,123.1 Z";
const TH_PTS = [[61.5, 123.1, 58.5, 137.1, "1"], [122.8, 54.2, 111.8, 49.2, "2"], [196.6, 38.9, 192.6, 31.9, "3"], [156.8, 123.1, 153.8, 137.1, "4"]];
function ThDiagram({ on }) {
  const C = cycleTokens(), still = reducedMotion(), tx = { fontFamily: T.font, fontSize: 12, fill: T.ink500 };
  return <figure className="e-login-ts" style={{ position: "absolute", top: 14, left: 14, width: 220, margin: 0, zIndex: 1 }}>
    <svg viewBox="0 0 220 188" width="220" height="188" role="img" style={{ display: "block" }}
      aria-label="Diagramme température – enthalpie du R1233zd(E) : pompe et préchauffage, évaporation à 120 °C, surchauffe à 140 °C, détente dans la turbine jusqu'à 77 °C en vapeur surchauffée, désurchauffe jusqu'au point 4 (vapeur saturée à 30 °C) puis condensation">
      <g fill="none" stroke={T.ink300} strokeWidth="1"><path d="M34,12 V146 H214" />{TH_TICKS_H.map(([x]) => <line key={x} x1={x} y1="146" x2={x} y2="149" />)}{TH_TICKS_T.map(([y]) => <line key={y} x1="31" y1={y} x2="34" y2={y} />)}</g>
      {TH_TICKS_H.map(([x, v]) => <text key={x} x={x} y="161" textAnchor="middle" style={tx}>{v}</text>)}
      {TH_TICKS_T.map(([y, v]) => <text key={y} x="28" y={y + 4} textAnchor="end" style={tx}>{v}</text>)}
      <text x="40" y="18" style={{ ...tx, fontWeight: 600, fill: T.ink700 }}>T (°C)</text><text x="214" y="179" textAnchor="end" style={{ ...tx, fontWeight: 600, fill: T.ink700 }}>h (kJ/kg)</text>
      <path d={TH_DOME} fill="none" stroke={T.ink300} strokeWidth="1.5" strokeDasharray="4 4" />
      <path d={TH_LOOP} fill={on ? C.hot : C.hxs} fillOpacity=".08" stroke={on ? C.hot : C.hxs} strokeWidth="2.5" strokeLinejoin="round" style={{ transition: "stroke .6s ease, fill .6s ease" }} />
      <g fill={C.txt}>{TH_PTS.map(([x, y, lx, ly, n]) => <g key={n}><circle cx={x} cy={y} r="2.5" /><text x={lx} y={ly} style={{ ...tx, fontWeight: 600, fill: C.txt }}>{n}</text></g>)}</g>
      {on && !still && <circle r="4" fill={C.hot}><animateMotion dur="3.6s" repeatCount="indefinite" path={TH_LOOP} /></circle>}
    </svg>
    <figcaption style={{ fontSize: FZ.xs, color: T.ink500, margin: "2px 0 0 8px", whiteSpace: "nowrap" }}>R1233zd(E) · 120 °C (+20 K) / 30 °C</figcaption>
  </figure>;
}

// v469, v733 (fond A : « rotor calmé ») : grand rotor de turbine pâle, entier dans la colonne du cycle (en bas à gauche), qui tourne
// lentement et s'emballe quand le cycle démarre ; immobile si l'appareil demande moins de mouvement.
function LoginRotor({ fast }) {
  const C = cycleTokens(), rot = useRef(null), still = reducedMotion();
  useEffect(() => { const a = rot.current && rot.current.getAnimations ? rot.current.getAnimations() : []; if (a[0]) a[0].playbackRate = fast ? 6 : 1; }, [fast]);
  return <svg className="e-login-rotor" aria-hidden="true" viewBox="-360 -360 720 720" style={{ position: "absolute", left: "-18%", bottom: "-46%", width: "76%", height: "auto", opacity: T.mode === "dark" ? .14 : .16, pointerEvents: "none" }}>
    <g ref={rot} fill="none" stroke={C.hxs} strokeWidth="2.2" style={{ transformBox: "fill-box", transformOrigin: "center", animation: still ? "none" : "enogiaSpin 120s linear infinite" }}>
      <circle r="352" /><circle r="330" strokeWidth="3.4" /><circle r="110" strokeWidth="3.4" /><circle r="60" />
      {Array.from({ length: 24 }, (_, i) => <path key={i} d="M0,110 C-50,180 -80,250 -80,330" transform={"rotate(" + i * 15 + ")"} />)}
    </g></svg>;
}

// v469, v733 : la frise des cinq étapes sous le cycle n'apparaît qu'au démarrage (sa place reste réservée) ; elle ne dit que l'état
function LoginSteps({ step, run }) {
  const n = step, on = run > 0, end = on && n >= 4;
  const title = !on ? "" : end ? "Cycle stabilisé" : "Étape " + (Math.max(0, n) + 1) + " sur 5 · " + STEPS[Math.max(0, n)];
  return <div className="e-login-steps" style={{ position: "relative", width: "min(600px, 100%)", visibility: on ? "visible" : "hidden" }}>
    <div role="status" aria-live="polite" style={{ fontFamily: T.fontDisplay, fontSize: "clamp(17px, 1.7vw, 21px)", fontWeight: 600, textAlign: "center", marginBottom: 10, color: T.ink900, minHeight: 28 }}>{title}</div>
    <ol aria-label="Démarrage du cycle" style={{ listStyle: "none", display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 6, margin: 0, padding: 0 }}>
      {SHORT.map((t, i) => { const done = on && (i < n || end), cur = on && i === n && !end; return <li key={t} aria-current={cur ? "step" : undefined}>
        <div style={{ height: 6, borderRadius: 3, background: T.surfaceAlt, overflow: "hidden" }}><div style={{ height: "100%", borderRadius: 3, width: done ? "100%" : cur ? "60%" : "0%", background: done ? T.emerald500 : T.amber500, transition: "width 1.1s cubic-bezier(.16,1,.3,1), background-color .4s ease" }} /></div>
        <div style={{ fontSize: FZ.xs, marginTop: 5, textAlign: "center", color: done || cur ? T.ink900 : T.ink500, fontWeight: 500 }}>{done ? "✓ " : ""}{t}</div></li>; })}
    </ol></div>;
}

// v733 : session déjà ouverte — pendant la vérification, le même fond quadrillé, et le logo s'il faut attendre plus de 400 ms
export function AuthWait() {
  const dark = T.mode === "dark";
  return <div aria-busy="true" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", ...paperStyle() }}>
    <img className="e-auth-logo" src={process.env.PUBLIC_URL + "/enogia-logo-color-crop.svg"} alt="ENOGIA" width="105" height="42" style={{ height: 40, width: "auto", filter: dark ? "brightness(0) invert(1)" : "none" }} /></div>;
}


// welcome = nom du compte (connexion faite) ; loads = [{ l, ok, v }] ce qui se charge derrière ; onDone = l'écran peut partir.
// v733 (maquette v735, T1 à T4) : l'accueil est déjà monté derrière ; quand tout est chargé (au moins 1,2 s, au plus 6 s), les textes et
// la colonne de connexion s'effacent, puis le centre du cadran s'ouvre et s'agrandit jusqu'à remplir l'écran (760 ms, lent-rapide-lent) ;
// le cycle avance un peu (× 1,5) et l'accueil recule de 6 % à sa place. Moins de mouvement demandé : fondu de 150 ms.
export function LoginScreen({ welcome, loads, onDone, demoRun, demoWrong, demoOffline, onUnlock }){
  // v869 : sans internet (ou quand Google ne répond pas), la session gardée sur un appareil activé s'ouvre par le code / Windows Hello
  const [net,setNet]=useState(()=>typeof navigator==="undefined"||navigator.onLine!==false);
  const [netFail,setNetFail]=useState(false);
  useEffect(()=>{const on=()=>{setNet(true);setNetFail(false);},off=()=>setNet(false);window.addEventListener("online",on);window.addEventListener("offline",off);return()=>{window.removeEventListener("online",on);window.removeEventListener("offline",off);};},[]);
  const kept=demoOffline||(!welcome&&auth.currentUser?offlineChoice(auth.currentUser):null);
  const showOff=!!kept&&(!net||netFail||!!demoOffline);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [wrong,setWrong]=useState(demoWrong||""); // v709 (audit L6) : adresse refusée (hors @enogia.com)
  const [step,setStep]=useState(-1);
  const [phase,setPhase]=useState(""); // v734 : "leave" = la connexion s'efface, l'accueil se pose sur le même papier
  const [org,setOrg]=useState([0,0]); // coin de <main> : la maille de la connexion tombe sur celle de l'accueil
  const rootRef=useRef(null),t0=useRef(0),doneRef=useRef(onDone);doneRef.current=onDone;
  const dark=T.mode==="dark",run=welcome?2:demoRun!=null?demoRun:busy?1:0;
  const firstName=String(welcome||"").trim().split(/\s+/)[0]||"";
  const list=Array.isArray(loads)?loads:[],allOk=list.every(x=>x.ok);
  // v454 : la carte Google (en haut à droite) ne cache pas le cycle ; la grande fenêtre reste le secours.
  // tap : "" (rien), "wait" (carte demandée), "gone" (la carte n'a pas pu s'afficher ou a été fermée)
  const [tap,setTap]=useState("");
  const finish=async sign=>{
    try{
      const prevUid=softUid();
      const result=await sign();
      const email=result.user.email||"";
      if(prevUid&&result.user.uid===prevUid&&email.toLowerCase().endsWith("@"+ALLOWED_EMAIL_DOMAIN)){clearSoft();if(onUnlock)onUnlock();} // v869 : même compte, session gardée → nouvelle connexion Google
      if(!email.toLowerCase().endsWith("@"+ALLOWED_EMAIL_DOMAIN)){
        await signOut(auth);
        setError("");setWrong(email);
      }
    }catch(e){
      if(e&&e.code==="auth/network-request-failed")setNetFail(true); // v869 : Google ne répond pas → connexion sans internet proposée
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
    if(!(await loadGsi())){setTap("gone");setBusy(false);if(typeof navigator!=="undefined"&&navigator.onLine===false)setNetFail(true);return;}
    oneTap({clientId:GOOGLE_CLIENT_ID,hd:ALLOWED_EMAIL_DOMAIN,onCredential:jwt=>finish(()=>signInWithCredential(auth,GoogleAuthProvider.credential(jwt))),onGone:()=>{setTap("gone");setBusy(false);}});
  };
  // v733 (T3) : la durée suit le chargement — au moins 1,2 s, 300 ms après la dernière ligne cochée, au plus 6 s
  useEffect(()=>{if(welcome&&!t0.current)t0.current=performance.now();},[welcome]);
  useEffect(()=>{
    if(!welcome||!onDone||phase)return undefined;
    const el=performance.now()-t0.current,go=()=>setPhase("leave");
    if(el>=6000){go();return undefined;}
    const wait=allOk&&step>=4?Math.max(300,1200-el):6000-el;
    const id=setTimeout(go,wait);return()=>clearTimeout(id);
  },[welcome,onDone,phase,allOk,step]);
  useEffect(()=>{
    if(!welcome)return;
    const main=document.getElementById("enogia-main");if(!main)return;
    const r=main.getBoundingClientRect();setOrg([Math.round(r.left),Math.round(r.top)]);
  },[welcome]);
  // v734 (« C · le papier reste ») : la connexion s'efface (220 ms), le papier ne bouge pas, puis la barre et les blocs de l'accueil
  // entrent l'un après l'autre (45 ms d'écart, 300 / 380 ms) ; fondu de 150 ms si « réduire les animations »
  useEffect(()=>{
    if(phase!=="leave")return undefined;
    const root=rootRef.current,end=()=>{if(doneRef.current)doneRef.current();};
    if(!root||reducedMotion()){if(root){root.style.transition="opacity 150ms ease";root.style.opacity="0";}const id=setTimeout(end,160);return()=>clearTimeout(id);}
    const main=document.getElementById("enogia-main"),H=window.innerHeight,anims=[];
    const seen=el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.top<H;};
    const nav=document.querySelector(".enogia-shell .enogia-nav"),bar=main&&main.previousElementSibling;
    // blocs de la page : on descend dans les grands conteneurs (page, grille des cadrans) jusqu'aux cadrans visibles
    const items=[],walk=el=>[...el.children].filter(seen).forEach(k=>{if(k.getBoundingClientRect().height>H*.6&&[...k.children].some(seen))walk(k);else items.push(k);});
    if(main)walk(main);
    items.sort((x,y)=>{const a=x.getBoundingClientRect(),b=y.getBoundingClientRect();return Math.round(a.top/24)-Math.round(b.top/24)||a.left-b.left;});items.splice(12);
    const id=setTimeout(()=>{
      const E="cubic-bezier(.16,1,.3,1)";
      const go=(el,i,from)=>{try{anims.push(el.animate([{opacity:0},{opacity:1}],{duration:300,delay:i*45,easing:E,fill:"backwards"}),el.animate([{transform:from},{transform:"none"}],{duration:380,delay:i*45,easing:E,fill:"backwards"}));}catch(e){}};
      if(nav&&seen(nav))go(nav,0,"translateX(-12px)");
      if(bar&&seen(bar))go(bar,0,"translateY(-6px)");
      items.forEach((el,i)=>go(el,i+1,"translateY(8px)"));
      root.style.opacity="0";
      Promise.all(anims.map(x=>x.finished.catch(()=>{}))).then(end);
    },230);
    return()=>{clearTimeout(id);anims.forEach(x=>{try{x.cancel();}catch(e){}});};
  },[phase]);
  const grid=paperStyle(org[0],org[1]);
  const alertS={marginTop:18,maxWidth:380,padding:"2px 0 2px 12px",borderLeft:"2px solid "+T.red500,fontSize:FZ.sm,lineHeight:1.5,color:T.ink700};
  const titleS={margin:0,fontFamily:T.fontDisplay,fontWeight:600,fontSize:"clamp(34px,3.4vw,44px)",lineHeight:1.02,letterSpacing:"-.01em",whiteSpace:"nowrap"};
  const subS={margin:"12px 0 0",fontSize:15,color:T.ink500,lineHeight:1.5,maxWidth:"34ch"};
  const G=<span aria-hidden="true" style={{width:26,height:26,borderRadius:"50%",background:"#FFFFFF",display:"grid",placeItems:"center",flex:"none"}}><svg viewBox="0 0 20 20" style={{width:16,height:16}}><path fill="#4285F4" d="M19.6 10.23c0-.68-.06-1.36-.18-2H10v3.79h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.9-1.75 2.99-4.33 2.99-7.31z"/><path fill="#34A853" d="M10 20c2.7 0 4.96-.89 6.62-2.42l-3.23-2.5c-.9.6-2.05.95-3.39.95-2.6 0-4.8-1.76-5.59-4.12H1.07v2.59A10 10 0 0 0 10 20z"/><path fill="#FBBC05" d="M4.41 11.9a6 6 0 0 1 0-3.8V5.51H1.07a10 10 0 0 0 0 8.98l3.34-2.59z"/><path fill="#EA4335" d="M10 3.98c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 10 0 10 10 0 0 0 1.07 5.51L4.41 8.1C5.2 5.74 7.4 3.98 10 3.98z"/></svg></span>;
  return(<>
    <div ref={rootRef} className={"enogia-login e-login"+(phase?" leave":"")} style={{fontFamily:T.font,color:T.ink900,...grid}}>
      <section aria-label="Connexion" className="e-login-side" style={{minWidth:0,padding:"40px clamp(22px,3vw,40px)",display:"flex",flexDirection:"column",justifyContent:"center",borderLeft:"1px solid "+T.line,background:T.card,order:2}}>
        <img src={process.env.PUBLIC_URL+"/enogia-logo-color-crop.svg"} alt="ENOGIA" width="105" height="42" style={{height:30,width:"auto",alignSelf:"flex-start",marginBottom:28,filter:dark?"brightness(0) invert(1)":"none"}}/>
        {welcome?<>
          <h1 style={titleS}>{firstName?"Bonjour "+firstName:"Bonjour"}</h1>
          <p style={subS}>{SITE_NAME} <Hl style={{whiteSpace:"nowrap"}}>{SITE_SCOPE}</Hl> · {step>=4?"cycle stabilisé":"le cycle se stabilise"}</p>
          <ul role="status" aria-live="polite" aria-label="Chargement" style={{listStyle:"none",margin:"26px 0 0",padding:0,display:"grid",gap:10,maxWidth:340}}>
            {list.map(x=><li key={x.l} style={{display:"grid",gridTemplateColumns:"18px 1fr auto",alignItems:"center",gap:10,fontSize:FZ.sm,color:x.ok?T.ink900:T.ink500}}>
              {x.ok?<span aria-hidden="true" style={{color:T.emerald600||T.emerald500,fontWeight:600}}>✓</span>:<span aria-hidden="true" className="e-login-wait" style={{width:14,height:14,borderRadius:"50%",border:"2px solid "+T.line,borderTopColor:T.ink900,animation:"enogiaSpin .8s linear infinite"}}/>}
              <span>{x.l}</span><span style={{fontSize:FZ.sm,color:T.ink500,fontVariantNumeric:"tabular-nums"}}>{x.ok?x.v||"":""}</span></li>)}
          </ul>
          <div style={{marginTop:22,fontSize:FZ.sm,color:T.ink500,minHeight:20}}>{allOk&&list.length?"Ouverture de l'accueil":""}</div>
        </>:<>
          <h1 style={titleS}>{SITE_NAME} <Hl style={{whiteSpace:"nowrap"}}>{SITE_SCOPE}</Hl></h1>
          <p style={subS}>{SITE_TAGLINE}</p>
          {showOff?<OfflineLoginPanel choice={kept} user={auth.currentUser} demo={!!demoOffline} onUnlock={()=>{if(onUnlock)onUnlock();}} onWipe={()=>{if(!demoOffline)wipeDevice();}}/>:<>
          {!net&&<div role="status" style={{...alertS,borderLeftColor:T.ink500}}>Pas d'internet : la connexion Google est impossible. La connexion sans internet s'active depuis le menu de votre compte, avec du réseau.</div>}
          <button type="button" onClick={wrong?openWindow:handleGoogleSignIn} disabled={busy} aria-busy={busy} className="enogia-btn-tap e-login-go"
            style={{marginTop:28,width:"100%",maxWidth:380,minHeight:48,display:"flex",alignItems:"center",justifyContent:"center",gap:12,background:T.ink900,color:T.card,border:"none",borderRadius:10,padding:"10px 16px",fontFamily:T.font,fontSize:15,fontWeight:600,cursor:busy?"progress":"pointer"}}>
            {busy?<span aria-hidden="true" style={{width:16,height:16,borderRadius:"50%",border:"2px solid "+T.ink500,borderTopColor:T.card,display:"inline-block",animation:"enogiaSpin .8s linear infinite"}}/>:G}
            {busy?"Connexion…":wrong?"Choisir un autre compte":"Continuer avec Google"}
          </button>
          {tap==="wait"&&<div role="status" style={{marginTop:12,maxWidth:380,fontSize:FZ.sm,color:T.ink700,lineHeight:1.45}}>Choisissez votre compte dans la carte Google, en haut à droite de l'écran. <button type="button" onClick={openWindow} style={{border:"none",background:"transparent",padding:0,color:T.accentInk,fontFamily:T.font,fontSize:FZ.sm,fontWeight:500,cursor:"pointer",textDecoration:"underline"}}>Elle n'apparaît pas : ouvrir la fenêtre de connexion</button></div>}
          {tap==="gone"&&<div role="status" style={{marginTop:12,maxWidth:380,fontSize:FZ.sm,color:T.ink700,lineHeight:1.45}}>La carte Google ne s'est pas affichée. <Btn onClick={openWindow} style={{marginTop:8}}>Ouvrir la fenêtre de connexion</Btn></div>}
          {wrong&&<div role="alert" style={alertS}><div style={{color:T.red600,fontWeight:600,marginBottom:2}}>Ce compte n'ouvre pas le Cockpit</div>Vous avez choisi <b style={{fontWeight:600,color:T.ink900,wordBreak:"break-all"}}>{wrong}</b>. Seules les adresses @{ALLOWED_EMAIL_DOMAIN} sont acceptées.</div>}
          {error&&<div role="alert" style={alertS}>{error}</div>}
          <div style={{display:"flex",gap:8,marginTop:12,maxWidth:380,fontSize:FZ.sm,color:T.ink500,lineHeight:1.5}}><span style={{flex:"none",marginTop:2,display:"inline-flex"}}><NavIcon name="lock" size={15}/></span><span>{!busy&&!wrong&&!error?"Le cycle démarre avec votre connexion. ":""}Comptes @{ALLOWED_EMAIL_DOMAIN} · la session se ferme chaque soir à minuit</span></div>
          {kept&&net&&!netFail&&!demoOffline&&<div style={{marginTop:10,maxWidth:380,fontSize:FZ.sm,color:T.ink500,lineHeight:1.5}}>Session de {kept.name} gardée sur cet appareil pour la connexion sans internet. <button type="button" onClick={()=>{forgetOffline();signOutClean();}} style={{border:"none",background:"transparent",padding:"4px 0",minHeight:24,color:T.accentInk,fontFamily:T.font,fontSize:FZ.sm,fontWeight:500,cursor:"pointer",textDecoration:"underline"}}>Effacer de cet appareil</button></div>}
          </>}
        </>}
      </section>
      <section aria-label="Cycle ORC" className="e-login-cyc" style={{minWidth:0,position:"relative",overflow:"hidden",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14,padding:"16px clamp(8px,2vw,28px) 28px"}}>
        <LoginRotor fast={run>0&&step>=2}/>
        <ThDiagram on={run>0}/>
        <div className="e-login-cy" style={{position:"relative",width:"100%",maxWidth:640,display:"grid",placeItems:"center"}}><React.Suspense fallback={<div style={{minHeight:320}}/>}><LoginCycle run={run} onStep={setStep}/></React.Suspense></div>
        <LoginSteps step={step} run={run}/>
      </section>
    </div>
  </>);
}
