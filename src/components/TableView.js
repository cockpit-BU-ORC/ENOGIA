import React, { useMemo, useRef, useState, useLayoutEffect, useEffect } from "react";
import { glassPanel, T, FZ, D, mixHex, btn as themeBtn } from "../theme";
import { useMarks, NewMark } from "./ChangesNotice";
import { EtatInfoButton } from "./ProdStagesUI";
import { plannedSnOf, getPjMeta, initials, PresenceChip, presenceKind, presenceDates, presenceFirstDate, CountryFlag, ETAT_META, ALL_ETATS, ALL_GAMMES, GAMME_COLORS, MONTHS, today, EpcTag } from "../pjMeta";
import { fmtMode } from "../parsers";
import { HoverPop, useSheetJS, Badge, DropFilter, NavIcon, useCloseOnSignal, EmptyState, pressable, PjPlate, notify, BarTools, chipStyle, tableTh } from "./SharedUI";
import { lazyPage } from "../chunkReload";
import { PjDialogCtx } from "../pjDialogCtx"; // v514 : pastille RAI cliquable
import { RowMenu } from "./RowMenu";
import { EtatPopBody, DriftPopBody } from "./RowPops";
import { EtatSelect, PresenceEditor } from "./EtatControls"; // v289 : sans les graphiques du Manager
import { exportPlanningXlsx } from "../exportExcel";
import { useIsPhone } from "../useIsPhone";
import { usePhoneList, PhoneListBar, PhoneFilterSheet } from "./ListPhone"; // v839 : recherche et filtres de la Liste au téléphone
import { useZoomAdvice, zoomTip } from "./ZoomHint";
import { AF } from "../autoFocusOk";
import { smooth } from "../scrollMode";
import { useRai, raiGate } from "../raiStatus";
import { AdvanceCtx } from "../advanceCtx";
import { achatsRiskText, ACHATS_RISK_RULE } from "../achatsRisk";
import { useFitHeight } from "../fitHeight";
const RowDialog = lazyPage(() => import("./RowDetail").then(m => ({ default: m.RowDialog }))); // v435 : fiche chargée au premier clic (préchargée par App)

export const TABLE_COLUMNS=[
  {id:"serie",label:"N° de série (sous le PJ)"},
  {id:"projet",label:"Projet"},
  {id:"pays",label:"Pays"},
  {id:"chef",label:"Chef de projet"},
  {id:"gamme",label:"Gamme"},
  {id:"etat",label:"État"},
  {id:"arrivee",label:"Arrivée"},
  {id:"debprod",label:"Début prod"},
  {id:"tests",label:"Tests"},
  {id:"finprod",label:"Fin prod"},
  {id:"depart",label:"Départ"},
  {id:"alertes",label:"À surveiller"},
];
// v180 : vues prêtes — [libellé, colonnes masquées].
const COLUMN_PRESETS=[["Atelier",["serie","pays","chef","gamme"]],["Direction",["serie","arrivee","debprod","tests","finprod"]],["Tout afficher",[]]];
export function ColumnPicker({hidden,setHidden,cols=TABLE_COLUMNS}){
  const [open,setOpen]=useState(false);
  useCloseOnSignal(setOpen);
  const [pos,setPos]=useState({top:0,left:0});
  const btnRef=React.useRef(null);
  const toggle=id=>{const s=new Set(hidden);s.has(id)?s.delete(id):s.add(id);setHidden(s);};
  const openMenu=()=>{
    if(btnRef.current){const r=btnRef.current.getBoundingClientRect();setPos({top:r.bottom+4,left:Math.min(r.left,window.innerWidth-230)});}
    setOpen(v=>!v);
  };
  return(<span style={{position:"relative",display:"inline-block"}}>
    <button ref={btnRef} onClick={openMenu} style={{...themeBtn("sec","sm"),...(hidden.size>0?{background:T.teal100,color:T.teal600,borderColor:T.teal500}:{})}}><span style={{color:T.teal500,display:"flex"}}><NavIcon name="settings" size={12}/></span>Colonnes{hidden.size>0?" ("+cols.filter(c=>!hidden.has(c.id)).length+"/"+cols.length+")":""}</button>
    {open&&<>
      <div onClick={()=>setOpen(false)} style={{position:"fixed",inset:0,zIndex:9998}}/>
      <div style={{position:"fixed",top:pos.top,left:pos.left,background:T.card,borderRadius:12,boxShadow:T.shadowLg,border:"1px solid "+T.line,zIndex:9999,minWidth:200,maxHeight:340,overflowY:"auto",fontFamily:T.font}}>
        <div style={{padding:"8px 12px",fontSize:12,fontWeight:500,color:T.accentInk,borderBottom:"1px solid "+T.line,background:T.surface}}>Vues prêtes</div>
        {/* v180 : vues prêtes selon le public (audit : « trop de colonnes à la fois ») — un clic règle les colonnes visibles. */}
        <div role="group" aria-label="Vues prêtes" style={{display:"flex",gap:6,flexWrap:"wrap",padding:"8px 12px",borderBottom:"1px solid "+T.line}}>
          {COLUMN_PRESETS.map(([l,hid])=>{const on=hid.length===hidden.size&&hid.every(h=>hidden.has(h));return(
            <button key={l} type="button" aria-pressed={on} onClick={()=>setHidden(new Set(hid))} style={chipStyle(on)}>{l}</button>);})}
        </div>
        <div style={{padding:"8px 12px",fontSize:12,fontWeight:500,color:T.accentInk,borderBottom:"1px solid "+T.line,background:T.surface}}>Colonnes visibles</div>
        {cols.map(c=>{const visible=!hidden.has(c.id);return(
          <div key={c.id} {...pressable(()=>toggle(c.id),{role:"checkbox","aria-checked":visible})} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",cursor:"pointer",borderBottom:"1px solid "+T.surface}}>
            <div style={{width:16,height:16,borderRadius:4,border:"1.5px solid "+(visible?T.teal500:T.ink100),background:visible?T.teal500:T.card,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{visible&&<span style={{color:T.onFill,fontSize:FZ.sm,fontWeight:600}}>✓</span>}</div>
            <span style={{fontSize:FZ.md,color:T.ink700,fontWeight:visible?600:400}}>{c.label}</span>
          </div>
        );})}
      </div>
    </>}
  </span>);
}
// Sélecteur d'affichage des dates (Jours / Semaines / Mois), déplacé ici depuis l'en-tête
// global de l'application (qui ne doit plus porter que le titre) — se présente comme les
// autres réglages de la vue liste (bouton + menu flottant, même famille que ColumnPicker).
export function DateFormatPicker({df,setDf}){
  const [open,setOpen]=useState(false);
  useCloseOnSignal(setOpen);
  const [pos,setPos]=useState({top:0,left:0});
  const btnRef=React.useRef(null);
  const LABELS={date:"Jours",semaine:"Semaines",mois:"Mois"};
  const openMenu=()=>{
    if(btnRef.current){const r=btnRef.current.getBoundingClientRect();setPos({top:r.bottom+4,left:Math.min(r.left,window.innerWidth-170)});}
    setOpen(v=>!v);
  };
  return(<span style={{position:"relative",display:"inline-block"}}>
    <button ref={btnRef} onClick={openMenu} style={themeBtn("sec","sm")}>
      <span style={{color:T.teal500,display:"flex"}}><NavIcon name="calendar" size={12}/></span>Affichage : {LABELS[df]}
    </button>
    {open&&<>
      <div onClick={()=>setOpen(false)} style={{position:"fixed",inset:0,zIndex:9998}}/>
      <div style={{position:"fixed",top:pos.top,left:pos.left,background:T.card,borderRadius:12,boxShadow:T.shadowLg,border:"1px solid "+T.line,zIndex:9999,minWidth:150,overflow:"hidden",fontFamily:T.font}}>
        {Object.entries(LABELS).map(([k,l])=><div key={k} {...pressable(()=>{setDf(k);setOpen(false);},{role:"radio","aria-checked":df===k})} style={{padding:"8px 12px",cursor:"pointer",fontSize:FZ.sm,fontWeight:df===k?600:500,color:df===k?T.teal600:T.ink700,background:df===k?T.teal100:"transparent"}}>{l}</div>)}
      </div>
    </>}
  </span>);
}
// Gamme/Projet/Pays élargis (ils étaient tronqués par l'ellipsis vu leur contenu — "Ajuster
// automatiquement les colonnes pour qu'on puisse voir toutes les données") ; État réduit en
// contrepartie car le badge est déjà compact depuis la réduction de sa police.
// Colonnes de dates élargies : avec l'année (« 20/10/26 ») elles étaient tronquées par « … » (demandé : « dans l'onglet liste on ne voit pas l'année »).
// Hauteur de ligne FIXE : toutes les lignes ont la même hauteur, quel que soit leur contenu (pastilles, noms longs…).
// Écran à échelle fractionnaire (zoom navigateur 90 %/110 %, Windows 125 %/150 %) : une ligne de 52 px CSS ne fait
// pas un nombre entier de pixels écran, donc les barres d'avancement tombaient tantôt pile sur un pixel (nettes,
// plus épaisses), tantôt entre deux (floues, plus fines). On cale hauteur de ligne, de piste et de barre sur des
// pixels écran entiers pour que toutes les lignes soient dessinées de façon identique.
function useDpr(){
  const [d,setD]=useState(()=>(typeof window!=="undefined"&&window.devicePixelRatio)||1);
  React.useEffect(()=>{const f=()=>setD(window.devicePixelRatio||1);window.addEventListener("resize",f);return()=>window.removeEventListener("resize",f);},[]);
  return d;
}
export const DEFAULT_COL_WIDTHS_PCT={pj:7,serie:7,projet:15,pays:8,chef:5,gamme:7,etat:8,arrivee:7,debprod:7,tests:12,finprod:7,depart:9,alertes:8};
export function ResizeHandle({colId,nextColId,colWidths,setColWidths,order,userSized,markSized}){
  const onMouseDown=e=>{
    e.preventDefault();
    const startX=e.clientX;
    const table=e.target.closest("table");
    const tableW=table?table.getBoundingClientRect().width:1000;
    // Tant que l'utilisateur n'a rien redimensionné, les colonnes sont élastiques (sans largeur
    // imposée). Au premier glissement on fige les largeurs réellement affichées (en %) pour que
    // la colonne tirée suive exactement la souris.
    let base=colWidths;
    if(!userSized&&order&&table){
      const ths=[...table.querySelectorAll("thead th")];
      base={...colWidths};
      order.forEach((id,i)=>{if(ths[i])base[id]=ths[i].getBoundingClientRect().width/tableW*100;});
      setColWidths(base);
      markSized&&markSized();
    }
    const startW=base[colId];
    const startNextW=nextColId?base[nextColId]:null;
    const onMove=ev=>{
      const deltaPct=((ev.clientX-startX)/tableW)*100;
      setColWidths(w=>{
        const next={...w};
        const newW=Math.max(5,startW+deltaPct);
        if(nextColId&&startNextW!=null){
          // Transfère la largeur entre la colonne courante et la suivante, la somme totale reste constante
          const actualDelta=newW-startW;
          next[colId]=startW+actualDelta;
          next[nextColId]=startNextW-actualDelta;
        }else{
          next[colId]=newW;
        }
        return next;
      });
    };
    const onUp=()=>{window.removeEventListener("mousemove",onMove);window.removeEventListener("mouseup",onUp);};
    window.addEventListener("mousemove",onMove);
    window.addEventListener("mouseup",onUp);
  };
  return <div onMouseDown={onMouseDown} style={{position:"absolute",right:-3,top:0,bottom:0,width:6,cursor:"col-resize",zIndex:3}}/>;
}
// Édition directe depuis la Liste (admins) : la pastille de présence ouvre un petit éditeur flottant
// (choix client / NOBO / les deux + une date par partie, bornée à la période de tests).
function PresenceCell({r,tight,onChange}){
  const [pos,setPos]=useState(null);
  const kind=presenceKind(r.clientPresence);
  useEffect(()=>{
    if(!pos)return;
    const k=e=>{if(e.key==="Escape")setPos(null);};
    window.addEventListener("keydown",k);
    return()=>window.removeEventListener("keydown",k);
  },[pos]);
  const open=e=>{
    e.stopPropagation();
    const b=e.currentTarget.getBoundingClientRect();
    const W=Math.min(460,window.innerWidth-16);
    const up=b.bottom+6>window.innerHeight-170;setPos({left:Math.max(8,Math.min(b.left,window.innerWidth-W-8)),top:up?undefined:b.bottom+6,bottom:up?window.innerHeight-b.top+6:undefined,W});
  };
  return(<span onClick={e=>e.stopPropagation()} style={{flexShrink:0,display:"inline-flex",marginLeft:4}}>
    <button onClick={open} title={kind?"Modifier la présence client / NOBO":"Ajouter une présence client / NOBO"} aria-label={kind?"Modifier la présence client / NOBO":"Ajouter une visite client ou NOBO"} className={kind?undefined:"enogia-pres-add"} style={{border:kind?"none":"1px dashed "+T.line,background:"transparent",padding:kind?0:"0 7px",minWidth:kind?undefined:24,minHeight:kind?undefined:24,justifyContent:"center",borderRadius:999,cursor:"pointer",display:"inline-flex",alignItems:"center",color:T.ink300,fontSize: 12,fontWeight:500,fontFamily:T.font,lineHeight:1.4}}>
      {kind
        ?<PresenceChip kind={kind} date={presenceFirstDate(r.clientPresence)} dates={presenceDates(r.clientPresence)} short/>
        :<span aria-hidden="true">＋</span>}
    </button>
    {pos&&<>
      <div onClick={e=>{e.stopPropagation();setPos(null);}} style={{position:"fixed",inset:0,zIndex:9998}}/>
      <div role="dialog" aria-label={"Présence client / NOBO — "+r.pj} style={{position:"fixed",left:pos.left,top:pos.top,bottom:pos.bottom,maxHeight:"calc(100dvh - 16px)",overflowY:"auto",width:pos.W,zIndex:9999,...glassPanel(), border: "none",borderRadius: 16,boxShadow:T.shadowLg||"0 12px 32px rgba(15,23,42,.18)",padding:12,display:"flex",flexDirection:"column",gap:8}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
          <span style={{fontSize:FZ.sm,fontWeight:600,color:T.ink900}}>Présence aux tests · <span style={{fontFamily:T.fontMono,color:T.teal600}}>{r.pj}</span></span>
          <button onClick={()=>setPos(null)} aria-label="Fermer" style={{border:"none",background:"transparent",cursor:"pointer",color:T.ink500,fontSize:FZ.sm,fontWeight:600,padding:"0 4px",display:"inline-flex"}}><NavIcon name="close" size={14}/></button>
        </div>
        <PresenceEditor r={r} presence={r.clientPresence} onChange={onChange}/>
      </div>
    </>}
  </span>);
}

// v312 : départ modifiable dans la Liste (admins) — crayon au survol de la cellule, champ date, Entrée ou sortie du champ = enregistrer, Échap = annuler.
// v398 : le RAI, feu vert du départ — affiché quand il est accepté, ou quand le départ approche sans RAI accepté
function RaiMark({r,col}){const ctx=React.useContext(PjDialogCtx),g=raiGate(r.pj,r.depart,r.etat);if(!g||r.etat==="SHIPPED")return null;
  if(!(g.k==="ok"||g.k==="reserve"||g.alert))return null;
  if(col&&g.k==="ok")return null; // v721 : la colonne « À surveiller » ne montre que ce qui demande une action
  const c=g.k==="ok"?T.emerald600:g.k==="reserve"?T.amber600:T.red600;
  const lab=g.k==="ok"?"RAI ✓":g.k==="reserve"?(col?"RAI avec réserves":"RAI ~"):(col?"RAI à faire":"RAI !"),go=ctx&&ctx.testsOk&&ctx.openPage?(e=>{e.stopPropagation();ctx.openPage("rai",r.pj);}):null; // v514 : clic = la RAI du PJ dans la page Tests
  const st={marginLeft:col?0:6,fontSize:FZ.xs,fontWeight:600,color:c,border:col?"none":"1px solid "+c,borderRadius:col?6:4,padding:col?"2px 4px":"0 4px",whiteSpace:"nowrap",background:"transparent",fontFamily:"inherit",lineHeight:"inherit",...(col?{display:"inline-flex",alignItems:"center",gap:6}:{})}; // v724 (Encre, point 2) : dans la colonne, losange ou point puis le mot
  const mk=col?<i aria-hidden="true" style={{width:7,height:7,flexShrink:0,borderRadius:999,background:c}}/>:null;
  const tip=g.label+(g.alert?" — départ dans "+Math.max(0,g.left)+" j":"");
  const al=g.k!=="ok"&&g.k!=="reserve"?" e-rai-alert":""; // v545 (« le logo RAI! doit être animé pour le voir et revoir ») : halo qui revient
  return go?<button type="button" onClick={go} title={tip+" · ouvrir la RAI"} aria-label={"Ouvrir la RAI de "+r.pj+" : "+g.label} className={"e-hov"+al} style={{...st,cursor:"pointer","--e-hov-bg":T.surfaceAlt}}>{mk}{lab}</button>:<span title={tip} className={al.trim()||undefined} style={st}>{mk}{lab}</span>;}
// v737 (audit Liste, point 1) : en sombre, un fin contour clair autour des points de couleur (les teintes foncées disparaissaient sur la carte)
const dotRing=()=>T.mode==="dark"?"0 0 0 1.5px "+T.ink500:"none";
// v737 (audit Liste, point 2) : dans une carte de téléphone, les repères RAI / Achats en mots, sur une ligne à part (rien si aucun)
function CardMarks({r}){const adv=React.useContext(AdvanceCtx),g=raiGate(r.pj,r.depart,r.etat),k=adv&&adv.ach&&adv.ach[r.pj];
  const rai=g&&r.etat!=="SHIPPED"&&(g.k==="reserve"||(g.k!=="ok"&&g.alert));if(!rai&&!k)return null;
  return <span style={{gridColumn:"1 / -1",display:"flex",flexWrap:"wrap",gap:"4px 12px",marginTop:6,paddingTop:6,borderTop:"1px solid "+T.line}}><RaiMark r={r} col/><AchMark r={r} col/></span>;}
// v711 (audit §7) : achats qui arriveront après le lancement de la production (ou en retard, ou pas commandés) — pastille « Achats ! », détail au survol
function AchMark({r,col}){const adv=React.useContext(AdvanceCtx),k=adv&&adv.ach&&adv.ach[r.pj];if(!k)return null;
  const c=k.level==="bad"?T.red600:T.amber600,fd=d=>d?d.slice(8,10)+"/"+d.slice(5,7):"—",why={retard:"en retard",apres:"après le lancement",nonCmd:"pas commandée"};
  return <HoverPop width={300} render={()=><div style={{display:"flex",flexDirection:"column",gap:6,fontFamily:T.font,fontSize:FZ.xs,color:T.ink700,whiteSpace:"normal"}}>
    <b style={{fontSize:FZ.sm,color:T.ink900,fontWeight:600}}>Achats à risque · {r.pj}</b><span>{achatsRiskText(k)}</span>
    {k.lines.map((x,i)=><span key={i} style={{display:"flex",gap:8,justifyContent:"space-between"}}><span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{x.label}</span><span style={{flexShrink:0,color:x.why==="retard"?T.red600:T.ink500}}>{why[x.why]}{x.due?" · "+fd(x.due):""}</span></span>)}
    {k.n>k.lines.length&&<span style={{color:T.ink500}}>et {k.n-k.lines.length} autre{k.n-k.lines.length>1?"s":""} dans Achats / Appro</span>}
    <span style={{color:T.ink500,borderTop:"1px solid "+T.line,paddingTop:6}}>{ACHATS_RISK_RULE}</span></div>}>
    <span aria-label={"Achats à risque pour "+r.pj+" : "+achatsRiskText(k)} style={{marginLeft:col?0:6,fontSize:FZ.xs,fontWeight:600,color:c,border:col?"none":"1px "+(k.level==="bad"?"solid":"dashed")+" "+c,borderRadius:4,padding:col?"2px 4px":"0 4px",whiteSpace:"nowrap",...(col?{display:"inline-flex",alignItems:"center",gap:6}:{})}}>{col&&<i aria-hidden="true" style={{width:7,height:7,flexShrink:0,borderRadius:k.level==="bad"?1:999,transform:k.level==="bad"?"rotate(45deg)":"none",background:c}}/>}{col?(k.level==="bad"?"Achats en retard":"Achats à surveiller"):"Achats !"}</span></HoverPop>;}
// v721 : tri de la colonne « À surveiller » — RAI à faire 3, achats en retard 2, réserves ou achats à surveiller 1
function alertScore(r,ach){const g=raiGate(r.pj,r.depart,r.etat);let n=0;
  if(g&&r.etat!=="SHIPPED"){if(g.k==="reserve")n+=1;else if(g.k!=="ok"&&g.alert)n+=3;}
  const k=ach&&ach[r.pj];if(k)n+=k.level==="bad"?2:1;return n;}
function DepartEdit({r,onSet,children}){
  const [ed,setEd]=useState(false),[v,setV]=useState("");
  const iso=r.depart?String(r.depart).slice(0,10):"";
  if(!onSet)return children;
  if(ed)return <input type="date" autoFocus={AF} value={v} aria-label={"Nouvelle date de départ de "+r.pj} onClick={e=>e.stopPropagation()} onChange={e=>setV(e.target.value)}
    onKeyDown={e=>{e.stopPropagation();if(e.key==="Escape")setEd(false);if(e.key==="Enter"){setEd(false);if(v&&v!==iso)onSet(r.pj,v);}}}
    onBlur={()=>{setEd(false);if(v&&v!==iso)onSet(r.pj,v);}} style={{font:"inherit",fontSize:FZ.sm,padding:"2px 4px",border:"1px solid "+T.teal500,borderRadius:8,background:T.card,color:T.ink900,maxWidth:140}}/>;
  return <span className="e-editcell" style={{display:"inline-flex",alignItems:"center",gap:4}}>{children}<button type="button" className="e-editbtn" aria-label={"Changer la date de départ de "+r.pj} title="Changer la date de départ (admins)" onClick={e=>{e.stopPropagation();setV(iso);setEd(true);}} style={{border:"none",background:"transparent",color:T.ink500,cursor:"pointer",padding:2,borderRadius:4,display:"inline-flex"}}><NavIcon name="edit" size={13}/></button></span>;
}
export function TableView(props){useRai();return <TableViewIn {...props}/>;}
// v648 (demandé : « me permettre de choisir la date de tests que je veux mettre en avant dans la liste ») : un PJ peut avoir plusieurs
// tâches de tests publiées par le planificateur (Tests banc, Test Mitraillette, Tests FAT…, row.steps) ; la fiche du PJ garde le choix
// (testVedette = clé de la tâche, fiche projet partagée) et la Liste montre, trie et filtre sur ses dates. Sans choix : la tâche « Tests ».
export const testSteps=r=>(Array.isArray(r&&r.steps)?r.steps.filter(x=>x&&x.ph==="tests"&&!x.ms&&x.from):[]);
export function withTestVedette(r){const L=testSteps(r);if(L.length<2)return r;const k=(getPjMeta(r.pj,r)||{}).testVedette;const x=k&&L.find(y=>y.k===k);return x?{...r,tests:x.from,testsFin:x.to,testVedette:x.l}:r;}
function TestPick({r,save}){const L=testSteps(r);if(L.length<2||!save)return null;const cur=(getPjMeta(r.pj,r)||{}).testVedette||"tests";
  return <span title="Test mis en avant dans la Liste" style={{position:"relative",display:"inline-flex",alignItems:"center",justifyContent:"center",width:24,height:24,borderRadius:6,color:T.ink500,flexShrink:0}}><NavIcon name="chevronDown" size={12}/>
    <select aria-label={"Test mis en avant pour "+r.pj} value={L.some(x=>x.k===cur)?cur:L[0].k} onClick={e=>e.stopPropagation()} onChange={e=>{e.stopPropagation();save(r.pj,{testVedette:e.target.value==="tests"?undefined:e.target.value});}}
      style={{position:"absolute",inset:0,opacity:0,cursor:"pointer",width:"100%",height:"100%"}}>{L.map(x=>{const d=v=>String(v).slice(8,10)+"/"+String(v).slice(5,7);return <option key={x.k} value={x.k}>{x.l+" · "+d(x.from)+(x.to&&x.to!==x.from?" → "+d(x.to):"")}</option>;})}</select></span>;}
function TableViewIn({canWatch=false,data:data0,onSetDepart,progress,df,setDf,selEtats,setSelEtats,selGammes,setSelGammes,allPJs,selPJs,setSelPJs,allProjets,selProjets,setSelProjets,allPays,selPays,setSelPays,allChefs,selChefs,setSelChefs,selMoisArrivee,setSelMoisArrivee,selMoisTests,setSelMoisTests,selMoisFinProd,setSelMoisFinProd,selMoisDepart,setSelMoisDepart,comments,addComment,deleteComment,pinOk,delays,delayTypes,setDelayTypes,addDelayAllocation,deleteDelayAllocation,addDelayComment,deleteDelayComment,externalSel,setExternalSel,authorName,savePjMetaOverride,canEditMeta,onlyDrift,setOnlyDrift,onlyChanged,setOnlyChanged,setEtatFor,setClientPresenceFor}){
  const data=useMemo(()=>(data0||[]).map(withTestVedette),[data0]); // v648 : test mis en avant
  // v653 : une ligne dont les dates ou l'état changent s'éclaire (n° 3) — pas au premier affichage
  const sigPrev=useRef(null);const sigNow=useMemo(()=>{const m={};(data||[]).forEach(r=>{m[r.pj]=[r.arrivee,r.debutProd,r.tests,r.testsFin,r.finProd,r.depart,r.etat].join("|");});return m;},[data]);
  const flashPj=useMemo(()=>{const P=sigPrev.current,out=new Set();if(P)Object.keys(sigNow).forEach(pj=>{if(P[pj]!=null&&P[pj]!==sigNow[pj])out.add(pj);});return out;},[sigNow]);
  useEffect(()=>{sigPrev.current=sigNow;},[sigNow]);
  const {marks,clear:clearMarks}=useMarks();
  const [selInternal,setSelInternal]=useState(null);
  const sel=externalSel!==undefined?externalSel:selInternal;
  const setSel=setExternalSel||setSelInternal;
  const [rowMenu,setRowMenu]=useState(null); // v162 : menu d'actions rapides {pj,x,y}
  const closeRowMenu=React.useCallback(()=>setRowMenu(null),[]);
  const focusComment=()=>{let n=0;const t=setInterval(()=>{const el=document.querySelector("textarea");n++;if(el){clearInterval(t);try{el.scrollIntoView({block:"center",behavior:smooth()});el.focus({preventScroll:true});}catch(e){}}else if(n>12)clearInterval(t);},120);};
  const phone=useIsPhone();
  const [hiddenCols,setHiddenCols]=useState(new Set());
  const [colWidths,setColWidths]=useState(DEFAULT_COL_WIDTHS_PCT);
  // Responsive : par défaut les colonnes sont élastiques (aucune largeur imposée) et se partagent
  // toute la largeur disponible ; elles ne reçoivent une largeur fixe (en %) qu'une fois
  // redimensionnées à la main.
  const [userSized,setUserSized]=useState(false);
  // Densité selon la largeur réellement disponible pour la liste (varie avec la taille de l'écran
  // et la présence du volet de droite) : l'espacement horizontal se resserre avant que les
  // colonnes ne débordent.
  const dpr=useDpr();
  const rowH=Math.round(D.row*dpr)/dpr;
  const achOf=(React.useContext(AdvanceCtx)||{}).ach; // v721 : tri de « À surveiller »
  const listRef=React.useRef(null);
  const [listW,setListW]=useState(1200);
  React.useEffect(()=>{
    const el=listRef.current;if(!el)return;
    const upd=()=>setListW(Math.round(el.getBoundingClientRect().width));
    upd();
    if(typeof ResizeObserver==="undefined"){window.addEventListener("resize",upd);return()=>window.removeEventListener("resize",upd);}
    const ro=new ResizeObserver(upd);ro.observe(el);return()=>ro.disconnect();
  },[]);
  // Colonne N° PJ figée à gauche : ombre légère dès que le tableau défile horizontalement.
  const [scrolledX,setScrolledX]=useState(false);
  // v126 : tri de la liste, « En dérive seulement » (état dans App : il suit aussi le Gantt et le calendrier, comme les autres filtres)
  // et vues enregistrées. Le tri ne change que l'ordre d'affichage, jamais les données.
  // v146.12 : le tri se choisit directement dans les flèches des en-têtes (plus de menu « Tri » en haut à gauche).
  // sort = {col, dir}. dir : "asc" | "desc" | "drift" (colonne Départ : les plus en retard d'abord). Sans tri : ordre du planning.
  const [sort,setSort]=useState({col:null,dir:null});
  const ariaSort=col=>sort.col===col&&sort.dir?(sort.dir==="asc"?"ascending":"descending"):undefined; // v164 : tri annoncé aux lecteurs d'écran
  const setColSort=col=>dir=>setSort(dir?{col,dir}:{col:null,dir:null});
  const sortOf=col=>({active:sort.col===col?sort.dir:null,onChange:setColSort(col)});
  // v360 : le nom de la colonne trie au clic — ↓ décroissant, puis ↑ croissant, puis plus de tri
  const cycleSort=col=>{const d=sort.col===col?sort.dir:null;setColSort(col)(d==="desc"?"asc":d==="asc"?null:"desc");};
  const SL=(col,label,full)=>{const on=sort.col===col&&(sort.dir==="asc"||sort.dir==="desc");return <button type="button" className="enogia-sort-lbl" data-on={on?"1":undefined} onClick={e=>{e.stopPropagation();cycleSort(col);}}
    title={(full||(typeof label==="string"?label:col))+" : "+(!on?"cliquer pour trier ↓":sort.dir==="desc"?"tri ↓ — cliquer pour ↑":"tri ↑ — cliquer pour retirer le tri")}
    style={{border:"none",background:"transparent",padding:"2px 0",margin:0,font:"inherit",color:on?T.ink900:"inherit",fontWeight:on?600:"inherit",cursor:"pointer",display:"inline-flex",alignItems:"center",gap:3,textAlign:"left",lineHeight:"inherit"}}>
    {label}<span aria-hidden="true" className={on?undefined:"e-sort-ic"} style={{fontSize:FZ.xs,color:on?T.accentInk:T.ink300}}>{on?(sort.dir==="desc"?"↓":"↑"):"↕"}</span></button>;};
  // v737 (audit Liste, point 4) : le filtre d'une colonne de date ou d'identité ne se montre qu'au survol, au clavier ou quand il agit
  const More=({on,children})=>children?<span className="e-th-more" data-on={on?"1":undefined}>{children}</span>:null;
  const partial=(sel,opts)=>!!(sel&&opts&&opts.some(o=>!sel.has(o)));
  const rows=React.useMemo(()=>{
    if(!sort.col||!sort.dir)return data;
    const T0=v=>v?new Date(v).getTime():null;
    const GET={
      pj:r=>r.pj,
      projet:r=>getPjMeta(r.pj,r).nomProjet,
      pays:r=>getPjMeta(r.pj,r).pays,
      chef:r=>getPjMeta(r.pj,r).chefProjet,
      gamme:r=>r.gamme,
      etat:r=>{const i=ALL_ETATS.indexOf(r.etat);return i<0?null:i;},
      arrivee:r=>T0(r.arrivee),debprod:r=>T0(r.debutProd),tests:r=>T0(r.tests),finprod:r=>T0(r.finProd),depart:r=>T0(r.depart),
      alertes:r=>alertScore(r,achOf),
    };
    const g=GET[sort.col];if(!g)return data;
    const a=[...data];
    const DATE_COLS={arrivee:r=>[T0(r.arrivee),T0(r.arrivee)],debprod:r=>[T0(r.debutProd),T0(r.debutProd)],tests:r=>{const a=T0(r.tests);return [a,T0(r.testsFin)??a];},finprod:r=>[T0(r.finProd),T0(r.finProd)],depart:r=>[T0(r.depart),T0(r.depart)]};
    if(sort.col==="arrivee"&&(sort.dir==="asc"||sort.dir==="old")){
      // v600 (demandé : « quand je trie par date d'arrivée, les dates dans le passé doivent être en premier ») : ordre chronologique, passées en tête
      a.sort((x,y)=>{const vx=g(x),vy=g(y);if(vx==null||vy==null)return vx==null&&vy==null?0:(vx==null?1:-1);return vx-vy;});return a;
    }
    if(DATE_COLS[sort.col]&&sort.dir==="asc"){
      // v146.14 « Prochaine date d'abord » : ce qui arrive en premier dans le calendrier à partir d'aujourd'hui (en cours ou à venir, le plus proche en tête),
      // puis les dates passées (la plus récente d'abord), puis les PJ sans date. Pour les tests, un passage au banc en cours compte comme à venir.
      const rg=DATE_COLS[sort.col],dep=r=>T0(r.depart)??8.64e15;
      const now=new Date(today).setHours(0,0,0,0);
      const grp=r=>{const [s0,e0]=rg(r);return s0==null?2:(e0>=now?0:1);};
      a.sort((x,y)=>{const gx=grp(x),gy=grp(y);if(gx!==gy)return gx-gy;
        const [x0,x1]=rg(x),[y0,y1]=rg(y);
        if(gx===0)return (x0-y0)||(x1-y1)||(dep(x)-dep(y));
        if(gx===1)return (y1-x1)||(y0-x0);
        return dep(x)-dep(y);});
      return a;
    }
    if(DATE_COLS[sort.col]&&sort.dir==="old"){
      a.sort((x,y)=>{const vx=g(x),vy=g(y);if(vx==null||vy==null)return vx==null&&vy==null?0:(vx==null?1:-1);return vx-vy;});return a;
    }
    if(sort.dir==="drift"){
      const dr=r=>r.drift==null?-1e9:r.drift,dep=r=>T0(r.depart)??8.64e15;
      a.sort((x,y)=>(dr(y)-dr(x))||(dep(x)-dep(y)));return a;
    }
    const sgn=sort.dir==="desc"?-1:1;
    a.sort((x,y)=>{
      const vx=g(x),vy=g(y);
      const nx=vx==null||vx==="",ny=vy==null||vy==="";
      if(nx||ny)return nx&&ny?0:(nx?1:-1); // les valeurs vides restent toujours en bas
      const c=typeof vx==="number"&&typeof vy==="number"?vx-vy:String(vx).localeCompare(String(vy),"fr",{numeric:true,sensitivity:"base"});
      return c*sgn;
    });
    return a;
  },[data,sort,achOf]);
  const baseView=()=>({etats:ALL_ETATS.filter(e=>e!=="SLOT_LIBRE"),gammes:[...ALL_GAMMES],pjs:null,projets:null,pays:null,chefs:null,mArr:[...MONTHS],mTests:[...MONTHS],mFin:[...MONTHS],mDep:[...MONTHS],drift:false,sort:"none"});
  const applyView=st=>{
    const b=baseView(),S=(a,d)=>new Set(a||d),N=a=>a?new Set(a):null;
    setSelEtats&&setSelEtats((()=>{const e=S(st.etats,b.etats);if(e.has("PROD")){e.delete("PROD");["MONTAGE","ELEC","TESTS","PACKAGING"].forEach(x=>e.add(x));}return e;})());setSelGammes&&setSelGammes(S(st.gammes,b.gammes));
    setSelPJs&&setSelPJs(N(st.pjs));setSelProjets&&setSelProjets(N(st.projets));setSelPays&&setSelPays(N(st.pays));setSelChefs&&setSelChefs(N(st.chefs));
    setSelMoisArrivee&&setSelMoisArrivee(S(st.mArr,b.mArr));setSelMoisTests&&setSelMoisTests(S(st.mTests,b.mTests));setSelMoisFinProd&&setSelMoisFinProd(S(st.mFin,b.mFin));setSelMoisDepart&&setSelMoisDepart(S(st.mDep,b.mDep));
    setOnlyDrift&&setOnlyDrift(false);setSort({col:null,dir:null});
  };
  // v839 : au téléphone, recherche, filtres rapides et feuille « Filtres » au-dessus des cartes
  const pl=usePhoneList(rows);
  const etatsAll=ALL_ETATS.filter(e=>e!=="SLOT_LIBRE");
  const nPhoneF=(selEtats&&etatsAll.some(e=>!selEtats.has(e))?1:0)+(selChefs&&selChefs.size?1:0)+(selGammes&&ALL_GAMMES.some(g=>!selGammes.has(g))?1:0);
  const zoomA=useZoomAdvice(); // v245 : mise à l'échelle Windows (150 %…) → conseil de zoom du navigateur
  const FS=listW<900?FZ.xs:FZ.sm; // police des cellules : un cran plus petite quand la liste est très étroite
  useSheetJS();
  // v130 : la liste doit tenir dans sa largeur sans défilement horizontal. Le N° de série passe sous le N° PJ, le pays devient un drapeau ;
  // si cela ne suffit pas, les colonnes les moins importantes sont masquées une à une, automatiquement, jusqu'à ce que tout tienne (mesure réelle
  // du tableau, pas une estimation). Elles reviennent d'elles-mêmes dès qu'il y a de la place (volet de droite réduit, écran plus large).
  const AUTO_ORDER=["debprod","arrivee","finprod","chef","gamme","pays","tests","alertes"];
  const boxRef=React.useRef(null);
  const [fitRef,fitH]=useFitHeight(); // v601 : le tableau descend jusqu'au bas de la fenêtre
  const boxSet=React.useCallback(n=>{boxRef.current=n;fitRef(n);},[fitRef]);
  const [fontsOk,setFontsOk]=useState(0); // v434 (audit, A2)
  React.useEffect(()=>{let on=true;const f=typeof document!=="undefined"&&document.fonts;if(f&&f.ready)f.ready.then(()=>{if(on)setFontsOk(1);});const t=setTimeout(()=>{if(on)setFontsOk(x=>x||2);},1500);return()=>{on=false;clearTimeout(t);};},[]);
  const fitKey=listW+"|"+data.length+"|"+[...hiddenCols].sort().join(",")+"|"+df+"|"+(userSized?"u":"a")+"|"+fontsOk;
  const [fit,setFit]=useState({key:"",n:0});
  const nAuto=fit.key===fitKey?fit.n:0;
  const autoCols=AUTO_ORDER.filter(id=>!hiddenCols.has(id)&&(canWatch||id!=="alertes"));
  // v434 (audit, A2) : 1er cran = resserrer (au-dessus de 1 280 px), crans suivants = masquer une colonne
  const wideL=listW>=1280,squeezed=wideL&&nAuto>=1,nHide=wideL?Math.max(0,nAuto-1):nAuto,maxAuto=autoCols.length+(wideL?1:0);
  const PX=squeezed?10:listW>=1280?16:listW>=1100?10:listW>=900?7:4;
  const tight=listW<1280||squeezed;
  const autoHide=new Set(autoCols.slice(0,nHide));
  // mesure après chaque rendu, voulue : setFit n'agit que si la clé (largeur, données, colonnes) a changé
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(()=>{
    const el=boxRef.current;if(!el)return;
    if(el.scrollWidth>el.clientWidth+1&&nAuto<maxAuto)setFit({key:fitKey,n:nAuto+1});
    else if(fit.key!==fitKey)setFit({key:fitKey,n:nAuto});
  });
  const show=id=>!hiddenCols.has(id)&&!autoHide.has(id)&&(canWatch||id!=="alertes"); // v743 : « À surveiller » réservée aux achats, CdP ORC et admins
  const tStart=r=>{const a=fmtMode(new Date(r.tests),df);if(r.testsFin&&df!=="semaine"&&df!=="mois"&&String(r.tests).slice(0,7)===String(r.testsFin).slice(0,7)){const m=a.match(/^(\d+) \D/);if(m)return m[1];} // v737 : même mois → « 17 → 21 déc »
  return r.testsFin&&df!=="semaine"&&df!=="mois"&&String(r.tests).slice(0,4)===String(r.testsFin).slice(0,4)?a.replace(/( \d\d|\/\d\d)$/,""):a;}; // v434 (audit, D3)
  const cw=id=>userSized?(colWidths[id]||DEFAULT_COL_WIDTHS_PCT[id])+"%":undefined;
  // v128 : vrai tableau Excel aux couleurs du site (ExcelJS) ; l'ancien export simple (SheetJS) reste en secours si la bibliothèque
  // ne peut pas se charger (hors ligne, réseau filtré). Il exporte ce qui est affiché : filtres et tri compris.
  const exportToExcel=async()=>{
    const clean=v=>!v||v==="—"?"":v;
    const recs=rows.map(r=>{const meta=getPjMeta(r.pj,r);const pv=progress[r.pj];return{pj:r.pj,serie:meta.numSerie||"",projet:clean(meta.nomProjet),pays:clean(meta.pays),chef:clean(meta.chefProjet),gamme:r.gamme||"",etat:r.etat,etatLabel:ETAT_META[r.etat]?.label||r.etat||"",arrivee:r.arrivee,debutProd:r.debutProd,testsDebut:r.tests,testsFin:r.testsFin,finProd:r.finProd,depart:r.depart,drift:r.drift==null?null:r.drift,avancement:pv!=null&&pv!==""&&!isNaN(Number(pv))?Number(pv):null};});
    try{await exportPlanningXlsx(recs);}catch(e){exportSimple();}
  };
  const exportSimple=()=>{
    if(!window.XLSX){notify("Librairie Excel en cours de chargement, réessayez dans 2 secondes.");return;}
    const headers=["N° PJ","N° de série","Projet","Pays","Chef de Projet","Gamme","État","Arrivée","Tests","Fin prod","Départ","Avancement (%)"];
    const xrows=rows.map(r=>{
      const meta=getPjMeta(r.pj,r);
      const pval=progress[r.pj];
      return [
        r.pj,
        meta.numSerie||"",
        meta.nomProjet,
        meta.pays,
        meta.chefProjet,
        r.gamme||"",
        ETAT_META[r.etat]?.label||r.etat||"",
        r.arrivee?new Date(r.arrivee).toLocaleDateString("fr-FR"):"",
        (r.tests?new Date(r.tests).toLocaleDateString("fr-FR"):"")+(r.testsFin?" → "+new Date(r.testsFin).toLocaleDateString("fr-FR"):""),
        r.finProd?new Date(r.finProd).toLocaleDateString("fr-FR"):"",
        r.depart?new Date(r.depart).toLocaleDateString("fr-FR"):"",
        pval!=null?pval:""
      ];
    });
    const ws=window.XLSX.utils.aoa_to_sheet([headers,...xrows]);
    ws["!cols"]=headers.map(()=>({wch:17}));
    const wb=window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb,ws,"Planning");
    const dateStr=new Date().toLocaleDateString("fr-FR").replaceAll("/","-");
    window.XLSX.writeFile(wb,"Planning_Enogia_"+dateStr+".xlsx");
  };
  // Liste ordonnée des colonnes actuellement visibles, pour savoir quelle est "la suivante" lors du redimensionnement
  const visibleColOrder=["pj","projet","pays","chef","gamme","etat","arrivee","debprod","tests","finprod","depart","alertes"].filter(id=>id==="pj"||show(id));
  const allColOrder=["pj","projet","pays","chef","gamme","etat","arrivee","debprod","tests","finprod","depart","alertes"].filter(id=>id==="pj"||show(id));
  const nextVisible=id=>{const i=visibleColOrder.indexOf(id);return i>=0&&i<visibleColOrder.length-1?visibleColOrder[i+1]:null;};
  // v162 : ni zébrage ni fond de survol global (liseré + teinte d état par ligne)
  const thBase={...tableTh({sticky:true,bg:T.card}),padding:(D.cellY+2)+"px "+PX+"px",fontWeight:500,fontSize:FZ.xs,lineHeight:1.25,whiteSpace:"normal",zIndex:10,backgroundClip:"padding-box",overflow:"hidden",verticalAlign:"middle",boxShadow:"1px 0 0 0 "+T.surfaceAlt+", 0 -8px 0 0 "+T.card}; // v834 (demandé : « les tableaux passent derrière la ligne de titre ») : la bande au-dessus de l'en-tête figé est couverte // v146.21 : l'ombre de 1 px recouvre le filet sombre qui apparaissait entre deux en-têtes (arrondis de largeur)
  // Pas de cadre ni de carte ici (demandé explicitement : trop de bordures plus foncées que le
  // crème, ça faisait "bizarre") — aucun fond propre sur ce bloc, ni sur la barre d'outils, ni
  // sur l'en-tête du tableau, ni sur les lignes par défaut : tout reste au même crème que la
  // page. Seuls les boutons de la barre d'outils gardent un fond blanc (affordance de clic), et
  // un unique filet fin sépare la barre d'outils du tableau — le reste ne s'appuie que sur
  // l'espacement, pas sur des traits.
  // Mise en page à deux colonnes : la liste (qui peut rétrécir) + la fiche projet persistante à
  // droite (qui se met à jour au clic sur une ligne, demandé explicitement — plus de pop-up qui
  // s'ouvre/se ferme). flexWrap fait repasser la fiche sous le tableau sur un écran étroit plutôt
  // que de l'écraser, pour rester responsive.
  // alignItems par défaut (stretch, pas flex-start) : la colonne de droite doit être aussi haute
  // que la liste pour que son panneau "position:sticky" ait la place de suivre le défilement sur
  // toute la hauteur de la liste, plutôt que de décrocher après le premier écran — demandé
  // explicitement ("ça doit être un élément qui suit le défilement vers le bas").
  return(<div style={{display:"flex",gap:16,flexWrap:"wrap",fontFamily:T.font}}>
  <div ref={listRef} style={{flex:"3 1 640px",minWidth:0}}>
    {/* v385 (demandé : « cet espace est de trop ») : Affichage, Export Excel et Colonnes montent dans la barre du haut */}
    <BarTools>
      {setDf&&!phone&&<DateFormatPicker df={df} setDf={setDf}/>}{/* v839 : Affichage et Colonnes ne servent pas aux cartes du téléphone */}
      <button onClick={exportToExcel} style={themeBtn("sec","sm")}
        onMouseDown={e=>e.currentTarget.style.boxShadow=T.insetSm} onMouseUp={e=>e.currentTarget.style.boxShadow=T.outline} onMouseLeave={e=>e.currentTarget.style.boxShadow=T.outline}><span style={{color:T.teal500,display:"flex"}}><NavIcon name="download" size={12}/></span><span className="enogia-hide-phone">Export Excel</span></button>
      {!phone&&<ColumnPicker hidden={hiddenCols} setHidden={setHiddenCols} cols={canWatch?TABLE_COLUMNS:TABLE_COLUMNS.filter(c=>c.id!=="alertes")}/>}
    </BarTools>
    {phone&&<PhoneListBar st={pl} nFilters={nPhoneF}/>}
    {phone&&<PhoneFilterSheet st={pl} f={{selEtats,setSelEtats,selChefs,setSelChefs,allChefs,selGammes,setSelGammes,reset:()=>applyView(baseView())}}/>}
    {setOnlyChanged&&marks.size>0&&<div className="e-tb" style={{padding:"4px 4px 8px",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
        {setOnlyChanged&&marks.size>0&&<span style={{display:"inline-flex",alignItems:"center",gap:6}}>
          <button onClick={()=>setOnlyChanged(!onlyChanged)} aria-pressed={!!onlyChanged} title="N'afficher que les PJ touchés par les derniers imports (depuis votre dernière lecture)"
            style={chipStyle(onlyChanged)}>{onlyChanged?"✓ ":""}Modifiés ({marks.size})</button>
          <button onClick={()=>{clearMarks();setOnlyChanged(false);}} title="Retire les repères « modifié » de la Liste et du Calendrier" style={{padding:"4px 8px",borderRadius:8,border:"none",background:"transparent",color:T.ink500,fontSize:FZ.xs,fontWeight:500,cursor:"pointer",fontFamily:T.font,textDecoration:"underline"}}>Tout marquer comme vu</button>
        </span>}
    </div>}
    {autoHide.size>0&&!phone&&<div role="status" style={{padding:"0 4px 8px",fontSize:FZ.xs,color:T.ink500,display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
      <span>{autoHide.size} colonne{autoHide.size>1?"s":""} masquée{autoHide.size>1?"s":""} faute de place ({autoCols.slice(0,nHide).map(id=>TABLE_COLUMNS.find(c=>c.id===id)?.label||id).join(", ")}).{zoomA?" "+zoomTip(zoomA):""}</span>
    </div>}
    {rows.length===0&&<EmptyState compact icon="search" title={onlyDrift?"Aucun PJ en dérive avec les filtres actuels.":"Aucun PJ ne correspond aux filtres actuels."} action="Tout afficher" onAction={()=>applyView(baseView())}/>}
    {phone&&<ul aria-label="Machines" style={{listStyle:"none",margin:0,padding:"0 4px",display:"grid",gap:8}}>{/* v436 (audit, B5) : une carte par machine au téléphone */}
      {pl.list.length===0&&<li><EmptyState compact icon="inbox" title="Aucune machine" hint="Aucune machine ne correspond à la recherche ou aux filtres."/></li>}
      {pl.list.map(r=>{const meta=getPjMeta(r.pj,r),em=ETAT_META[r.etat]||ETAT_META["NOT ORDERED"],pv=progress[r.pj],done=r.etat==="SHIPPED";
        return(<li key={r.pj}><button type="button" onClick={()=>setSel(r.pj)} aria-label={"Ouvrir la fiche de "+r.pj} style={{all:"unset",position:"relative",boxSizing:"border-box",width:"100%",cursor:"pointer",display:"grid",gridTemplateColumns:"minmax(0,1fr) auto",gap:"2px 10px",padding:"12px 14px",minHeight:64,borderRadius:16,background:T.card,boxShadow:T.shadowCard,fontFamily:T.font}}>
          <span style={{display:"flex",alignItems:"center",gap:8,minWidth:0}}><PjPlate pj={r.pj}/><b style={{fontWeight:600,fontSize:FZ.sm,color:T.ink900,overflowWrap:"anywhere"}}>{meta.nomProjet&&meta.nomProjet!=="—"?meta.nomProjet:r.gamme||""}</b></span>
          <b style={{fontWeight:600,fontSize:FZ.sm,color:done?T.emerald600:T.ink900,textAlign:"right",whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}}>{fmtMode(r.depart?new Date(r.depart):null,df)}</b>
          <span style={{fontSize:FZ.xs,color:T.ink500,display:"flex",alignItems:"center",gap:6,minWidth:0}}><span aria-hidden="true" style={{width:8,height:8,borderRadius:"50%",flex:"none",background:em.bar||em.border}}/><span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{em.label||r.etat}{pv!=null?" · "+pv+" %":""}{r.gamme?" · "+r.gamme:""}</span></span>{/* v839 : état sur une ligne, point de couleur + mot */}
          <span style={{fontSize:FZ.xs,textAlign:"right",whiteSpace:"nowrap",fontWeight:500,color:r.drift>0?T.red600:r.drift<0?T.emerald600:T.ink500}}>{done?"expédiée":r.drift?((r.drift>0?"+":"")+r.drift+" j"):"à l'heure"}</span>
          {canWatch&&<CardMarks r={r}/>}{/* v737 (audit Liste, point 2) : repères en mots, sur leur ligne */}
        </button></li>);})}
    </ul>}
    <div ref={boxSet} onScroll={e=>{const v=e.currentTarget.scrollLeft>0;if(v!==scrolledX)setScrolledX(v);}} style={{overflow:"auto",maxHeight:fitH||"calc(100dvh - 170px)",minHeight:240,boxSizing:"border-box",padding:"0 8px 8px",background:T.card,borderRadius:20,boxShadow:T.shadowCard,display:phone?"none":undefined}}>{/* v499 : carte douce de l'accueil */}
    {/* tableLayout:"auto" (plus "fixed") : les largeurs de colonnes ci-dessous ne sont plus que des
        points de départ — le navigateur élargit automatiquement une colonne si son contenu ne
        rentre pas, au lieu de le tronquer avec "..." ("ajuster automatiquement les colonnes pour
        qu'on puisse voir toutes les données"). Le défilement horizontal du conteneur parent prend
        le relais si la somme dépasse la largeur visible. */}
    <table className="enogia-table" style={{width:"100%",borderCollapse:"collapse",tableLayout:"auto",fontVariantNumeric:"tabular-nums"}}>
      <colgroup>
        <col style={{width:cw("pj")}}/>
        {show("projet")&&<col style={{width:cw("projet")}}/>}
        {show("pays")&&<col style={{width:cw("pays")}}/>}
        {show("chef")&&<col style={{width:cw("chef")}}/>}
        {show("gamme")&&<col style={{width:cw("gamme")}}/>}
        {show("etat")&&<col style={{width:cw("etat")}}/>}
        {show("arrivee")&&<col style={{width:cw("arrivee")}}/>}
        {show("debprod")&&<col style={{width:cw("debprod")}}/>}
        {show("tests")&&<col style={{width:cw("tests")}}/>}
        {show("finprod")&&<col style={{width:cw("finprod")}}/>}
        {show("depart")&&<col style={{width:cw("depart")}}/>}
        {show("alertes")&&<col style={{width:cw("alertes")}}/>}
        
      </colgroup>
      <thead className="enogia-thead"><tr>
        <th style={{...thBase,left:0,zIndex:12,boxShadow:scrolledX?"4px 0 6px -4px rgba(15,40,60,.22)":"1px 0 0 0 "+T.surfaceAlt}} aria-sort={ariaSort("pj")}>{SL("pj","N° PJ")} <More on={sort.col==="pj"||partial(selPJs,allPJs)}>{allPJs&&<DropFilter label="" icon sort={{...sortOf("pj"),asc:"Croissant",desc:"Décroissant"}} options={allPJs} selected={selPJs||new Set(allPJs)} onChange={setSelPJs}/>}</More><ResizeHandle colId="pj" nextColId={nextVisible("pj")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>
        {show("projet")&&<th aria-sort={ariaSort("projet")} style={thBase}>{SL("projet","Projet")} <More on={sort.col==="projet"||partial(selProjets,allProjets)}>{allProjets&&<DropFilter label="" icon sort={{...sortOf("projet"),asc:"A → Z",desc:"Z → A"}} options={allProjets} selected={selProjets||new Set(allProjets)} onChange={setSelProjets}/>}</More><ResizeHandle colId="projet" nextColId={nextVisible("projet")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        {show("pays")&&<th aria-sort={ariaSort("pays")} style={thBase}>{SL("pays","Pays")} {allPays&&<DropFilter label="" icon sort={{...sortOf("pays"),asc:"A → Z",desc:"Z → A"}} options={allPays} selected={selPays||new Set(allPays)} onChange={setSelPays}/>}<ResizeHandle colId="pays" nextColId={nextVisible("pays")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        {show("chef")&&<th aria-sort={ariaSort("chef")} style={thBase} >{SL("chef",tight?"Chef":"Chef de projet","Chef de projet")} {allChefs&&<DropFilter label="" icon sort={{...sortOf("chef"),asc:"A → Z",desc:"Z → A"}} options={allChefs} selected={selChefs||new Set(allChefs)} onChange={setSelChefs} getLabel={o=>initials(o)+" — "+o}/>}<ResizeHandle colId="chef" nextColId={nextVisible("chef")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        {show("gamme")&&<th aria-sort={ariaSort("gamme")} style={thBase}>{SL("gamme","Gamme")} {setSelGammes&&<DropFilter label="" icon sort={{...sortOf("gamme"),asc:"A → Z",desc:"Z → A"}} options={ALL_GAMMES} selected={selGammes} onChange={setSelGammes}/>}<ResizeHandle colId="gamme" nextColId={nextVisible("gamme")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        {show("etat")&&<th aria-sort={ariaSort("etat")} style={thBase}><span style={{whiteSpace:"nowrap"}}>{SL("etat","État")} {setSelEtats&&<DropFilter label="" icon sort={{...sortOf("etat"),asc:"Ordre d'avancement",desc:"Ordre inverse"}} options={ALL_ETATS} selected={selEtats} onChange={setSelEtats} getLabel={o=>ETAT_META[o]?.label||o}/>}{setSelEtats&&<EtatInfoButton style={{marginLeft:4,verticalAlign:"middle"}}/>}</span><ResizeHandle colId="etat" nextColId={nextVisible("etat")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        {show("arrivee")&&<th aria-sort={ariaSort("arrivee")} style={thBase}>{SL("arrivee","Arrivée")} <More on={sort.col==="arrivee"||partial(selMoisArrivee,MONTHS)}>{setSelMoisArrivee&&<DropFilter label="" icon sort={{...sortOf("arrivee"),asc:"Dates passées d'abord (la plus ancienne en tête)",desc:"Date la plus tardive d'abord"}} options={MONTHS} selected={selMoisArrivee} onChange={setSelMoisArrivee}/>}</More><ResizeHandle colId="arrivee" nextColId={nextVisible("arrivee")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        {show("debprod")&&<th aria-sort={ariaSort("debprod")} style={thBase} title="Début de production (planificateur, après publication)">{SL("debprod",tight?"Déb. prod":"Début prod","Début de production")}<ResizeHandle colId="debprod" nextColId={nextVisible("debprod")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        {show("tests")&&<th aria-sort={ariaSort("tests")} style={thBase}>{SL("tests","Tests")} <More on={sort.col==="tests"||partial(selMoisTests,MONTHS)}>{setSelMoisTests&&<DropFilter label="" icon sort={{...sortOf("tests"),asc:"Prochaine date d'abord (à venir)",desc:"Date la plus tardive d'abord",extra:[{id:"old",label:"Date la plus ancienne d'abord"}]}} options={MONTHS} selected={selMoisTests} onChange={setSelMoisTests}/>}</More><ResizeHandle colId="tests" nextColId={nextVisible("tests")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        {show("finprod")&&<th aria-sort={ariaSort("finprod")} style={thBase}>{SL("finprod","Fin prod")} <More on={sort.col==="finprod"||partial(selMoisFinProd,MONTHS)}>{setSelMoisFinProd&&<DropFilter label="" icon sort={{...sortOf("finprod"),asc:"Prochaine date d'abord (à venir)",desc:"Date la plus tardive d'abord",extra:[{id:"old",label:"Date la plus ancienne d'abord"}]}} options={MONTHS} selected={selMoisFinProd} onChange={setSelMoisFinProd}/>}</More><ResizeHandle colId="finprod" nextColId={nextVisible("finprod")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        {show("depart")&&<th aria-sort={ariaSort("depart")} style={thBase}>{SL("depart","Départ","Départ — l'écart à droite de la date = départ actuel moins départ initial : rouge = en retard, gris = en avance ;")} <More on={sort.col==="depart"||partial(selMoisDepart,MONTHS)}>{setSelMoisDepart&&<DropFilter label="" icon sort={{...sortOf("depart"),asc:"Prochaine date d'abord (à venir)",desc:"Date la plus tardive d'abord",extra:[{id:"old",label:"Date la plus ancienne d'abord"},{id:"drift",label:"Plus en retard d'abord (dérive)"}]}} options={MONTHS} selected={selMoisDepart} onChange={setSelMoisDepart}/>}</More><ResizeHandle colId="depart" nextColId={nextVisible("depart")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        {show("alertes")&&<th aria-sort={ariaSort("alertes")} style={thBase} title="RAI à faire avant le départ, achats qui arrivent après le début de production">{SL("alertes","À surveiller")}<ResizeHandle colId="alertes" nextColId={nextVisible("alertes")} colWidths={colWidths} setColWidths={setColWidths} order={allColOrder} userSized={userSized} markSized={()=>setUserSized(true)}/></th>}
        
      </tr></thead>
      <tbody>{rows.map((r,i)=>{
        const done=r.etat==="SHIPPED";
        const meta=getPjMeta(r.pj,r);
        const isSel=sel===r.pj;
        // Même fond que la page (T.surface) par défaut, plutôt qu'une carte blanche — demandé
        // explicitement pour que la liste et la page ne fassent plus qu'un seul aplat.
        const rowBg=isSel?T.surfaceAlt:T.card; /* v514 : ligne choisie en fond doux (le bleu se voyait à travers le voile de la fiche) */ /* v499 : fond de la carte */ // v162 : plus de zébrage ; liseré + teinte 7 % de la couleur d'état au survol
        const rk=(ETAT_META[r.etat]||ETAT_META["NOT ORDERED"]).bar, tintBg=mixHex(T.surface,rk,T.mode==="dark"?.12:.07);
        return(<React.Fragment key={i}><tr className={"e-hov"+(flashPj.has(r.pj)?" e-fx-flash":"")} data-on={isSel?"1":"0"} aria-expanded={isSel} onClick={()=>setSel(sel===r.pj?null:r.pj)} onContextMenu={e=>{e.preventDefault();setRowMenu({pj:r.pj,x:e.clientX,y:e.clientY});}} style={{height:rowH,borderLeft:"4px solid "+(isSel?T.teal500:"transparent"),cursor:"pointer",background:rowBg,transition:"background var(--e-dur-micro) ease, border-color var(--e-dur-micro) ease","--e-hov-bg":tintBg}}>
          <td style={{padding:D.cellY+"px "+PX+"px",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",position:"sticky",left:0,zIndex:5,background:"inherit",boxShadow:scrolledX?"4px 0 6px -4px rgba(15,40,60,.22)":"none"}}>
            <span style={{display:"inline-flex",alignItems:"center",gap:8}}>
              <PjPlate pj={r.pj}/><EpcTag meta={getPjMeta(r.pj,r)} short/>
              {/* v197 : point de dérive retiré (redondant avec la colonne Départ) ; l'étiquette « nouveau / modifié » de l'import reste */}
              <NewMark mark={marks.get(r.pj)}/>
              <button type="button" className="enogia-rowact" aria-label={"Actions pour "+r.pj} aria-haspopup="menu" aria-expanded={!!rowMenu&&rowMenu.pj===r.pj} title="Actions rapides (clic droit)"
                onClick={e=>{e.stopPropagation();const b=e.currentTarget.getBoundingClientRect();setRowMenu({pj:r.pj,x:b.left,y:b.bottom+4});}}
                style={{border:"none",background:"transparent",color:T.ink500,cursor:"pointer",padding:2,borderRadius:8,display:"inline-flex",lineHeight:0}}><NavIcon name="more" size={16}/></button>
            </span>
            {!hiddenCols.has("serie")&&!meta.numSerie&&plannedSnOf(r.pj)&&<div title="S/N prévu d'après l'ordo, fixé à l'arrivée de la machine" style={{fontVariantNumeric:"tabular-nums",fontSize:FZ.xs,color:T.ink500,fontStyle:"italic",lineHeight:1.25,marginTop:1,overflow:"hidden",textOverflow:"ellipsis"}}>prévu {plannedSnOf(r.pj).sn}</div>}
            {!hiddenCols.has("serie")&&meta.numSerie&&<div title={"N° de série : "+meta.numSerie} style={{fontVariantNumeric:"tabular-nums",fontSize:FZ.xs,color:T.ink500,lineHeight:1.25,marginTop:1,overflow:"hidden",textOverflow:"ellipsis"}}>{meta.numSerie}</div>}
          </td>
          {show("projet")&&<td style={{padding:D.cellY+"px "+PX+"px",color:T.ink900,fontSize:FS,fontWeight:600,letterSpacing:"-.005em",lineHeight:1.3,minWidth:tight?84:110}}><div title={meta.nomProjet} style={{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",maxWidth:260}}>{meta.nomProjet}</div></td>}
          {show("pays")&&<td style={{padding:D.cellY+"px "+PX+"px",color:T.ink500,fontSize:FS,lineHeight:1.25}}><span title={meta.pays} style={{display:"inline-flex",alignItems:"center",gap:6}}><span style={{flexShrink:0,display:"inline-flex"}}><CountryFlag pays={meta.pays} size={14}/></span>{!tight&&<span>{meta.pays}</span>}</span></td>}
          {show("chef")&&<td style={{padding:D.cellY+"px "+PX+"px",whiteSpace:"nowrap",textAlign:"center"}}>
            <span title={meta.chefProjet} style={{fontSize:FS,fontWeight:500,color:T.ink900}}>{initials(meta.chefProjet)}</span>{/* v737 (audit Liste, point 1) : initiales en texte, plus de pastille teintée */}
          </td>}
          {show("gamme")&&<td style={{padding:D.cellY+"px "+PX+"px",color:T.ink500,fontSize:FS,whiteSpace:"nowrap"}}><span style={{display:"inline-flex",alignItems:"center",gap:8}}><span style={{width:7,height:7,borderRadius:"50%",background:GAMME_COLORS[r.gamme]||T.ink300,flexShrink:0,boxShadow:dotRing()}}/>{r.gamme}</span></td>}
          {show("etat")&&<td style={{padding:D.cellY+"px "+PX+"px"}}>{pinOk&&setEtatFor?<HoverPop width={270} render={()=><EtatPopBody r={r} df={df}/>} style={{display:"inline-block"}}><span onClick={e=>e.stopPropagation()} style={{display:"inline-block",maxWidth:"100%"}}><EtatSelect compact pill value={r.etat} onChange={e=>setEtatFor(r.pj,e.target.value)}/></span></HoverPop>:<HoverPop width={270} render={()=><EtatPopBody r={r} df={df}/>}><span style={{display:"inline-flex",maxWidth:190}}><Badge etat={r.etat}/></span></HoverPop>}</td>}
          {show("arrivee")&&<td style={{padding:D.cellY+"px "+PX+"px",color:T.ink500,fontSize:FS,whiteSpace:"nowrap"}}>{fmtMode(r.arrivee?new Date(r.arrivee):null,df)}</td>}
          {show("debprod")&&<td style={{padding:D.cellY+"px "+PX+"px",color:T.ink500,fontSize:FS,whiteSpace:"nowrap"}}>{fmtMode(r.debutProd?new Date(r.debutProd):null,df)}</td>}
          {show("tests")&&<td style={{padding:D.cellY+"px "+PX+"px",color:T.ink500,fontSize:FS,lineHeight:1.3}}>
            {/* Dates qui peuvent passer sur 2 lignes (début → / fin) quand la place manque, pastille de présence à droite : la hauteur de ligne reste fixe. */}
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              {/* v737 (audit Liste, point 6) : toujours sur une ligne, « 17 → 21 déc » */}<span style={{minWidth:0,flexShrink:tight?1:0,whiteSpace:tight?"normal":"nowrap"}}><span style={{whiteSpace:"nowrap"}}>{r.tests?tStart(r):"—"}</span>{r.testsFin&&<>{" "}<span style={{color:T.ink300}}>→</span>{" "}<span style={{whiteSpace:"nowrap"}}>{fmtMode(new Date(r.testsFin),df)}</span></>}</span>
              {canEditMeta&&<TestPick r={r} save={savePjMetaOverride}/>}
              {r.testVedette&&r.testVedette!=="Tests"&&<span title={"Test mis en avant : "+r.testVedette} style={{fontSize: 12,color:T.ink500,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",maxWidth:90}}>{r.testVedette}</span>}
              {pinOk&&setClientPresenceFor
                ?<PresenceCell r={r} tight={tight} onChange={v=>setClientPresenceFor(r.pj,v)}/>
                :presenceKind(r.clientPresence)&&<span style={{flexShrink:0,display:"inline-flex"}}><PresenceChip kind={presenceKind(r.clientPresence)} date={presenceFirstDate(r.clientPresence)} dates={presenceDates(r.clientPresence)} short/></span>}
            </div>
          </td>}
          {show("finprod")&&<td style={{padding:D.cellY+"px "+PX+"px",color:T.ink500,fontSize:FS,whiteSpace:"nowrap"}}>{fmtMode(r.finProd?new Date(r.finProd):null,df)}</td>}
          {show("depart")&&<td style={{padding:D.cellY+"px "+PX+"px",fontWeight:done?500:600,color:done?T.ink500:T.ink900,fontSize:FS,whiteSpace:"nowrap"}}>{/* v722 : départ en noir, couleur seulement sur un retard */}<DepartEdit r={r} onSet={onSetDepart}>{r.drift!=null&&r.drift!==0?<HoverPop width={250} render={()=><DriftPopBody r={r} df={df}/>}><span>{fmtMode(r.depart?new Date(r.depart):null,df)}<span style={{marginLeft:6,fontSize:FZ.xs,fontWeight:r.drift>0?600:500,color:r.drift>0?T.red600:T.ink500}}>{r.drift>0?"+":"−"}{Math.abs(r.drift)} j</span></span></HoverPop>:fmtMode(r.depart?new Date(r.depart):null,df)}</DepartEdit></td>}
          {show("alertes")&&<td style={{padding:D.cellY+"px "+PX+"px"}}><span style={{display:"flex",flexDirection:"column",alignItems:"flex-start",gap:4}}><RaiMark r={r} col/><AchMark r={r} col/></span></td>}
          
        </tr>
        </React.Fragment>);
      })}</tbody>
    </table>
    </div>
  </div>
  {/* v202 : fiche du PJ en pop-up central (flou derrière, ouverture et fermeture animées) — demandé */}
  {sel&&data.some(x=>x.pj===sel)&&<React.Suspense fallback={null}><RowDialog key={sel} r={data.find(x=>x.pj===sel)} onClose={()=>setSel(null)} comments={comments} addComment={addComment} deleteComment={deleteComment}
    pinOk={pinOk} delays={delays} delayTypes={delayTypes} setDelayTypes={setDelayTypes} addDelayAllocation={addDelayAllocation} deleteDelayAllocation={deleteDelayAllocation}
    addDelayComment={addDelayComment} deleteDelayComment={deleteDelayComment} authorName={authorName} savePjMetaOverride={savePjMetaOverride} canEditMeta={canEditMeta}/></React.Suspense>}
  {rowMenu&&(()=>{const mr=data.find(x=>x.pj===rowMenu.pj);return <RowMenu pj={rowMenu.pj} x={rowMenu.x} y={rowMenu.y} etat={mr&&mr.etat} canSetEtat={!!(pinOk&&setEtatFor)}
    onOpen={()=>setSel(rowMenu.pj)} onComment={()=>{setSel(rowMenu.pj);focusComment();}} onSetEtat={id=>setEtatFor(rowMenu.pj,id)} onClose={closeRowMenu}/>;})()}
  </div>);
}
