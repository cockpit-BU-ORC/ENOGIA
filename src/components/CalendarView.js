import React, { useState, useEffect } from "react";
import { EtatInfoButton } from "./ProdStagesUI";
import { glassPanel, T, FZF, stagePalette } from "../theme";
import { getPjMeta, ETAT_META, ALL_ETATS } from "../pjMeta";
import { DropFilter } from "./SharedUI";
import { toLocalISO } from "../parsers";
import { toggleClosedDay, isClosedDay } from "../workDays";
import { CalendarMachines } from "./CalendarMachines";

export function getWeekStatus(r,weekStart,weekEnd){
  const a=r.arrivee?new Date(r.arrivee):null;
  const t1=r.tests?new Date(r.tests):null;
  const t2=r.testsFin?new Date(r.testsFin):t1;
  const fp=r.finProd?new Date(r.finProd):null;
  const dp=r.depart?new Date(r.depart):null;
  if(!a&&!dp)return null;
  if(dp&&dp<weekStart)return null; // déjà parti, rien à afficher

  const within=d=>d&&d>=weekStart&&d<weekEnd;
  const overlaps=(s,e)=>s&&e&&s<weekEnd&&e>=weekStart;
  const milestones=[];
  if(within(a))milestones.push("Arrivée");
  // v647 : tâches publiées par le planificateur — tests et production suivent les tâches (pas de production entre deux tâches)
  const stp=Array.isArray(r.steps)&&r.steps.length?r.steps.filter(x=>!x.ms&&x.from&&x.to&&new Date(x.from)<weekEnd&&new Date(x.to)>=weekStart):null;
  if(stp){if(stp.some(x=>x.ph==="tests"))milestones.push("Tests");}
  else if(within(t1)||within(t2)||overlaps(t1,t2))milestones.push("Tests");
  if(within(fp))milestones.push("Fin prod");
  if(within(dp))milestones.push("Départ");

  if(milestones.length>1)return milestones.join(" + ");
  if(milestones.length===1)return milestones[0];
  // "Production" uniquement entre l'arrivée et la fin de production (pas après)
  if(stp)return stp.some(x=>x.ph!=="tests")?"Production":null;
  const p0=r.debutProd?new Date(r.debutProd):a; // v312 : avant le début de production, pas de « Production »
  if(p0&&p0<weekEnd&&(fp?fp>=weekStart:true)&&(dp?dp>=weekStart:true))return"Production";
  return null;
}
// v143 : couleurs d'étape dérivées du thème actif (theme.js › stagePalette) — mêmes teintes que le reste de la charte.
// Objet à accesseurs : relu à chaque rendu, donc suit le thème, le mode sombre et le mode présentation.
export const SEGMENT_STYLE=["Arrivée","Production","Tests","Fin prod","Départ"].reduce((o,k)=>{
  Object.defineProperty(o,k,{enumerable:true,get(){return stagePalette()[k];}});return o;
},{});

// v146.13 : plusieurs étapes dans la même case (ex. « Tests + Fin prod ») → la case est coupée en diagonale, une bande par étape (dans l'ordre),
// avec le texte en encre du thème (lisible sur toutes les teintes d'étape, vérifié par check:contrast).
export function stageFill(status){
  const P=stagePalette(),parts=String(status||"").split(" + ").filter(Boolean);
  const cols=parts.map(k=>(P[k]||P["Production"]).c);
  const st=P[parts[parts.length-1]]||P["Production"];
  if(cols.length<2)return{background:cols[0]||st.c,color:st.t,bold:st.bold};
  const n=cols.length;
  return{background:"linear-gradient(135deg,"+cols.map((c,i)=>c+" "+(i*100/n).toFixed(2)+"% "+((i+1)*100/n).toFixed(2)+"%").join(",")+")",color:T.ink900,bold:true};
}

// v172 : abréviations des étapes, pour les colonnes jour étroites (le mot entier reste affiché quand il tient).
export const STAGE_SHORT={"Arrivée":"Arr.","Production":"Prod","Tests":"Tests","Fin prod":"Fin","Départ":"Dép."};

export function getDayStatus(r,day,excludedDates){
  const dayEnd=new Date(day);dayEnd.setDate(dayEnd.getDate()+1);
  const status=getWeekStatus(r,day,dayEnd);
  if(!status)return null;
  const isWeekend=day.getDay()===0||day.getDay()===6;
  const isExcluded=excludedDates&&excludedDates.includes(toLocalISO(day));
  if(!isWeekend&&!isExcluded)return status;
  // Le week-end ou un jour exclu manuellement : pas de Production ni de Tests (le week-end seulement pour Tests), mais les jalons ponctuels restent affichés
  const milestones=status.split(" + ").filter(m=>{
    if(m==="Production")return false; // toujours exclu si week-end OU exclusion manuelle
    if(m==="Tests"&&isWeekend)return false;
    return true;
  });
  return milestones.length?milestones.join(" + "):null;
}
// v660 (maquette v662 validée) : la page Calendrier = le calendrier par PJ (CalendarMachines : Jours, Semaines, Mois), les filtres État et PJ
// communs à la Liste et au Gantt, et le menu d’un jour (V213 : jour non travaillé, pas de production pour des PJ). Les vues Jour et Semaine
// (barre par étape, planning initial) sont retirées.
export function CalendarView({canEditDays,setClosurePeriods,setProductionExclusionDays,data,onSelectPj,closurePeriods,productionExclusions,selEtats,setSelEtats,allPJs,selPJs,setSelPJs}){
  const [dayMenu,setDayMenu]=useState(null);
  useEffect(()=>{if(!dayMenu)return undefined;const k=e=>{if(e.key==="Escape")setDayMenu(null);};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k);},[dayMenu]);
  const filters=<div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
    {setSelEtats&&<DropFilter label="État" options={ALL_ETATS} selected={selEtats} onChange={setSelEtats} getLabel={o=>ETAT_META[o]?.label||o}/>}
    {setSelEtats&&<EtatInfoButton/>}
    {allPJs&&<DropFilter label="PJ" options={allPJs} selected={selPJs||new Set(allPJs)} onChange={setSelPJs}/>}
  </div>;
  return(<div className="enogia-view-in" style={{background:T.surface,borderRadius:20,overflow:"hidden",boxShadow:T.shadowCard,fontFamily:T.font}}>
    <CalendarMachines data={data} onSelectPj={onSelectPj} closurePeriods={closurePeriods} productionExclusions={productionExclusions} canEditDays={canEditDays} onDay={setDayMenu} filters={filters}/>
    {dayMenu&&<DayProdMenu onOpenPj={onSelectPj} menu={dayMenu} data={data} closurePeriods={closurePeriods} productionExclusions={productionExclusions} setClosurePeriods={setClosurePeriods} setProductionExclusionDays={setProductionExclusionDays} onClose={()=>setDayMenu(null)}/>}
  </div>);
}

// v213 : options d'un jour — fermer / rouvrir l'atelier, ou retirer la production de certains PJ ce jour-là. Le Gantt et la charge en tiennent compte.
function DayProdMenu({menu,data,closurePeriods,productionExclusions,setClosurePeriods,setProductionExclusionDays,onClose,onOpenPj}){
  const k=menu.iso,d=new Date(k+"T12:00:00"),closed=isClosedDay(closurePeriods,k);
  const inProd=(data||[]).filter(r=>r&&r.pj&&r.arrivee&&r.finProd&&toLocalISO(new Date(r.arrivee))<=k&&k<=toLocalISO(new Date(r.finProd)));
  const ex=pj=>((productionExclusions||{})[pj]||[]).includes(k);
  const nEx=inProd.filter(r=>ex(r.pj)).length;
  const setAll=on=>{const m={};inProd.forEach(r=>{m[r.pj]=[k];});setProductionExclusionDays&&setProductionExclusionDays(m,on);};
  const W=320,left=Math.max(8,Math.min(menu.x,window.innerWidth-W-8)),top=Math.min(menu.y+4,window.innerHeight-120);
  const btn={border:"1px solid "+T.line,background:T.card,color:T.ink900,borderRadius:8,padding:"7px 10px",fontSize:FZF.sm,fontWeight:500,cursor:"pointer",fontFamily:T.font,minHeight:34,textAlign:"left"};
  return(<><div onClick={onClose} style={{position:"fixed",inset:0,zIndex:1300}}/>
    <div role="dialog" aria-label={"Production du "+d.toLocaleDateString("fr-FR")} style={{position:"fixed",left,top,width:W,maxHeight:"min(70vh,520px)",overflow:"auto",zIndex:1301,...glassPanel(), border: "none",color:T.ink900,borderRadius: 16,boxShadow:T.shadowFloat||T.shadowLg,padding:12,fontFamily:T.font}}>
      <div style={{fontWeight:600,fontSize:FZF.md,marginBottom:2}}>{d.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})}</div>
      <div style={{fontSize:FZF.xs,color:T.ink500,marginBottom:10}}>{closed?"Atelier fermé ce jour.":"Jour travaillé."} Le Gantt et la charge en tiennent compte.</div>
      {menu.pj&&!closed&&<div style={{border:"1px solid "+T.line,borderRadius:8,padding:10,marginBottom:10}}>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}><b style={{fontFamily:T.fontMono||"monospace",fontSize:13}}>{menu.pj}</b><span style={{fontSize:12,color:ex(menu.pj)?T.red600:T.emerald600,fontWeight:500}}>{ex(menu.pj)?"pas de production ce jour":"en production ce jour"}</span></div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          <button type="button" style={{...btn,color:ex(menu.pj)?T.emerald600:T.red600}} onClick={()=>{setProductionExclusionDays&&setProductionExclusionDays({[menu.pj]:[k]},!ex(menu.pj));onClose();}}>{ex(menu.pj)?"Rétablir la production ce jour":"Pas de production ce jour"}</button>
          {onOpenPj&&<button type="button" style={btn} onClick={()=>{onClose();onOpenPj(menu.pj);}}>Ouvrir la fiche</button>}
        </div>
      </div>}
      <button type="button" style={{...btn,width:"100%",color:closed?T.emerald600:T.red600}} onClick={()=>{setClosurePeriods&&setClosurePeriods(toggleClosedDay(closurePeriods,k));onClose();}}>{closed?"Rouvrir ce jour pour tout l'atelier":"Jour non travaillé pour tout l'atelier"}</button>
      {!closed&&inProd.length>0&&<div style={{marginTop:12}}>
        <div style={{display:"flex",alignItems:"baseline",gap:8,marginBottom:4}}><b style={{fontSize:FZF.sm}}>Production ce jour</b><span style={{fontSize:FZF.xs,color:T.ink500}}>{inProd.length} PJ · {nEx} sans production</span></div>
        <div style={{display:"flex",gap:6,marginBottom:6}}><button type="button" style={btn} onClick={()=>setAll(true)}>Aucune production</button><button type="button" style={btn} onClick={()=>setAll(false)}>Tout rétablir</button></div>
        {inProd.map(r=><label key={r.pj} style={{display:"flex",alignItems:"center",gap:8,padding:"5px 2px",fontSize:FZF.sm,cursor:"pointer",minHeight:30}}>
          <input type="checkbox" checked={!ex(r.pj)} onChange={e=>setProductionExclusionDays&&setProductionExclusionDays({[r.pj]:[k]},!e.target.checked)}/>
          <b style={{fontFamily:T.fontMono||"monospace",fontSize:12}}>{r.pj}</b><span style={{color:T.ink500,fontSize:12,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{getPjMeta(r.pj,r).nomProjet||""}</span>
          <span style={{marginLeft:"auto",fontSize:12,color:ex(r.pj)?T.red600:T.emerald600,fontWeight:500}}>{ex(r.pj)?"pas de prod.":"en prod."}</span></label>)}
      </div>}
      {!closed&&inProd.length===0&&<div style={{marginTop:10,fontSize:FZF.xs,color:T.ink500}}>Aucun PJ en production ce jour</div>}
      {/* v292 (demandé : « warning sur le lien planificateur / calendrier / Gantt ») : ce qui change, et quand */}
      <div role="note" style={{marginTop:12,padding:"8px 10px",borderRadius:8,background:T.surfaceAlt,fontSize:FZF.xs,color:T.ink700,lineHeight:1.45}}>
        <b>Effet sur le planning.</b> Jour sans production : la date de fin ne bouge pas (le début peut reculer si c'est un premier jour de production), les heures se répartissent sur les autres jours de production (charge du Planificateur). Jour fermé pour l'atelier : le Planificateur décale les dates de son brouillon. Le Gantt, le Calendrier et la Liste ne changent qu'après « Publier » dans le Planificateur.
      </div>
    </div></>);
}
