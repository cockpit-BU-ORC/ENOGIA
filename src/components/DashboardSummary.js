import React, { useState, useMemo, useEffect } from "react";
import { T, FZ, btn } from "../theme";
import { getPjMeta, ETAT_META, GAMME_COLORS, countShippedYTD } from "../pjMeta";
import { AnimatedNumber } from "./SharedUI";
import { lazyPage } from "../chunkReload";
// v289 : camembert chargé à l'ouverture de « Répartitions »
const MiniPie = lazyPage(() => import("./MiniPie"));

// v176 : retour aux camemberts colorés (demandé), en version basse : anneau de 76 px + légende à côté, 4 valeurs + « Autres ».
// Bandeau de synthèse en haut de la page : nombre de machines expédiées depuis le 1er janvier +
// répartition de l'ensemble du portefeuille par gamme / pays / chef de projet / état. Les 4
// répartitions sont affichées en petits camemberts côte à côte (plutôt qu'un seul gros camembert
// avec des onglets pour changer de dimension) pour occuper l'espace horizontal disponible au lieu
// de laisser un grand vide à droite — demandé explicitement.
const SHIPPED_SINCE_LABEL="1er mai 2026"; // v259 : compté depuis le 1er mai (SHIPPED_SINCE, pjMeta.js)
const DIMENSIONS=[
  {key:"gamme",label:"Gamme"},
  {key:"pays",label:"Pays"},
  {key:"chef",label:"Chef de projet"},
  {key:"etat",label:"État"},
];
// Palette douce des camemberts (demandée explicitement : « couleurs plus douces et légères ») — gammes et états gardent leurs couleurs propres.
const PALETTE=["#4E79A7","#F28E2B","#E15759","#76B7B2","#59A14F","#B07AA1","#EDC948","#FF9DA7","#9C755F"]; // v192 : palette catégorielle bien distincte (pays, chefs) — validée

export function DashboardSummary({data,allData,progress,changeLog,onOpenChanges}){
  // Le compteur "expédiées depuis le 1er janvier" doit rester lié au nombre réel d'unités
  // expédiées, jamais aux filtres actifs sur la liste (demandé explicitement) — il se calcule donc
  // sur allData (le jeu de données complet) plutôt que sur data (qui suit les filtres et sert aux
  // 4 camemberts de répartition ci-dessous).
  const fullData=allData||data;
  const [collapsed,setCollapsed]=useState(()=>{
    try{const v=localStorage.getItem("enogia-dashboard-collapsed2");if(v==null)return true;return v==="1";}catch(e){return true;}
  });
  // v178 : repli automatique au défilement (demandé) — se replie quand on descend, se rouvre en haut de page ; le choix manuel reste enregistré à part.
  const [autoHid,setAutoHid]=useState(false);
  useEffect(()=>{
    let raf=0;const on=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const y=window.scrollY||0;if(y>180)setAutoHid(true);else if(y<8)setAutoHid(false);});};
    window.addEventListener("scroll",on,{passive:true});return()=>{window.removeEventListener("scroll",on);cancelAnimationFrame(raf);};
  },[]);
  const folded=collapsed||autoHid;
  const toggleCollapsed=()=>{
    setCollapsed(c=>{
      const next=!c;
      try{localStorage.setItem("enogia-dashboard-collapsed2",next?"1":"0");}catch(e){}
      return next;
    });
  };

  // Compteur 100 % automatique (départs passés), compté depuis la première machine présente sur le
  // site : le 19/05/2026 (demandé : « garder la base auto … dire que c'est depuis le 19/05 »).
  const shippedYTD=useMemo(()=>countShippedYTD(fullData),[fullData]);


  // Une répartition (breakdown) par dimension, calculées ensemble pour les 4 petits camemberts.
  const breakdownsByDim=useMemo(()=>{
    const out={};
    DIMENSIONS.forEach(d=>{
      const counts={};
      data.forEach(r=>{
        if(r.etat==="SLOT_LIBRE")return; // un slot libre n'est pas une machine : il ne compte dans aucun KPI
        const meta=getPjMeta(r.pj,r);
        let key;
        if(d.key==="gamme")key=r.gamme||"Non renseigné";
        else if(d.key==="pays")key=meta.pays||"Non renseigné";
        else if(d.key==="chef")key=meta.chefProjet||"Non renseigné";
        else key=(ETAT_META[r.etat]&&ETAT_META[r.etat].label)||r.etat||"Non renseigné";
        counts[key]=(counts[key]||0)+1;
      });
      out[d.key]=Object.entries(counts).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);
    });
    return out;
  },[data]);

  // v283 : ligne de chiffres — total et les 3 états les plus nombreux (machines de la liste filtrée)
  const total=breakdownsByDim.etat.reduce((a,x)=>a+x.value,0);
  const topEtats=breakdownsByDim.etat.slice(0,3);
  const etatColor=name=>{const e=Object.entries(ETAT_META).find(([,v])=>v.label===name);return e?e[1].bar:T.ink300;};
  const colorFor=(dimKey,name,i)=>dimKey==="gamme"&&GAMME_COLORS[name]?GAMME_COLORS[name]:dimKey==="etat"?etatColor(name):PALETTE[i%PALETTE.length];
  // v259 (demandé : « ne pas avoir la légende Autres mais bien tout indiquer ») : toutes les valeurs, légende sur 2 colonnes au-delà de 6.
  const topOf=list=>list;
  // v737 (audit Liste, point 3) : « 1 en tests », « 2 en montage méca » — les états d'une étape en cours prennent « en »
  const etatPhrase=name=>{const id=Object.keys(ETAT_META).find(k=>ETAT_META[k].label===name),l=String(name||"").toLowerCase();return ["MONTAGE","ELEC","TESTS","PACKAGING","En fabrication","STOCKAGE_EXT"].includes(id)?"en "+l:l;};

  return(<div style={{paddingBottom:folded?4:12,marginBottom:folded?8:12,fontFamily:T.font}}>
    {/* Pas de carte ici : le bandeau est posé directement sur le fond de page (direction "Piste A"),
        séparé du reste par un simple filet. L'en-tête reste fixe, avec le contrôle d'affichage ancré à droite. */}
    <div className="e-dash-row" style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
      {/* v283 (audit apple-design, lot 2) : une ligne de chiffres, les 4 répartitions repliées par défaut derrière « Répartitions » */}
      <div className="e-dash-nums" style={{display:"flex",alignItems:"center",gap:4,flexWrap:"wrap",minWidth:0}}>
        {[[total,"machine"+(total>1?"s":""),T.ink900],...topEtats.map(x=>[x.value,etatPhrase(x.name),T.ink900]),[shippedYTD,"expédiée"+(shippedYTD>1?"s":"")+" depuis mai",T.emerald600]].map(([n,l,c],i,a)=>
          <React.Fragment key={i}>{(i===1||i===a.length-1)&&<span aria-hidden="true" className="e-dash-sep" style={{width:1,height:18,background:T.line,margin:"0 6px"}}/>}<span style={{display:"inline-flex",alignItems:"baseline",gap:6,minWidth:0,minHeight:34,padding:"4px 8px"}}><b style={{fontFamily:T.fontDisplay,fontSize:20,fontWeight:400,color:c,fontVariantNumeric:"tabular-nums"}}><AnimatedNumber count value={n}/></b><span style={{fontSize:FZ.sm,color:T.ink500}}>{l}</span></span></React.Fragment>)}{/* v725 (Encre, point A) : ligne de chiffres sans pastilles, total | états | expédiées séparés d'un filet */}{/* v499 : chiffres en pastilles, comme l'en-tête de l'accueil */}
        {/* v292 (demandé) : plus de « + N départs passés pas encore Expédiée » sur la Liste */}
      </div>
      <button className="e-btn e-btn-ghost" onClick={toggleCollapsed} aria-expanded={!collapsed} style={{...btn("ghost","md"),marginLeft:"auto",flexShrink:0}}>
        Répartitions
        <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{transform:collapsed?"rotate(180deg)":"rotate(0deg)",transition:"transform var(--e-dur-menu) ease"}}>
          <polyline points="18 15 12 9 6 15"/>
        </svg>
      </button>
    </div>

    <div className="enogia-fold" style={{display:"grid",gridTemplateRows:folded?"0fr":"1fr",opacity:folded?0:1,transform:folded?"translateY(-6px)":"none",transition:"opacity var(--e-dur-in) ease, transform var(--e-dur-in) var(--e-ease)"}} aria-hidden={folded?"true":undefined}><div style={{overflow:"hidden",minHeight:0}}>
    {<div className="enogia-dash" style={{display:"flex",alignItems:"center",gap:24,flexWrap:"wrap",marginTop:12}}>
      <div style={{display:"flex",flexDirection:"column",gap:2,minWidth:120,flexShrink:0}}>
        <div style={{fontSize:"clamp(28px,2.8vw,36px)" /* v343 (audit taste) : 46 → 36 px */,fontWeight:300,letterSpacing:"-.03em",color:T.ink900,fontFamily:T.fontDisplay,lineHeight:.95,fontVariantNumeric:"tabular-nums"}}><AnimatedNumber count value={shippedYTD}/></div>
        <div style={{fontSize:FZ.xs,color:T.ink500}}>machine{shippedYTD>1?"s":""} expédiée{shippedYTD>1?"s":""}<br/>depuis le {SHIPPED_SINCE_LABEL}</div>
        
      </div>

      <div className="enogia-dash-sep" style={{width:3,alignSelf:"stretch",background:T.teal500,flexShrink:0,borderRadius:4}}/>

      {/* v176 (demandé : « la hauteur est trop importante, je préfère les camemberts avec les couleurs ») :
          un petit anneau coloré par répartition, légende à côté (et non dessous) pour limiter la hauteur. */}
      <div className="enogia-stagger" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:"12px 24px",flex:1,minWidth:0}}>
        {DIMENSIONS.map((d,di)=>{
          const all=breakdownsByDim[d.key],list=topOf(all),total=all.reduce((a,x)=>a+x.value,0);
          const pie=list.map((x,i)=>({...x,color:x.other?T.ink300:colorFor(d.key,x.name,i)}));
          return(<section key={d.key} className="enogia-pie-card" aria-label={"Répartition par "+d.label.toLowerCase()} style={{minWidth:0,display:"flex",alignItems:"center",gap:12,animationDelay:(di*90)+"ms"}}>
            <div role="img" aria-label={"Par "+d.label.toLowerCase()+" : "+all.map(x=>x.name+" "+x.value).join(", ")} style={{width:76,height:76,flexShrink:0,position:"relative"}}>
              {total>0&&!folded&&<React.Suspense fallback={null}><MiniPie pie={pie} di={di}/></React.Suspense>}
              {/* v191 : total au centre retiré (demandé) */}
            </div>
            <div style={{minWidth:0,flex:1}}>
              <div style={{display:"flex",alignItems:"baseline",marginBottom:4}}>
                <h2 style={{margin:0,fontSize:FZ.xs,fontWeight:500,color:T.ink900}}>Par {d.label.toLowerCase()}</h2>
                <span style={{marginLeft:8,fontSize:FZ.xs,fontWeight:500,color:T.ink900,fontVariantNumeric:"tabular-nums"}}>{total}</span>
              </div>
              {total===0?<div style={{fontSize:FZ.xs,color:T.ink500}}>Aucune machine avec ces filtres</div>:
                <div style={{display:"grid",gridTemplateColumns:pie.length>6?"repeat(2,minmax(0,max-content))":"minmax(0,max-content)",columnGap:12,rowGap:1,overflow:"hidden","--lw":/* v195 : noms à la largeur du plus long (max 18 car.), chiffre juste après */Math.min(18,Math.max(...pie.map(x=>String(x.name).length)))+1+"ch"}}>
                  {pie.map((x,xi)=><div key={x.name} className="enogia-pie-leg" style={{display:"grid",gridTemplateColumns:"8px minmax(0,var(--lw)) auto",justifyContent:"start",alignItems:"center",columnGap:6,fontSize:FZ.xs,color:T.ink700,lineHeight:1.35,animationDelay:Math.min(200,di*40+xi*20)+"ms"}}>
                    <span aria-hidden="true" style={{width:8,height:8,borderRadius:4,flexShrink:0,background:x.color}}/>
                    <span title={x.name} style={{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",minWidth:0,fontWeight:500}}>{x.name}</span>
                    <span style={{fontWeight:600,color:T.ink900,fontVariantNumeric:"tabular-nums",textAlign:"right",minWidth:"2ch"}}>{x.value}</span>
                  </div>)}
                </div>}
            </div>
          </section>);
        })}
      </div>
    </div>}
    </div></div>
  </div>);
}
