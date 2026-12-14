import React, { useState, useEffect } from "react";
import { T, FZ, btn } from "../theme";
import { useColFilters, FilterTh, FilterChips } from "./ColFilter";
import { getPjMeta, CountryFlag, ETAT_META, orcChefsOf, PresenceChip, presenceKind } from "../pjMeta";
import { CARD, EtatSelect, PresenceEditor } from "./ManagerParts";
import { EtatsDialog } from "./EtatsDialog";
import { EmptyState, Pill, Chip, linkBtn, pressable } from "./SharedUI";
import { MoreMenu } from "./MoreMenu"; // v772
import { SERIE_SEED_TEXT } from "../serieSeed";
import { planSerials, serialsDue } from "../serialNumbers";
import { assignSerialsFlow } from "../assignSerials";
import { parseSerieList } from "../serieList";
import { useFitHeight } from "../fitHeight";
import { useIsPhone } from "../useIsPhone";
export { parseSerieList };
export { assignSerialsFlow };

// ── N° de série des machines (Manager › Réglages) ─────────────────────────────────────────────────────
// Un numéro par PJ, saisi ici par les accès Manager, puis repris partout où le PJ apparaît (liste, calendrier,
// Gantt, fiches, commentaires, retards, rapport CODIR…). Stocké dans les corrections de fiche projet
// (planning/pjMetaOverrides, champ numSerie) : un import MS Project ne l'écrase jamais.
// Astuce : coller une colonne copiée depuis Excel dans une cellule remplit les lignes suivantes (une valeur par ligne).
// v212 (demandé : « regrouper l'écriture du S/N avec les statuts et état, les chefs de projet, le pays ») : champs texte enregistrés en sortie de champ
function MetaCell({pj,field,value,onSave,width,placeholder}){
  const [v,setV]=useState(value||"");const [st,setSt]=useState("");
  useEffect(()=>{setV(value||"");},[value]);
  const commit=async()=>{if(v.trim()===(value||"").trim())return;const ok=await onSave(pj,{[field]:v.trim()});setSt(ok===false?"échec":"✓");setTimeout(()=>setSt(""),1400);};
  return(<td style={{padding:"4px 8px",whiteSpace:"nowrap"}}><input type="text" value={v} placeholder={placeholder} aria-label={placeholder+" de "+pj} onChange={e=>setV(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur();else if(e.key==="Escape"){setV(value||"");e.currentTarget.blur();}}}
    style={{width,padding:"4px 8px",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink900,fontSize:FZ.xs,fontFamily:T.font}}/>{st&&<span style={{marginLeft:6,fontSize:FZ.xs,color:st==="échec"?T.red500:T.emerald600,fontWeight:500}}>{st}</span>}</td>);
}
function ReadRow({r,meta,value,etat,presence,setPresence,planned,onOpen,onSave,canEdit}){
  const [st,setSt]=useState("");const em=ETAT_META[etat]||ETAT_META[r.etat]||{},pk=presenceKind(presence);
  const keep=async e=>{e.stopPropagation();setSt("…");const ok=await onSave(r.pj,planned.sn);setSt(ok===false?"échec":"✓");setTimeout(()=>setSt(""),1400);};
  const td={padding:"6px 12px",fontSize:FZ.xs,color:T.ink700,whiteSpace:"nowrap",height:40,boxSizing:"border-box"};
  return(<tr className={canEdit?"e-hov":undefined} {...(canEdit?pressable(onOpen,{"aria-label":"Modifier "+r.pj}):{})} style={{borderBottom:"1px solid "+T.line,cursor:canEdit?"pointer":"default","--e-hov-bg":T.surface}}>
    <td style={{...td,fontWeight:600,color:T.ink900,fontFamily:T.fontMono,fontSize:FZ.sm}}>{r.pj}</td>
    <td style={{...td,fontSize:FZ.sm,color:T.ink900,fontWeight:500,whiteSpace:"normal"}}>{meta.nomProjet}</td>
    <td style={{...td,color:T.ink500}}>{r.gamme}</td>
    <td style={td}>{meta.chefProjet||<span style={{color:T.ink300}}>—</span>}</td>
    <td style={td}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><CountryFlag pays={meta.pays} size={12}/>{meta.pays||<span style={{color:T.ink300}}>—</span>}</span></td>
    <td style={td}>{em.label?<Pill tone="info" ink={em.bar} emo={false}>{em.label}</Pill>:<span style={{color:T.ink300}}>—</span>}</td>
    {setPresence&&<td style={td}>{pk?<PresenceChip kind={pk} compact/>:<span style={{color:T.ink300}}>—</span>}</td>}
    <td style={td}>{value?<b style={{fontFamily:T.fontMono,fontWeight:600,fontSize:FZ.sm,color:T.ink900}}>{value}</b>
      :planned&&!planned.missingCode?<span style={{display:"inline-flex",alignItems:"center",gap:10}}><span style={{fontFamily:T.fontMono,color:T.ink500}}>prévu {planned.sn}</span>
        {canEdit&&<button type="button" onClick={keep} title={"Garder "+planned.sn+" comme S/N de "+r.pj} aria-label={"Garder "+planned.sn+" pour "+r.pj} style={linkBtn()}>Garder</button>}</span>
      :<span style={{color:T.ink500}}>à saisir</span>}
      {st&&<span style={{marginLeft:8,fontSize:FZ.xs,color:st==="échec"?T.red600:T.ink500,fontWeight:500}}>{st}</span>}</td>
  </tr>);
}
function Row({r,meta,value,onSave,onPasteMany,saveMeta,etat,setEtat,presence,setPresence,planned,onClose}){
  const [v,setV]=useState(value||"");const [st,setSt]=useState("");
  useEffect(()=>{setV(value||"");},[value]);
  const dirty=v.trim()!==(value||"").trim();
  const commit=async()=>{if(!dirty)return;setSt("…");const ok=await onSave(r.pj,v.trim());setSt(ok===false?"échec":"✓");setTimeout(()=>setSt(""),1400);};
  return(<tr style={{borderBottom:"1px solid "+T.line,background:T.surface,boxShadow:"inset 3px 0 0 "+T.ink900}}>
    <td style={{padding:"6px 12px",fontWeight:600,color:T.ink900,fontFamily:T.fontMono,fontSize:FZ.sm,whiteSpace:"nowrap"}}>{r.pj}</td>
    <td style={{padding:"6px 12px",fontSize:FZ.sm,color:T.ink900,fontWeight:600}}>{meta.nomProjet}</td>
    <td style={{padding:"6px 12px",fontSize:FZ.xs,color:T.ink500,whiteSpace:"nowrap"}}>{r.gamme}</td>
    {saveMeta?<MetaCell pj={r.pj} field="chefProjet" value={meta.chefProjet} onSave={saveMeta} width={128} placeholder="Chef de projet"/>:<td style={{padding:"6px 12px",fontSize:FZ.xs}}>{meta.chefProjet}</td>}
    {saveMeta?<td style={{padding:"4px 8px",whiteSpace:"nowrap"}}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><CountryFlag pays={meta.pays} size={12}/><MetaInline pj={r.pj} value={meta.pays} onSave={saveMeta}/></span></td>:<td style={{padding:"6px 12px",fontSize:FZ.xs,color:T.ink500,whiteSpace:"nowrap"}}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><CountryFlag pays={meta.pays} size={12}/>{meta.pays}</span></td>}
    <td style={{padding:"4px 8px",whiteSpace:"nowrap"}}>{setEtat?<EtatSelect value={etat||"A_DEFINIR"} onChange={e=>setEtat(r.pj,e.target.value)}/>:null}</td>
    {setPresence&&<td style={{padding:"4px 8px"}}><PresenceEditor r={r} presence={presence||{present:false,date:""}} onChange={v=>setPresence(r.pj,v)}/></td>}
    <td style={{padding:"4px 12px",whiteSpace:"nowrap"}}>
      <input type="text" value={v} placeholder={planned?"prévu "+planned.sn:"N° de série"} title={planned?"S/N prévu d'après l'ordo (arrivée le "+planned.arrivee.split("-").reverse().join("/")+") ; fixé à l'arrivée de la machine":undefined} onChange={e=>setV(e.target.value)} onBlur={commit}
        onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur();else if(e.key==="Escape"){setV(value||"");e.currentTarget.blur();}}}
        onPaste={e=>{const t=e.clipboardData.getData("text");if(/[\r\n]/.test(t.trim())){e.preventDefault();onPasteMany(r.pj,t);}}}
        style={{width:150,padding:"4px 8px",borderRadius:8,border:"1.5px solid "+(dirty?T.teal500:T.line),background:T.card,color:T.ink900,fontSize:FZ.sm,fontFamily:T.fontMono,fontWeight:600}}/>
      {/* v320 (demandé : « pouvoir cliquer sur oui si le S/N proposé me va ») : fixe le S/N prévu de cette machine */}
      {!v.trim()&&planned&&!planned.missingCode&&<button type="button" onClick={async()=>{setSt("…");const ok=await onSave(r.pj,planned.sn);setSt(ok===false?"échec":"✓");setTimeout(()=>setSt(""),1400);}} title={"Garder "+planned.sn+" comme S/N de "+r.pj} aria-label={"Oui, garder "+planned.sn+" pour "+r.pj}
        style={{...linkBtn(),marginLeft:8}}>Garder</button>}
      <span style={{marginLeft:8,fontSize:FZ.xs,color:st==="échec"?T.red600:T.ink500,fontWeight:500}}>{st}</span>
      {onClose&&<button type="button" onClick={onClose} style={{...btn("ghost","sm"),marginLeft:8}}>Fermer</button>}
    </td>
  </tr>);
}


function MetaInline({pj,value,onSave}){
  const [v,setV]=useState(value||"");useEffect(()=>{setV(value||"");},[value]);
  return <input type="text" value={v} placeholder="Pays" aria-label={"Pays de "+pj} onChange={e=>setV(e.target.value)} onBlur={()=>{if(v.trim()!==(value||"").trim())onSave(pj,{pays:v.trim()});}} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur();}} style={{width:84,padding:"4px 8px",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink900,fontSize:FZ.xs,fontFamily:T.font}}/>;
}

// ── Import d'une liste (PJ · client · N° de série) ────────────────────────────────────────────────────
// Colle un tableau Excel (colonnes séparées par des tabulations) ou des lignes « PJ | client | N° de série » :
// le code PJ est lu en début de ligne, le N° de série est le dernier champ qui ressemble à un numéro (chiffres + tirets).
const normPj=s=>String(s||"").trim().toUpperCase().replace(/\s+/g,"");
// v831 : lecture de la liste dans src/serieList.js (testée)
function resolvePj(code,byNorm,all){
  const k=normPj(code);if(byNorm.has(k))return {pj:byNorm.get(k),kind:"exact"};
  const [base,...rest]=k.split("-");const suf=rest.join("-");
  const cands=all.filter(p=>{const [b,...r]=normPj(p).split("-");const sf=r.join("-");
    return b===base&&(suf?(sf!==suf&&sf.endsWith(suf)):(sf!==""));});   // PJ421-LT → PJ421-180LT ; PJ409 → PJ409-1 si unique
  if(cands.length===1)return {pj:cands[0],kind:"approx"};
  return {pj:null,kind:"absent"};
}
export function ImportPanel({rows,save,onClose,onDone}){
  const [text,setText]=useState("");const [sel,setSel]=useState({});const [withAbsent,setWithAbsent]=useState(false);
  const [run,setRun]=useState(null);   // {done,total,fail}
  const byNorm=new Map(rows.map(x=>[normPj(x.r.pj),x.r.pj]));const allPj=rows.map(x=>x.r.pj);
  const cur=new Map(rows.map(x=>[x.r.pj,x.meta.numSerie||""]));
  const items=(()=>{
    const seen=new Set();
    return parseSerieList(text).filter(e=>e.sn).map((e,idx)=>{
      const m=resolvePj(e.code,byNorm,allPj);
      let status="new",note="";const target=m.pj||normPj(e.code);
      if(m.kind==="absent")status="absent";
      else{
        const c=cur.get(m.pj)||"";
        if(seen.has(m.pj)){status="dup";note="Doublon : "+m.pj+" figure déjà plus haut dans la liste.";}
        else if(c===e.sn)status="same";
        else if(c){status="replace";note="Remplace « "+c+" »";}
        seen.add(m.pj);
        if(m.kind==="approx"&&status==="new")status="approx";
        if(m.kind==="approx")note=("Correspond à "+m.pj+(note?" · "+note:""));
      }
      const def=status==="new"||status==="approx";
      return {...e,idx,target,kind:m.kind,status,note,def};
    });
  })();
  const importable=it=>it.status!=="same"&&(it.status!=="absent"||withAbsent);
  const isOn=it=>importable(it)&&((it.idx in sel)?sel[it.idx]:(it.def||it.status==="absent"));
  const chosen=items.filter(isOn);
  const count=k=>items.filter(it=>it.status===k).length;
  const go=async()=>{
    setRun({done:0,total:chosen.length,fail:0});let fail=0;
    for(let k=0;k<chosen.length;k++){const ok=await save(chosen[k].target,chosen[k].sn);if(ok===false)fail++;setRun({done:k+1,total:chosen.length,fail});}
    onDone(chosen.length-fail,fail);
  };
  const chip=(label,n,col,bg)=>n>0&&<Pill ink={col} bg={bg} style={{fontWeight:600}}>{n} {label}</Pill>; // v311 : pastille commune
  const STX={new:["Nouveau",T.emerald600],approx:["Correspondance approchée",T.amber600],replace:["Remplace",T.amber600],same:["Déjà à jour",T.ink300],dup:["Doublon",T.red500],absent:["Absent du planning",T.ink300]};
  return(<div style={{padding:"12px 16px",borderBottom:"1px solid "+T.line,background:T.surface}}>
    <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:8}}>
      <div style={{fontWeight:600,fontSize:FZ.sm,color:T.ink900,flex:"1 1 auto"}}>Coller une liste de N° de série</div>
      <button onClick={()=>{setText(SERIE_SEED_TEXT);setSel({});}} style={{padding:"4px 12px",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink700,fontSize:FZ.xs,fontWeight:500,cursor:"pointer"}}>Charger la liste connue (07/10/2026)</button>
      <button onClick={onClose} style={{padding:"4px 12px",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink500,fontSize:FZ.xs,fontWeight:500,cursor:"pointer"}}>Fermer</button>
    </div>
    <textarea value={text} onChange={e=>{setText(e.target.value);setSel({});}} rows={5} placeholder={"Collez ici les colonnes PJ · Client · N° de série copiées depuis Excel…\nPJ362\tNIMEX\tORC-1233-20-362"}
      style={{width:"100%",boxSizing:"border-box",padding:"8px 8px",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink900,fontSize:FZ.xs,fontFamily:T.fontMono,resize:"vertical"}}/>
    {items.length>0&&<>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center",margin:"10px 0"}}>
        {chip("à enregistrer",chosen.length,T.teal600,T.teal100)}
        {chip("déjà à jour",count("same"),T.ink500,T.card)}
        {chip("approchée"+(count("approx")>1?"s":""),count("approx"),T.amber600,T.card)}
        {chip("à remplacer",count("replace"),T.amber600,T.card)}
        {chip("doublon"+(count("dup")>1?"s":""),count("dup"),T.red500,T.card)}
        {chip("absent"+(count("absent")>1?"s":"")+" du planning",count("absent"),T.ink500,T.card)}
        {count("absent")>0&&<label style={{display:"inline-flex",alignItems:"center",gap:6,fontSize:FZ.xs,color:T.ink500,fontWeight:500,cursor:"pointer"}}><input type="checkbox" checked={withAbsent} onChange={e=>setWithAbsent(e.target.checked)}/>Mémoriser aussi les PJ absents du planning actuel</label>}
      </div>
      <div style={{maxHeight:260,overflow:"auto",border:"1px solid "+T.line,borderRadius:8,background:T.card}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:FZ.xs}}>
          <tbody>{items.map(it=>{const [lab,col]=STX[it.status];const can=importable(it);const on=isOn(it);
            return(<tr key={it.idx} style={{borderBottom:"1px solid "+T.line,opacity:can?1:.55}}>
              <td style={{padding:"4px 8px",width:26}}><input type="checkbox" disabled={!can} checked={!!on} onChange={e=>setSel(s=>({...s,[it.idx]:e.target.checked}))}/></td>
              <td style={{padding:"4px 6px",fontFamily:T.fontMono,fontWeight:600,color:T.teal600,whiteSpace:"nowrap"}}>{it.code}</td>
              <td style={{padding:"4px 6px",color:T.ink500,whiteSpace:"nowrap"}}>{it.client}</td>
              <td style={{padding:"4px 6px",fontFamily:T.fontMono,fontWeight:600,color:T.ink900,whiteSpace:"nowrap"}}>{it.sn}</td>
              <td style={{padding:"4px 8px",color:col,fontWeight:600,whiteSpace:"nowrap"}}>{lab}</td>
              <td style={{padding:"4px 6px",color:T.ink500}}>{it.note}</td>
            </tr>);})}</tbody>
        </table>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:12,marginTop:10}}>
        <button disabled={!chosen.length||(run&&run.done<run.total)} onClick={go} style={{padding:"8px 16px",borderRadius:8,border:"none",background:chosen.length?T.teal500:T.line,color:T.onFill,fontSize:FZ.sm,fontWeight:600,cursor:chosen.length?"pointer":"default"}}>Enregistrer {chosen.length} N° de série</button>
        {run&&<span style={{fontSize:FZ.xs,fontWeight:500,color:run.fail?T.red500:T.teal600}}>{run.done} / {run.total}{run.fail?" · "+run.fail+" échec"+(run.fail>1?"s":""):""}</span>}
      </div>
    </>}
    {text.trim()&&items.length===0&&<div style={{marginTop:8,fontSize:FZ.xs,color:T.red500}}>Aucune ligne reconnue : chaque ligne doit commencer par un code PJ (ex. PJ362) et contenir un N° de série.</div>}
  </div>);
}

const SERIE_FILT={"Gamme":"gamme","Chef de projet":"chef","Pays":"pays","État":"etat","N° de série":"sn"};
// v848 (maquette v848-telephone-lot8) : au téléphone, une carte par PJ ; toucher = la même ligne de modification, posée en colonne (.e-sn-ph)
function PhoneCard({r,meta,value,etat,presence,setPresence,planned,onOpen,canEdit}){
  const em=ETAT_META[etat]||ETAT_META[r.etat]||{},pk=presenceKind(presence),lab={display:"block",fontSize:12,color:T.ink500};
  const Tag=canEdit?"button":"div";
  return(<Tag {...(canEdit?{type:"button",onClick:onOpen,"aria-label":"Modifier "+r.pj}:{})} style={{all:"unset",boxSizing:"border-box",display:"block",width:"100%",cursor:canEdit?"pointer":"default",background:T.surfaceAlt,borderRadius:12,padding:"10px 12px"}}>
    <span style={{display:"flex",alignItems:"center",gap:8}}><b style={{fontFamily:T.fontMono,fontWeight:600,fontSize:FZ.sm,color:T.ink900}}>{r.pj}</b><span style={{flex:1,minWidth:0,fontSize:15,fontWeight:600,color:T.ink900,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{meta.nomProjet}</span><span style={{fontSize:13,color:T.ink700}}>{r.gamme}</span></span>
    <span style={{display:"flex",alignItems:"center",gap:6,fontSize:13,color:T.ink700,marginTop:3}}>{meta.chefProjet||"chef de projet à saisir"} · <CountryFlag pays={meta.pays} size={12}/>{meta.pays||"pays à saisir"}</span>
    <span style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginTop:8,fontSize:13,color:T.ink900}}>
      <span><span style={lab}>État</span>{em.label?<Pill tone="info" ink={em.bar} emo={false}>{em.label}</Pill>:"—"}</span>
      <span><span style={lab}>N° de série</span>{value?<b style={{fontFamily:T.fontMono,fontWeight:600}}>{value}</b>:planned&&!planned.missingCode?<span style={{color:T.ink500}}>prévu {planned.sn}</span>:<span style={{color:T.ink500}}>à saisir</span>}</span>
      {setPresence&&pk?<span><span style={lab}>Présence aux tests</span><PresenceChip kind={pk} compact/></span>:null}
    </span>
  </Tag>);
}
export function SerieTab({data,savePjMetaOverride,etatChoice,setEtatFor,clientPresence,setClientPresenceFor,customEtats,setCustomEtats,etatEdits,setEtatEdits}){
  const [fitRef,fitH]=useFitHeight(); // v601
  const phone=useIsPhone();
  const [etatsOpen,setEtatsOpen]=useState(false);
  const [q,setQ]=useState("");const [onlyMissing,setOnlyMissing]=useState(false);const [msg,setMsg]=useState("");const [imp,setImp]=useState(false);const [editPj,setEditPj]=useState(null); // v772 : une seule ligne ouverte en modification
  const rows=data.map(r=>({r,meta:getPjMeta(r.pj,r)}));   // relu à chaque rendu : les N° saisis arrivent par les corrections de fiche (hors `data`)
  const filled=rows.filter(x=>x.meta.numSerie).length;
  const base=(()=>{const s=q.trim().toLowerCase();return rows.filter(({r,meta})=>(!onlyMissing||!meta.numSerie)&&(!s||r.pj.toLowerCase().includes(s)||(meta.nomProjet||"").toLowerCase().includes(s)||(meta.numSerie||"").toLowerCase().includes(s)||(meta.pays||"").toLowerCase().includes(s)||(r.gamme||"").toLowerCase().includes(s)));})();
  // v593 : filtres de colonne (gamme, chef de projet, pays, état, S/N renseigné)
  const fc=useColFilters(base,{gamme:({r})=>r.gamme,chef:({meta})=>orcChefsOf(meta),pays:({meta})=>meta.pays,etat:({r})=>{const k=(etatChoice&&etatChoice[r.pj])||"A_DEFINIR";return (ETAT_META[k]&&ETAT_META[k].label)||k;},sn:({meta})=>meta.numSerie?"Renseigné":"Manquant"},{sortBy:{pj:({r})=>r.pj,projet:({meta})=>meta.nomProjet}}); // v595 : tri au clic
  const shown=fc.rows;
  const save=async(pj,val)=>savePjMetaOverride?savePjMetaOverride(pj,{numSerie:val}):false;
  const snPlan=planSerials(data,r=>getPjMeta(r.pj,r)),due=serialsDue(snPlan); // v315 : S/N prévus d'après l'ordo
  const assignDue=async()=>{const n=await assignSerialsFlow(due,savePjMetaOverride);if(n){setMsg(n+" S/N attribué"+(n>1?"s":"")+".");setTimeout(()=>setMsg(""),4000);}};
  const pasteMany=async(startPj,text)=>{
    const lines=text.replace(/\r/g,"").split("\n").map(x=>x.trim()).filter((x,i,a)=>x!==""||i<a.length-1);
    const i0=shown.findIndex(x=>x.r.pj===startPj);if(i0<0)return;
    const targets=shown.slice(i0,i0+lines.length);
    setMsg("Enregistrement de "+targets.length+" valeur"+(targets.length>1?"s":"")+"…");
    let ok=0;for(let k=0;k<targets.length;k++){if(lines[k]===""){continue;}if(await save(targets[k].r.pj,lines[k]))ok++;}
    setMsg(ok+" N° de série enregistré"+(ok>1?"s":"")+" à partir de "+startPj+".");setTimeout(()=>setMsg(""),4000);
  };
  return(<div style={{...CARD,padding:0,overflow:"hidden"}}>
    <div style={{padding:"12px 16px",display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",borderBottom:"1px solid "+T.line}}>
      <div style={{flex:"1 1 100%",minWidth:0}}>
        <div style={{fontFamily:T.fontDisplay,fontWeight:600,fontSize:FZ.md,color:T.ink900}}>S/N et états</div>
        <div style={{fontSize:FZ.xs,color:T.ink500,marginTop:2}}>N° de série, chef de projet, pays, état et présence client / NOBO aux tests de chaque PJ, repris partout dans le site. Un clic sur une ligne l'ouvre en modification</div>
      </div>
      <span style={{fontSize:FZ.xs,fontWeight:500,color:T.ink500,fontVariantNumeric:"tabular-nums"}}>{filled} / {rows.length} renseignés</span>
      <input type="text" value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher un PJ, projet, N° de série…" style={{padding:"6px 8px",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink900,fontSize:FZ.xs,fontFamily:T.font,width:230}}/>
      <Chip toggle on={onlyMissing} onClick={()=>setOnlyMissing(v=>!v)}>Seulement les manquants ({rows.length-filled})</Chip>
      <span style={{flex:1}}/>
      {etatsOpen&&setCustomEtats&&<EtatsDialog onClose={()=>setEtatsOpen(false)} customEtats={customEtats||[]} setCustomEtats={setCustomEtats} etatEdits={etatEdits||{}} setEtatEdits={setEtatEdits} data={data}/>}
      {savePjMetaOverride&&due.length>0&&<button onClick={assignDue} title="Fixer les S/N prévus des machines déjà arrivées" className="e-btn e-btn-pri" style={{...btn("pri","sm")}}>Attribuer les S/N ({due.length})</button>}
      <MoreMenu items={[{label:imp?"Fermer « Coller une liste »":"Coller une liste de S/N",hint:"Depuis Excel : PJ, client, N° de série",onClick:()=>setImp(v=>!v)},setCustomEtats&&{label:"Gérer les états",onClick:()=>setEtatsOpen(true)}].filter(Boolean)}/>
    </div>
    {imp&&<ImportPanel rows={rows} save={save} onClose={()=>setImp(false)} onDone={(ok,fail)=>{setMsg(ok+" N° de série enregistré"+(ok>1?"s":"")+(fail?" · "+fail+" échec"+(fail>1?"s":""):"")+".");setTimeout(()=>setMsg(""),5000);}}/>}
    {msg&&<div role="status" style={{padding:"6px 16px",fontSize:FZ.xs,fontWeight:500,color:T.ink700,boxShadow:"inset 3px 0 0 "+T.ink900}}>{msg}</div>}
    {fc.active>0&&<div style={{padding:"8px 16px 0"}}><FilterChips fc={fc} labels={{gamme:"Gamme",chef:"CdP ORC",pays:"Pays",etat:"État",sn:"N° de série"}}/></div>}
    {phone?<ul aria-label="S/N et états" style={{listStyle:"none",margin:0,padding:"10px 12px 12px",display:"grid",gap:8}}>
      {shown.map(({r,meta})=><li key={r.pj}>{editPj===r.pj
        ?<table className="e-sn-ph" style={{width:"100%",borderCollapse:"collapse"}}><tbody><Row r={r} meta={meta} planned={!meta.numSerie?snPlan.get(r.pj):null} value={meta.numSerie} onSave={save} onPasteMany={pasteMany} saveMeta={savePjMetaOverride} etat={etatChoice&&etatChoice[r.pj]} setEtat={setEtatFor} presence={clientPresence&&clientPresence[r.pj]} setPresence={setClientPresenceFor} onClose={()=>setEditPj(null)}/></tbody></table>
        :<PhoneCard r={r} meta={meta} planned={!meta.numSerie?snPlan.get(r.pj):null} value={meta.numSerie} etat={etatChoice&&etatChoice[r.pj]} presence={clientPresence&&clientPresence[r.pj]} setPresence={setClientPresenceFor} canEdit={!!(savePjMetaOverride||setEtatFor||setClientPresenceFor)} onOpen={()=>setEditPj(r.pj)}/>}</li>)}
      {shown.length===0&&<li><EmptyState compact icon="search" title="Aucun PJ."/></li>}
    </ul>:
    <div ref={fitRef} style={{overflow:"auto",maxHeight:fitH||"calc(100dvh - 290px)"}}>
      <table className="enogia-serie-table" style={{width:"100%",borderCollapse:"collapse"}}>
        <thead><tr>{["N° PJ","Projet","Gamme","Chef de projet","Pays","État",...(setClientPresenceFor?["Présence aux tests"]:[]),"N° de série"].map(h=>{const st={position:"sticky",top:0,zIndex:2,background:T.surface,boxShadow:"0 1px 0 "+T.line,textAlign:"left",padding:"8px 12px",fontSize:FZ.xs,fontWeight:500,color:T.ink500};const c=SERIE_FILT[h],so={"N° PJ":"pj","Projet":"projet"}[h];return so?<FilterTh key={h} label={h} col={so} fc={fc} style={st} nofilter/>:c?<FilterTh key={h} label={h} col={c} fc={fc} style={st}/>:<th key={h} style={st}>{h}</th>;})}</tr></thead>
        <tbody>
          {shown.map(({r,meta})=>editPj===r.pj?<Row key={r.pj} r={r} meta={meta} planned={!meta.numSerie?snPlan.get(r.pj):null} value={meta.numSerie} onSave={save} onPasteMany={pasteMany} saveMeta={savePjMetaOverride} etat={etatChoice&&etatChoice[r.pj]} setEtat={setEtatFor} presence={clientPresence&&clientPresence[r.pj]} setPresence={setClientPresenceFor} onClose={()=>setEditPj(null)}/>
            :<ReadRow key={r.pj} r={r} meta={meta} planned={!meta.numSerie?snPlan.get(r.pj):null} value={meta.numSerie} onSave={save} etat={etatChoice&&etatChoice[r.pj]} presence={clientPresence&&clientPresence[r.pj]} setPresence={setClientPresenceFor} canEdit={!!(savePjMetaOverride||setEtatFor||setClientPresenceFor)} onOpen={()=>setEditPj(r.pj)}/>)}
          {shown.length===0&&<tr><td colSpan={8}><EmptyState compact icon="search" title="Aucun PJ."/></td></tr>}
        </tbody>
      </table>
    </div>}
  </div>);
}
