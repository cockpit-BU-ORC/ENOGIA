import React, { useState, useEffect, useMemo, useRef } from "react";
import { PHASES } from "../ganttPhases";
import { isPhone } from "../useIsPhone";
import { EtatInfoButton } from "./ProdStagesUI";
import { T, FZF, mixHex, stageSoft, btn as themeBtn, inkOn } from "../theme";
import { fmt } from "../parsers";
import { getPjMeta, ETAT_META, ALL_ETATS, MONTHS, today, PjPlate } from "../pjMeta";
import { DropFilter, pressable, Chip, Segmented } from "./SharedUI";
import { PjDialog } from "./RowDetail";
import { gapRanges } from "../workDays";
import { smooth } from "../scrollMode";
import { useFitHeight } from "../fitHeight";
import { GanttLatePhone } from "./GanttLatePhone";
import { MoreMenu } from "./MoreMenu"; // v865

// Couleurs lues à chaque rendu (accesseurs) : un tableau figé à l'import garderait le thème clair.
export { PHASES } from "../ganttPhases";

// v171 (maquette validée) : une teinte unie par palier d'écart vs planning initial, au lieu du dégradé continu.
//   ≤ 3 j (ou en avance) = vert · 4 à 10 j = orange · > 10 j = rouge · pas de planning initial = gris.
export const DRIFT_LEVELS=()=>[
  {id:"ok",label:"À l'heure ou en avance (≤ 3 j)",c:T.emerald500},
  {id:"warn",label:"Retard de 4 à 10 j",c:T.amber500},
  {id:"late",label:"Retard de plus de 10 j",c:T.red500},
  {id:"none",label:"Pas de planning initial",c:T.ink300},
];
export function driftColor(d){
  const L=DRIFT_LEVELS();
  if(d==null)return L[3].c;
  return d>10?L[2].c:d>3?L[1].c:L[0].c;
}

// selEtats/selPJs (demandé explicitement : "mettre en place un système de filtre pour enlever
// certain PJ ou certain état") — même état que la liste (App.js), donc filtrer ici filtre aussi la
// liste et inversement, sans dupliquer la logique de filtrage.
export function GanttView({onYear,onOps,onMode,data,progress,df,selEtats,setSelEtats,allPJs,selPJs,setSelPJs,comments,addComment,deleteComment,pinOk,delays,delayTypes,setDelayTypes,addDelayAllocation,deleteDelayAllocation,addDelayComment,deleteDelayComment,authorName,savePjMetaOverride,canEditMeta,closurePeriods,productionExclusions}){
  const [sel,setSel]=useState(null);
  const [tip,setTip]=useState(null); // v142 : infobulle propre (PJ survolé + position)
  // v841 (lot 5 du téléphone) : au téléphone, Retards en cartes (GanttLatePhone) ; « Voir la frise » ramène la frise
  const [frise,setFrise]=useState(false),cards=isPhone()&&!frise;
  const [legOpen,setLegOpen]=useState(false),phFrise=isPhone()&&frise; // v865 (reste de la V841) : au téléphone, légende et période de la frise dans ⋯
  const [fOpen,setFOpen]=useState(false); // v738 (audit Gantt, point 1) : au téléphone, filtres repliés derrière « Filtres »
  const [vw,setVw]=useState({l:0,w:0}); // v738 (point 6) : partie visible de la frise, pour signaler un départ hors fenêtre
  const vwRaf=useRef(0);
  const todayYear=today.getFullYear();
  // Plage dynamique : couvre toujours l'année en cours, étendue si des machines
  // ont des jalons avant/après (ex. départ en janvier de l'année suivante).
  const {yearStart,yearEnd}=useMemo(()=>{
    let min=null,max=null;
    data.forEach(r=>{
      [r.arrivee,r.tests,r.testsFin,r.finProd,r.depart].forEach(v=>{
        if(!v)return;const dt=new Date(v);
        if(!min||dt<min)min=dt;
        if(!max||dt>max)max=dt;
      });
    });
    let s=min?new Date(min.getFullYear(),0,1):new Date(todayYear,0,1);
    let e=max?new Date(max.getFullYear(),11,31):new Date(todayYear,11,31);
    if(s>new Date(todayYear-1,0,1))s=new Date(todayYear-1,0,1); // v423 : on peut remonter à l'an dernier
    if(e<new Date(todayYear,11,31))e=new Date(todayYear,11,31);
    return{yearStart:s,yearEnd:e};
  },[data,todayYear]);
  const totalDays=Math.round((yearEnd-yearStart)/86400000)+1;
  const months=useMemo(()=>{
    const out=[];
    let cur=new Date(yearStart.getFullYear(),yearStart.getMonth(),1);
    const end=new Date(yearEnd.getFullYear(),yearEnd.getMonth(),1);
    while(cur<=end){out.push(new Date(cur));cur=new Date(cur.getFullYear(),cur.getMonth()+1,1);}
    return out;
  },[yearStart,yearEnd]);
  const multiYear=yearStart.getFullYear()!==yearEnd.getFullYear();
  // Dézoom par défaut (demandé explicitement : "voir 6 mois en une fois") — niveau 6px/jour ajouté
  // sous l'ancien minimum (10), et utilisé comme valeur de départ plutôt que le niveau médian.
  const ZOOM_LEVELS=[6,10,14,18,26,36,50];
  const ZMIN=4,ZMAX=56;
  const [dayW,setDayW]=useState(ZOOM_LEVELS[0]); // px par jour — ajustable via les boutons ou Ctrl + molette (v162 : zoom continu, centré sur le curseur)
  // Mémorise le jour actuellement affiché à gauche de l'écran avant de changer le zoom,
  // pour recentrer la vue sur la même période après — sinon zoomer fait "sauter" le planning.
  const anchorDayRef=React.useRef(null); // {day, off} : jour qui doit rester sous le même repère (off px du bord gauche de la frise)
  const captureAnchor=(off=0)=>{if(scrollRef.current)anchorDayRef.current={day:(scrollRef.current.scrollLeft+off)/dayW,off};};
  const clampZ=w=>Math.round(Math.max(ZMIN,Math.min(ZMAX,w))*10)/10;
  // v146.13 : colonne Projet calée sur le texte réel (nom complet visible), comme dans le Calendrier.
  const colW=useMemo(()=>{
    let ctx=null;try{ctx=document.createElement("canvas").getContext("2d");}catch(e){}
    const ms=(t,f)=>{if(!ctx)return String(t).length*7;ctx.font=f;return ctx.measureText(t).width;};
    let w=0;
    data.forEach(r=>{const m=getPjMeta(r.pj,r);
      const l1=8+7+ms(r.pj,"700 "+FZF.sm+"px "+T.fontMono)+7+ms(r.gamme||"","700 "+FZF.xs+"px "+T.font)+12+60;
      const l2=15+17+ms(m.nomProjet||"","500 "+FZF.xs+"px "+T.font);
      w=Math.max(w,l1,l2);});
    if(isPhone())return 96; // téléphone : plaque du PJ et écart dessous (v738), la frise garde la place
    return Math.min(400,Math.max(280,Math.ceil(w+16*2+70))); // v537 : + la pastille d'écart
  },[data]);
  const endPad=Math.round((typeof window!=="undefined"?window.innerWidth:1400)/2);
  const rowH=52; // v537 : couloirs de 52 px · v283 (audit apple-design, lot 2) : 2 lignes d'étiquette (PJ + gamme, client), n° de série au survol — 60 px avant
  // En-tête à 3 bandes — mois, puis numéro de semaine ("SXX", demandé explicitement : "rajouter les
  // SXX (numéro de semaine) dans la page gantt"), puis le repère jour existant — plutôt que de
  // remplacer ce dernier, pour ne pas perdre le détail jour tout en ajoutant le numéro de semaine.
  // v251 (maquette A « Gantt épuré » de Claude Design, choisie par Gabriel) : en-tête sur deux bandes seulement — le mois en gras,
  // puis la semaine et la date de son lundi sur une seule ligne (« S45 · 2 ») ; l'ancienne bande des jours est fusionnée.
  const MONTH_BAND_H=30, WEEK_NUM_BAND_H=dayW>=12?20:0; // v537 : les semaines n'apparaissent qu'au zoom
  const DAY_BAND_H=dayW>=22?20:0; // v545 (« où sont les améliorations jours et semaines ? ») : zoom Mois = une colonne par jour
  const HEADER_H=MONTH_BAND_H+WEEK_NUM_BAND_H+DAY_BAND_H;
  // Même formule que CalendarView (weekNum) — numéro ISO-like de semaine à partir du 1er janvier.
  const weekNum=d=>{const j=new Date(d.getFullYear(),0,1);return Math.ceil(((d-j)/86400000+j.getDay()+1)/7);};
  const scrollRef=React.useRef(null);
  const [fitRef,fitH]=useFitHeight(); // v601 : le Gantt descend jusqu'au bas de la fenêtre
  const scrollSet=React.useCallback(n=>{scrollRef.current=n;fitRef(n);},[fitRef]);
  const topScrollRef=React.useRef(null);
  // v537 (maquette v535 « Gantt A · couloirs nets ») : zoom par période — la frise visible couvre un trimestre, un semestre ou un an
  const fitDays=n=>{const w=(scrollRef.current?scrollRef.current.clientWidth:1200)-colW;captureAnchor();setDayW(clampZ(w/n));};
  const span=dayW>0&&scrollRef.current?Math.round((scrollRef.current.clientWidth-colW)/dayW):182;
  const per=span<=50?"m":span<=120?"q":span<=260?"s":"y";
  const dayOf=d=>Math.round((d-yearStart)/86400000);
  const xOf=d=>dayOf(d)*dayW;

  // Centre un point x (px) dans la zone visible du planning (la colonne PJ de gauche, collée, n'en fait
  // pas partie) — demandé : « les centrer sur la date du jour ».
  const centerTarget=x=>Math.max(0,x-((scrollRef.current?scrollRef.current.clientWidth:1000)-colW)/2);

  // positionne le scroll sur "aujourd'hui" au premier rendu
  useEffect(()=>{
    if(scrollRef.current){
      const target=centerTarget(xOf(today)+dayW/2);
      scrollRef.current.scrollLeft=target;
      if(topScrollRef.current)topScrollRef.current.scrollLeft=target;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  // recentre la vue sur la même période après un changement de zoom (dayW)
  useEffect(()=>{
    if(anchorDayRef.current==null)return;
    const target=Math.max(0,anchorDayRef.current.day*dayW-anchorDayRef.current.off);
    if(scrollRef.current)scrollRef.current.scrollLeft=target;
    if(topScrollRef.current)topScrollRef.current.scrollLeft=target;
  },[dayW]);

  // Ctrl + molette (ou pincement du pavé tactile) : zoom continu centré sur le curseur
  const dayWRef=useRef(dayW);dayWRef.current=dayW;
  useEffect(()=>{
    const el=scrollRef.current;if(!el)return undefined;
    const onWheel=e=>{
      if(!(e.ctrlKey||e.metaKey))return;
      e.preventDefault();
      const rect=el.getBoundingClientRect();
      const off=Math.max(0,e.clientX-rect.left-colW);
      anchorDayRef.current={day:(el.scrollLeft+off)/dayWRef.current,off};
      const f=Math.exp(-e.deltaY*0.0022);
      setDayW(w=>clampZ(w*f));
    };
    el.addEventListener("wheel",onWheel,{passive:false});
    return()=>el.removeEventListener("wheel",onWheel);
  },[colW]);

  // synchronisation bidirectionnelle entre la barre de scroll du haut (factice) et le contenu réel
  const syncFromBottom=()=>{const el=scrollRef.current;if(!el)return;if(topScrollRef.current)topScrollRef.current.scrollLeft=el.scrollLeft;
    clearTimeout(vwRaf.current);vwRaf.current=setTimeout(()=>{vwRaf.current=0;const e=scrollRef.current;if(e)setVw(v=>v.l===e.scrollLeft&&v.w===e.clientWidth?v:{l:e.scrollLeft,w:e.clientWidth});},120);}; // v823 : relu à l'arrêt du défilement (120 ms), plus à chaque image : tout le Gantt se redessinait
  useEffect(()=>{const t=setTimeout(syncFromBottom,60);return()=>{clearTimeout(t);clearTimeout(vwRaf.current);};}); // eslint-disable-line react-hooks/exhaustive-deps -- relit la fenêtre visible après chaque rendu (zoom, filtres)

  const scrollToDay=dIdx=>{
    if(scrollRef.current){
      const target=centerTarget(dIdx*dayW+dayW/2),far=Math.abs(target-scrollRef.current.scrollLeft)>scrollRef.current.clientWidth*2,bh=far?"auto":smooth(); // v545 : saut direct de loin (le défilement doux était interrompu au zoom Mois)
      scrollRef.current.scrollTo({left:target,behavior:bh});
      if(topScrollRef.current)topScrollRef.current.scrollTo({left:target,behavior:bh});
    }
  };

  // v545 : « Aujourd'hui » centre le repère tel qu'il est dessiné (au zoom Mois, le calcul par la largeur des jours tombait à côté)
  const todayMarkRef=useRef(null);
  const scrollToToday=()=>{const el=scrollRef.current,m=todayMarkRef.current;if(!el||!m){scrollToDay(dayOf(today));return;}
    const r=m.getBoundingClientRect(),b=el.getBoundingClientRect(),target=Math.max(0,el.scrollLeft+(r.left+r.width/2)-(b.left+colW+(el.clientWidth-colW)/2));
    el.scrollTo({left:target,behavior:"auto"});if(topScrollRef.current)topScrollRef.current.scrollTo({left:target,behavior:"auto"});};
  const scrollTodayRef=useRef(null);scrollTodayRef.current=scrollToToday;
  useEffect(()=>{if(!frise)return undefined;const t=requestAnimationFrame(()=>scrollTodayRef.current&&scrollTodayRef.current());return()=>cancelAnimationFrame(t);},[frise]); // v841 : la frise cachée par les cartes se centre sur aujourd'hui quand on l'ouvre
  useEffect(()=>{const h=()=>scrollTodayRef.current&&scrollTodayRef.current();window.addEventListener("enogia:today",h);return()=>window.removeEventListener("enogia:today",h);},[]);

  // graduations : un repère par début de semaine (lundi)
  const weekMarks=useMemo(()=>{
    const marks=[];
    let cur=new Date(yearStart);
    while(cur.getDay()!==1)cur=new Date(cur.getTime()+86400000);
    while(cur<=yearEnd){marks.push(new Date(cur));cur=new Date(cur.getTime()+7*86400000);}
    return marks;
  },[yearStart,yearEnd]);

  const bpct=(as,bs)=>{if(!as||!bs)return null;const a=new Date(as),b=new Date(bs);return{left:xOf(a),width:Math.max(xOf(b)-xOf(a),6)};};
  // Hauteur calculée explicitement (plutôt que de laisser le flex/sticky la déduire du contenu) —
  // le trait "aujourd'hui" s'appuyait sur bottom:0, qui ne retombait pas toujours exactement en bas
  // de la dernière ligne ("le trait rouge ne va pas au bout") ; une hauteur numérique garantit que
  // la colonne de gauche, la zone du planning et le trait font tous exactement la même hauteur.
  const GROUP_H=34;
  const [grouped,setGroupedS]=useState(()=>{try{return localStorage.getItem("enogia_gantt_group")==="1";}catch(e){return false;}});
  const setGrouped=v=>{setGroupedS(v);try{localStorage.setItem("enogia_gantt_group",v?"1":"0");}catch(e){}};
  // v162 : regroupement par projet (en-tête de groupe + étendue arrivée → départ du projet)
  const items=useMemo(()=>{
    if(!grouped)return data.map(r=>({r}));
    const m=new Map();
    data.forEach(r=>{const n=getPjMeta(r.pj,r).nomProjet;const k=n&&n!=="—"?n:"Sans nom de projet";if(!m.has(k))m.set(k,[]);m.get(k).push(r);});
    const out=[];
    [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],"fr")).forEach(([k,rs])=>{
      const arr=rs.map(r=>r.arrivee).filter(Boolean).sort()[0]||null;
      const dep=rs.map(r=>r.depart).filter(Boolean).sort().slice(-1)[0]||null;
      out.push({g:k,n:rs.length,from:arr,to:dep});
      rs.forEach(r=>out.push({r}));
    });
    return out;
  },[data,grouped]);
  const ganttH=HEADER_H+items.reduce((n,it)=>n+(it.g?GROUP_H:rowH),0);

  return(<div className="enogia-view-in" style={{background:T.surface,borderRadius:20,overflow:"hidden",boxShadow:T.shadowCard,fontFamily:T.font}}>{/* v501 : carte douce de l'accueil */}
    <div className="e-tb e-gantt-tb" style={{display:"flex",gap:10,padding:"14px 18px",borderBottom:"1px solid "+T.line,alignItems:"center",flexWrap:"wrap",background:T.surface}}>
      {onOps&&<Segmented label="Gantt" size="md" value="detail" onChange={v=>v==="ops"?onOps():v==="codir"&&onMode&&onMode("codir")} options={[["ops","Tâches"],["detail","Retards"],["codir","CODIR"]]}/>}{/* v722 : même en-tête que le Gantt des tâches */}
      {/* Plus petite + italique (demandé explicitement) : une note d'usage secondaire, pas un titre. */}
      {isPhone()&&frise&&<button type="button" onClick={()=>setFrise(false)} style={themeBtn("sec","sm")}>Cartes</button>}
      {phFrise&&<MoreMenu label="Période et légende de la frise" items={[...[["m","Mois",35],["q","Trimestre",91],["s","Semestre",182],["y","Année",365]].map(([k,l,d])=>({label:(per===k?"✓ ":"")+"Afficher : "+l.toLowerCase(),onClick:()=>fitDays(d)})),{label:legOpen?"Masquer la légende":"Afficher la légende",onClick:()=>setLegOpen(o=>!o)}]}/>}
      <span className="e-gantt-per" hidden={cards||phFrise}><Segmented label="Période affichée" options={[["m","Mois"],["q","Trimestre"],["s","Semestre"],["y","Année"]]} value={per} onChange={k=>fitDays({m:35,q:91,s:182,y:365}[k])}/></span>
      <span className="e-gantt-yr" hidden={cards} style={{fontSize:FZF.sm,fontWeight:500,color:T.ink500,fontVariantNumeric:"tabular-nums"}}>{multiYear?yearStart.getFullYear()+" – "+yearEnd.getFullYear():yearStart.getFullYear()}</span>{/* v738 (point 7) : l'année en gris à côté de la période, plus un titre entre deux sélecteurs */}
      <button type="button" hidden={cards} className="e-gantt-today enogia-btn-ind" onClick={scrollToToday} style={themeBtn("ghost","sm")}>Aujourd'hui</button>
      <button type="button" className="e-gantt-fbtn" aria-expanded={fOpen} onClick={()=>setFOpen(!fOpen)} style={themeBtn("sec","sm")}>Filtres</button>
      {/* Filtres État + PJ (demandé explicitement : "système de filtre pour enlever certain PJ ou
          certain état") — même état que la liste (App.js), donc filtrer ici filtre aussi la liste. */}
      <div className="e-gantt-flt" data-open={fOpen?"1":undefined} style={{display:"flex",gap:8,marginLeft:"auto",alignItems:"center",flexWrap:"wrap"}}>
        {setSelEtats&&<DropFilter label="État" options={ALL_ETATS} selected={selEtats} onChange={setSelEtats} getLabel={o=>ETAT_META[o]?.label||o}/>}
        {setSelEtats&&<EtatInfoButton/>}
        {allPJs&&<DropFilter label="PJ" options={allPJs} selected={selPJs||new Set(allPJs)} onChange={setSelPJs}/>}
        <Chip toggle on={grouped} onClick={()=>setGrouped(!grouped)} title="Regrouper les lignes par projet">Par projet</Chip>
        {onYear&&<button type="button" onClick={onYear} className="enogia-btn-ind" style={themeBtn("sec","sm")}>Vue de l'année</button>}
      </div>
    </div>

    {/* v184 : légende de la maquette validée — v283 : remontée sous la barre d'outils (toujours visible) */}
    {cards&&<GanttLatePhone data={data} delays={delays} onOpen={setSel} onFrise={()=>setFrise(true)}/>}
    <div hidden={cards||(phFrise&&!legOpen)} style={{padding:"6px 18px",borderBottom:"1px solid "+T.line,display:cards||(phFrise&&!legOpen)?"none":"flex",gap:"6px 18px",flexWrap:"wrap",alignItems:"center",background:T.surface,fontSize:FZF.sm,color:T.ink700}}>
      {[["Production",stageSoft().production.solid],["Tests",stageSoft().tests.solid],["Packaging",stageSoft().finProd.solid]].map(([l,c])=><span key={l} style={{display:"inline-flex",alignItems:"center",gap:6}}><span aria-hidden="true" style={{width:18,height:10,borderRadius:4,background:c}}/>{l}</span>)}
      <span style={{display:"inline-flex",alignItems:"center",gap:6}}><span aria-hidden="true" style={{width:18,height:10,borderRadius:3,backgroundImage:"repeating-linear-gradient(135deg,"+T.ink300+" 0 1.5px,transparent 1.5px 5px)"}}/>Rien de prévu ou atelier fermé</span>{/* v738 (point 3) */}
      <span style={{display:"inline-flex",alignItems:"center",gap:6}}><span aria-hidden="true" style={{width:18,height:0,borderTop:"3px dotted "+T.ink300}}/>Planning initial</span>
      <span style={{display:"inline-flex",alignItems:"center",gap:6}}><span aria-hidden="true" style={{width:10,height:10,background:stageSoft().depart?stageSoft().depart.solid:stageSoft().finProd.solid,transform:"rotate(45deg)"}}/>Départ</span>
      <span className="e-gantt-hint" style={{marginLeft:"auto",color:T.ink500}}>Ctrl + molette pour zoomer · un clic ouvre la fiche</span>
    </div>
    {/* v738 (audit Gantt, point 10) : plus de barre de défilement en haut — la molette, le glisser et la barre du bas suffisent */}

    <div ref={scrollSet} onScroll={syncFromBottom} style={{display:cards?"none":"flex",overflowX:"auto",overflowY:"auto",maxHeight:fitH||"calc(100dvh - 300px)",position:"relative"}}>
      <div style={{width:colW,height:ganttH,flexShrink:0,position:"sticky",left:0,zIndex:8,background:T.surface,borderRight:"1px solid "+T.line,boxShadow:"2px 0 6px rgba(15,40,60,.04)"}}>
        <div className="enogia-lblcell" style={{height:HEADER_H,padding:"0 16px",display:"flex",alignItems:"center",fontFamily:T.font,fontSize:FZF.xs,fontWeight:500,color:T.ink500,borderBottom:"1px solid "+T.line,background:T.surface,position:"sticky",top:0,zIndex:9}}>Projet</div>
        {items.map((it,ri)=>{
          if(it.g)return(<div key={"g"+ri} className="enogia-lblcell" style={{height:GROUP_H,boxSizing:"border-box",padding:"0 16px",display:"flex",alignItems:"center",gap:8,background:T.surfaceAlt,borderBottom:"1px solid "+T.line,fontSize:FZF.sm,fontWeight:500,color:T.ink700,overflow:"hidden"}}>
            <span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{it.g}</span><span style={{fontWeight:600,color:T.ink500,flexShrink:0}}>{it.n}</span></div>);
          const r=it.r;
          const meta=getPjMeta(r.pj,r);
          const isSel=sel===r.pj;
          return(<div key={ri} className="enogia-lblcell e-hov" data-on={isSel?"1":"0"} {...pressable(()=>setSel(isSel?null:r.pj),{"aria-pressed":isSel})} title={meta.numSerie?"S/N "+meta.numSerie:undefined} style={{height:rowH,boxSizing:"border-box",padding:"3px 14px 3px 16px",display:"flex",flexDirection:"column",justifyContent:"center",gap:1,borderBottom:"1px solid "+T.surfaceAlt,borderLeft:"3px solid "+(isSel?T.teal500:"transparent"),background:isSel?T.surfaceAlt:"transparent",cursor:"pointer",transition:"background var(--e-dur-micro) ease, border-color var(--e-dur-micro) ease","--e-hov-bg":T.surfaceAlt}}>
            {(()=>{const dl=r.drift==null?null:r.drift>10?"late":r.drift>3?"warn":"ok",bg=dl==="late"?T.red100:dl==="warn"?T.amber100:dl==="ok"?T.emerald100:null,fg=dl==="late"?T.red600:dl==="warn"?T.amber600:T.emerald600;
              const dTxt=bg&&r.drift!==0?(r.drift>0?"+":"−")+Math.abs(r.drift)+" j":"";
              if(isPhone())return <span title={meta.nomProjet} style={{display:"flex",flexDirection:"column",alignItems:"flex-start",gap:2}}><PjPlate pj={r.pj}/>{dTxt&&<span style={{fontSize:12,fontWeight:dl==="late"?600:500,color:dl==="late"?fg:T.ink500,fontVariantNumeric:"tabular-nums"}}>{dTxt}</span>}</span>; // v738 (point 2) : plaque et écart, le nom à l'ouverture de la fiche
              return <span style={{display:"flex",alignItems:"center",gap:10,minWidth:0}}><PjPlate pj={r.pj}/><span style={{minWidth:0,flex:1}}><b style={{display:"block",fontSize:FZF.sm,fontWeight:600,color:T.ink900,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{meta.nomProjet&&meta.nomProjet!=="—"?meta.nomProjet:r.gamme}</b>{!r.depart&&<small style={{fontSize:FZF.xs,color:T.ink500,whiteSpace:"nowrap"}}>sans date de départ</small>}</span>
                {bg&&r.drift!==0&&<span title="Écart du départ sur le planning initial" style={{flexShrink:0,fontSize: 12,fontWeight:500,color:dl==="late"?fg:T.ink500,fontVariantNumeric:"tabular-nums"}}>{(r.drift>0?"+":"−")+Math.abs(r.drift)+" j"}</span>}</span>;})()} {/* v545 (« je ne veux pas en gros le retard par rapport à l'initial ») : petit texte, rouge au-delà de 10 j */}
          </div>);
        })}
      </div>

      {/* Sans overflow:"hidden" ici (retiré) : un ancestor avec overflow≠visible — même "hidden" —
          devient lui-même le conteneur de référence pour tout position:sticky à l'intérieur, donc
          l'en-tête mois/semaines ci-dessous ne restait plus accroché au défilement réel (celui du
          conteneur englobant, scrollRef) mais à cette boîte-ci, qui ne défile jamais elle-même
          ("il faut que les mois ... restent figés" — régression introduite par le correctif précédent
          contre le débordement des marqueurs). Les marqueurs ne peuvent de toute façon pas avoir une
          position x négative (xOf est calculé à partir de yearStart, qui couvre toujours la date la
          plus ancienne), donc ce correctif n'était pas nécessaire pour eux. */}
      <div style={{position:"relative",width:totalDays*dayW,height:ganttH,flexShrink:0}}>
        {/* en-tête mois + numéro de semaine + semaines (repère jour) */}
        <div style={{height:HEADER_H,position:"sticky",top:0,zIndex:7,borderBottom:"1px solid "+T.line,background:T.surface}}>
          {months.map((ms,mi)=>{const me=new Date(ms.getFullYear(),ms.getMonth()+1,1);const w=(xOf(me)-xOf(ms));const isCur=ms.getFullYear()===todayYear&&ms.getMonth()===today.getMonth();
            return(<div key={mi} style={{position:"absolute",left:xOf(ms),width:w,top:0,height:MONTH_BAND_H,display:"flex",alignItems:"flex-end",justifyContent:"flex-start",padding:"0 8px 2px",boxSizing:"border-box",overflow:"clip",whiteSpace:"nowrap",fontSize:FZF.md,fontWeight:600,color:isCur?T.ink900:T.ink700,borderLeft:"1px solid "+T.line}}><span style={{position:"sticky",left:colW+8}}>{MONTHS[ms.getMonth()]}{multiYear?" "+ms.getFullYear():""}</span></div>);
          })}
          {/* Bande "SXX" (demandé explicitement), une fois par semaine, séparée du repère jour
              ci-dessous plutôt que de le remplacer. */}
          {WEEK_NUM_BAND_H>0&&weekMarks.map((wm,wi)=>(
            <div key={wi} title={"Semaine "+weekNum(wm)+" — lundi "+fmt(wm)} style={{position:"absolute",left:xOf(wm),top:MONTH_BAND_H,height:WEEK_NUM_BAND_H,width:dayW*7,display:"flex",alignItems:"center",justifyContent:"center",gap:3,fontSize:FZF.xs,whiteSpace:"nowrap",overflow:"hidden",borderLeft:"1px solid "+T.surfaceAlt,fontVariantNumeric:"tabular-nums"}}><b style={{color:T.ink500}}>S{weekNum(wm)}</b>{dayW*7>=46&&<span style={{color:T.ink300}}>· {wm.getDate()}</span>}</div>
          ))}
          {DAY_BAND_H>0&&weekMarks.flatMap(wm=>[0,1,2,3,4,5,6].map(k=>{const d=new Date(wm.getFullYear(),wm.getMonth(),wm.getDate()+k),we=k>4,isT=d.toDateString()===today.toDateString();
            return <div key={wm.getTime()+"-"+k} style={{position:"absolute",left:xOf(d),top:MONTH_BAND_H+WEEK_NUM_BAND_H,height:DAY_BAND_H,width:dayW,display:"flex",alignItems:"center",justifyContent:"center",fontSize: 12,fontVariantNumeric:"tabular-nums",whiteSpace:"nowrap",overflow:"hidden",color:isT?T.red600:we?T.ink300:T.ink500,fontWeight:isT?600:500,background:we?T.surfaceAlt:"transparent"}}>{dayW>=34?["L","M","M","J","V","S","D"][k]+" ":""}{d.getDate()}</div>;}))}
        </div>

        {/* lignes de fond + grille */}
        {items.map((it,ri)=>{
          if(it.g){const gb=bpct(it.from,it.to);return(<div key={"g"+ri} style={{height:GROUP_H,boxSizing:"border-box",position:"relative",background:T.surfaceAlt,borderBottom:"1px solid "+T.line}}>
            {gb&&<div aria-hidden="true" style={{position:"absolute",left:gb.left,width:gb.width,top:"50%",height:6,transform:"translateY(-50%)",borderRadius:4,background:mixHex(T.surfaceAlt,T.ink500,.45)}}/>}
          </div>);}
          const r=it.r;
          // v389 : la barre commence au début de la production (l'arrivée = un losange) et finit au départ, ou à la fin des tests / du packaging s'ils le dépassent
          const wEnd=[r.depart,r.testsFin,r.finProd,...(Array.isArray(r.steps)?r.steps.filter(x=>!x.ms).map(x=>x.to):[])].filter(Boolean).sort().pop(); // v647 : tâches publiées
          const mb=bpct(r.debutProd&&r.arrivee&&r.debutProd>r.arrivee?r.debutProd:r.arrivee,wEnd);
          const isSel=sel===r.pj;
          return(<div key={ri} onClick={()=>setSel(isSel?null:r.pj)} onMouseMove={e=>setTip({r,x:e.clientX,y:e.clientY})} onMouseLeave={()=>setTip(null)} style={{height:rowH,boxSizing:"border-box",position:"relative",borderBottom:"1px solid "+T.surfaceAlt,background:isSel?T.surfaceAlt:"transparent",cursor:"pointer"}}>
            {WEEK_NUM_BAND_H>0&&weekMarks.map((wm,wi)=><div key={wi} style={{position:"absolute",left:xOf(wm),top:0,bottom:0,width:1,background:T.surfaceAlt}}/>)}
            {DAY_BAND_H>0&&weekMarks.map((wm,wi)=><div key={"we"+wi} aria-hidden="true" style={{position:"absolute",left:xOf(new Date(wm.getFullYear(),wm.getMonth(),wm.getDate()+5)),top:0,bottom:0,width:dayW*2,background:T.surfaceAlt,opacity:.6}}/>)}
            {months.map((ms,mi)=><div key={mi} style={{position:"absolute",left:xOf(ms),top:0,bottom:0,width:1,background:T.line}}/>)}
            {/* v184 (maquette validée, « le Gantt est illisible ») : une barre par machine découpée par étape —
                production (arrivée → tests), tests (tests → fin prod), fin de prod (fin prod → départ) —, l'écart écrit en clair
                au bout de la barre, le planning initial en pointillés dessous. Plus de pastilles A/T/F/D superposées. */}
            {mb&&(()=>{
              const S=stageSoft(),dOf=v=>v?new Date(v):null,arr=dOf(r.arrivee),dep=dOf(r.depart),tst=dOf(r.tests),fin=dOf(r.finProd),dp=dOf(r.debutProd);
              const prevision=r.etat==="NOT ORDERED";
              const p0=dp&&dp>arr?dp:arr; // v312 : début de production (planificateur)
              // v389 : plus de barre de réception (losange d'arrivée) ; Tests = jusqu'à la fin des tests (testsFin), puis packaging jusqu'au départ
              const tE=dOf(r.testsFin)||fin,end=dOf(wEnd),early=!!(dep&&end&&dep<end);
              const packEnd=fin&&tE&&fin>tE?fin:end,waitCol="repeating-linear-gradient(135deg,"+T.ink300+" 0 2px,transparent 2px 6px)";
              // v647 : avec les tâches publiées du planificateur, la barre suit le plan tâche par tâche (trous = rien de prévu)
              const stp=Array.isArray(r.steps)?r.steps.filter(x=>!x.ms&&x.from&&x.to).sort((x,y)=>x.from.localeCompare(y.from)):[];
              const dayAfter=v=>{const d=dOf(v);d.setDate(d.getDate()+1);return d;},phCol=ph=>ph==="tests"?S.tests.solid:ph==="finProd"?S.finProd.solid:S.production.solid;
              const cuts=stp.length?(()=>{const C=[];let cur=dOf(stp[0].from);stp.forEach(x=>{const a=dOf(x.from),b=dayAfter(x.to);if(a>cur)C.push([cur,a,waitCol,"Rien de prévu"]);if(b>cur){C.push([a>cur?a:cur,b,phCol(x.ph),x.l]);cur=b;}});if(dep&&dep>cur)C.push([cur,dep,waitCol,"Attente du départ"]);return C;})()
                :[[p0,tst||tE||dep,S.production.solid,"Production"],[tst,tE||dep,S.tests.solid,"Tests"],[tE||tst,packEnd,S.finProd.solid,"Packaging"],[packEnd,end,waitCol,"Attente du départ"]].filter(([x,y])=>x&&y&&y>x);
              const total=stp.length?Math.max(1,cuts[cuts.length-1][1]-cuts[0][0]):Math.max(1,end-p0);
              const dg=(d,col,lab,warn)=>{if(!d)return null;const x=xOf(d);return <div key={lab} title={lab} style={{position:"absolute",left:x-6,top:"50%",marginTop:-4,width:12,height:12,background:col,transform:"rotate(45deg)",zIndex:4,boxShadow:"0 0 0 1.5px "+(warn?T.red600:T.card)}}/>;};
              const lvl=r.drift==null?null:r.drift>10?"late":r.drift>3?"warn":"ok";
              const pill=lvl==="late"?{bg:T.red100,fg:T.red600}:lvl==="warn"?{bg:T.amber100,fg:T.amber600}:lvl==="ok"?{bg:T.emerald100,fg:T.emerald600}:null;
              const txt=r.drift==null?null:r.drift===0?"à l'heure":(r.drift>0?"+":"−")+Math.abs(r.drift)+" j";
              return <>
                <div className="enogia-bar-fill" role="img" aria-label={r.pj+" : "+(prevision?"dates prévisionnelles":cuts.map(c=>c[3]).join(", "))+(txt?" ; écart "+txt:"")}
                  style={{position:"absolute",left:mb.left,width:mb.width,top:"50%",transform:"translateY(-50%)",marginTop:2,height:18,display:"flex",borderRadius:4,overflow:"hidden",zIndex:1,animationDelay:Math.min(ri,14)*30+"ms",
                    border:prevision?"1.5px dashed "+T.ink300:"none",background:prevision?"transparent":T.ink100,boxSizing:"border-box"}}>
                  {!prevision&&cuts.map(([x,y,col,lab],k)=>{const wpx=(y-x)/total*mb.width,lbl=/^montage/i.test(lab)?"Production":lab; // v738 (point 5) : l'étape (celle de la légende), plus l'état ni « montage méca / élec » (V661)
                    return <div key={k} title={lab} style={{flex:"0 0 "+((y-x)/total*100)+"%",background:col,display:"flex",alignItems:"center",overflow:"hidden"}}>{wpx>=74&&!/^repeating/.test(col)&&<span style={{position:"relative",zIndex:2,padding:"0 7px",fontSize: 12,fontWeight:600,color:inkOn(col),whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{lbl}</span>}</div>;})}
                  {/* v213 : jours non travaillés (fermeture de l'atelier, ou pas de production pour ce PJ) : la barre est coupée.
                      v545 (« c'est buggé sur les temps de non production ») : dessinés dans la barre, à sa hauteur, sous le texte, et
                      seulement entre le début de la production et la fin du packaging */}
                  {!prevision&&p0&&gapRanges(r.arrivee,r.depart,closurePeriods,(productionExclusions||{})[r.pj]).filter(g=>new Date(g.to+"T12:00:00")>=p0&&new Date(g.from+"T00:00:00")<=(packEnd||end)).map(g=>{
                    const a=Math.max(xOf(new Date(g.from+"T00:00:00")),xOf(p0)),b=Math.min(xOf(new Date(g.to+"T00:00:00"))+dayW,xOf(packEnd||end));if(b<=a)return null;
                    return <div key={g.from} title={(g.kind==="closed"?"Atelier fermé":"Pas de production")+" : "+g.from.split("-").reverse().join("/")+(g.to!==g.from?" → "+g.to.split("-").reverse().join("/"):"")}
                      style={{position:"absolute",left:a-mb.left,width:Math.max(2,b-a),top:0,bottom:0,zIndex:1,background:T.surface,backgroundImage:"repeating-linear-gradient(135deg,"+T.ink300+" 0 1.5px,transparent 1.5px 5px)",opacity:.85}}/>;})}
                </div>
                {/* v537 : le planning initial en pointillé fin au-dessus de la barre (arrivée → départ initial) */}
                {r.drift!=null&&dep&&arr&&(()=>{const iD=new Date(dep.getTime()-r.drift*864e5),x0=xOf(arr),x1=xOf(iD);return x1>x0?<div aria-hidden="true" title={"Départ initial le "+fmt(iD)} style={{position:"absolute",left:x0,width:x1-x0,top:9,height:0,borderTop:"3px dotted "+T.ink300}}/>:null;})()}
                {dg(dep,S.depart?S.depart.solid:S.finProd.solid,"Départ le "+fmt(dep)+(early?" : avant la fin des tests / du packaging ("+fmt(end)+")":""),early)}
                {(()=>{if(!dep||!vw.w)return null;const xd=xOf(dep),xa=mb.left,R=vw.l+vw.w-colW,mo=d=>d.toLocaleDateString("fr-FR",{month:"short"}).replace(".","");
                  const go=e=>{e.stopPropagation();scrollToDay(dayOf(dep));};
                  const st={position:"absolute",top:"50%",transform:"translateY(-50%)",zIndex:6,border:"none",background:T.surface,boxShadow:"0 0 0 1px "+T.line,borderRadius:6,padding:"2px 6px",minHeight:24,fontFamily:T.font,fontSize:12,fontWeight:500,color:T.ink700,cursor:"pointer",whiteSpace:"nowrap"};
                  if(xd>R-12)return <button type="button" onClick={go} aria-label={r.pj+" : départ le "+fmt(dep)+", aller à la barre"} style={{...st,left:R-74}}>{mo(dep)} →</button>; // v738 (point 6)
                  if(xd+40<vw.l&&xa<vw.l)return <button type="button" onClick={go} aria-label={r.pj+" : départ le "+fmt(dep)+", aller à la barre"} style={{...st,left:vw.l+6}}>← {mo(dep)}</button>;
                  return null;})()}
                {dep&&<span style={{position:"absolute",left:xOf(dep)+10,top:"50%",marginTop:-3,fontSize: 12,fontWeight:600,color:r.drift>3?T.red600:T.ink700,whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums"}}>{fmt(dep).slice(0,5)}</span>}
                {prevision&&<span style={{position:"absolute",left:mb.left+mb.width+8,top:"50%",transform:"translateY(-50%)",marginTop:-4,zIndex:4,whiteSpace:"nowrap",fontSize:FZF.xs,fontWeight:500,padding:"1px 8px",borderRadius:999,fontVariantNumeric:"tabular-nums",
                  background:prevision?"transparent":pill?pill.bg:"transparent",color:prevision?T.ink500:pill?pill.fg:T.ink500}}>{prevision?"dates prévisionnelles":txt}</span>} {/* v527 (« enlever les jours vs l'initial dans le Gantt ») : plus d'écart ni de losange de l'initial au bout des barres */}
              </>;})()}
          </div>);
        })}

        {/* ligne "aujourd'hui" — hauteur explicite (ganttH-HEADER_H) plutôt que bottom:0, pour être
            sûr qu'elle descend exactement jusqu'à la dernière ligne quel que soit le nombre de PJ. */}
        <div style={{position:"absolute",left:xOf(today)-1,top:HEADER_H,height:ganttH-HEADER_H,width:1.5,background:T.ink900,opacity:.35,zIndex:3,pointerEvents:"none"}}/>{/* v738 (point 8) : encre, le rouge reste aux retards */}
        {/* v142 : repère « aujourd'hui » net : trait plein + pastille datée. v721 (maquette validée) : la pastille passe au pied du trait
            (bas de la partie visible), elle ne cache plus le nom du mois ; plus de fond sur le mois en cours ; le nom du premier mois
            visible reste collé au bord gauche (sticky, overflow « clip » qui ne casse pas le sticky). */}
        <div ref={todayMarkRef} style={{position:"absolute",left:xOf(today),top:Math.max(HEADER_H+4,Math.min(ganttH,fitH||ganttH)-24),transform:"translateX(-50%)",zIndex:9,pointerEvents:"none",background:T.card,color:T.ink900,fontSize:FZF.xs,fontWeight:600,padding:"1px 7px",borderRadius:6,whiteSpace:"nowrap",boxShadow:"0 0 0 1px "+T.line}}>Aujourd’hui {today.getDate()} {today.toLocaleDateString("fr-FR",{month:"short"}).replace(".","")}</div>
      </div>
      {/* Marge de fin : sans elle, « aujourd'hui » ne peut pas être centré quand il est proche de la fin de la plage. */}
      <div style={{width:endPad,height:1,flexShrink:0}}/>
    </div>



    {tip&&(()=>{
      const r=tip.r,meta=getPjMeta(r.pj,r),W=270,left=Math.min(tip.x+16,(typeof window!=="undefined"?window.innerWidth:1400)-W-12),top=Math.max(8,Math.min(tip.y+16,(typeof window!=="undefined"?window.innerHeight:800)-270));
      const dc=driftColor(r.drift),iniDep=r.drift!=null&&r.depart?new Date(new Date(r.depart).getTime()-r.drift*86400000):null;
      return(<div role="tooltip" style={{position:"fixed",left,top,width:W,zIndex:10030,pointerEvents:"none",background:T.card,color:T.ink900,borderRadius:12,boxShadow:T.shadowFloat,padding:"10px 12px",fontFamily:T.font}}>
        <div style={{fontSize:FZF.md,fontWeight:600,lineHeight:1.2}}>{r.pj}<span style={{fontWeight:500,color:T.ink500,fontSize:FZF.sm}}>{meta&&meta.nomProjet?"  "+meta.nomProjet:""}</span></div>
        <div style={{display:"flex",alignItems:"center",gap:6,marginTop:6,flexWrap:"wrap",fontSize:FZF.xs,color:T.ink500}}>
          {ETAT_META[r.etat]&&<span style={{display:"inline-flex",alignItems:"center",gap:5,fontWeight:600,color:T.ink700}}><span aria-hidden="true" style={{width:8,height:8,borderRadius:"50%",background:ETAT_META[r.etat].bar}}/>{ETAT_META[r.etat].label}</span>}
          {meta&&meta.chefProjet&&meta.chefProjet!=="—"&&<span>· {meta.chefProjet}</span>}
          {r.gamme&&<span>· {r.gamme}</span>}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"auto 1fr",columnGap:10,rowGap:4,marginTop:8,fontSize:FZF.sm,alignItems:"center"}}>
          {PHASES.map(ph=>{const dt=r[ph.k];return(<React.Fragment key={ph.k}>
            <span style={{display:"flex",alignItems:"center",gap:6,color:T.ink700}}><span style={{width:10,height:10,borderRadius:"50%",border:"2px solid "+ph.c,background:ph.bg}}/>{ph.t}</span>
            <span style={{textAlign:"right",fontVariantNumeric:"tabular-nums",fontWeight:600}}>{dt?fmt(new Date(dt))+(ph.k==="tests"&&r.testsFin?" → "+fmt(new Date(r.testsFin)):""):"—"}</span>
          </React.Fragment>);})}
        </div>
        <div style={{marginTop:8,paddingTop:8,borderTop:"1px solid "+T.line,display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:FZF.sm}}>
          <span style={{color:T.ink500}}>vs planning initial</span>
          <span style={{fontWeight:600,color:r.drift==null?T.ink500:r.drift>0?T.red600:r.drift<0?T.emerald600:T.info600}}>
            {r.drift==null?"pas d'initial":r.drift===0?"dans les temps":(r.drift>0?"+":"−")+Math.abs(r.drift)+" j"+(iniDep?" (départ initial "+fmt(iniDep)+")":"")}
          </span>
        </div>
        <div aria-hidden="true" style={{marginTop:8,height:4,borderRadius:4,background:dc}}/>
      </div>);
    })()}

    {sel&&<PjDialog pj={sel} data={data} df={df} onClose={()=>setSel(null)} comments={comments} addComment={addComment} deleteComment={deleteComment}
      pinOk={pinOk} delays={delays} delayTypes={delayTypes} setDelayTypes={setDelayTypes} addDelayAllocation={addDelayAllocation} deleteDelayAllocation={deleteDelayAllocation}
      addDelayComment={addDelayComment} deleteDelayComment={deleteDelayComment} authorName={authorName} savePjMetaOverride={savePjMetaOverride} canEditMeta={canEditMeta}/>}
  </div>);
}

