import React, { useState, useEffect } from "react";
import { ICON_PATHS, ICON_FILL } from "../iconPaths"; // v350 : icônes Phosphor (graisse regular) extraites par scripts/gen-icons.js
import { createPortal } from "react-dom";
import { useIsPhone } from "../useIsPhone";
import { T, FZ, R, btn, contrastOf } from "../theme";
import { isSuperAdmin } from "../roles";
import { ETAT_META, getPjMeta, SerieTag } from "../pjMeta";
import { parseMSProjectRows } from "../parsers";
import { askConfirm } from "../confirm";
import { AF } from "../autoFocusOk";
import { pageEmo, statusEmo, startsWithEmo, isSuccessMsg, emptyEmo } from "../emoji"; // v592 : émojis de niveau A

export function useSheetJS(){
  const [ready,setReady]=useState(!!window.XLSX);
  useEffect(()=>{
    if(window.XLSX){setReady(true);return;}
    const s=document.createElement("script");
    // v691 : SheetJS 0.20.3 servi par le site (public/vendor) — la 0.18.5 de cdnjs avait deux failles à la lecture d'un fichier piégé
    s.src=process.env.PUBLIC_URL+"/vendor/xlsx-0.20.3.full.min.js";
    s.onload=()=>setReady(true);
    document.head.appendChild(s);
  },[]);
  return ready;
}

// Réduit encore (demandé explicitement : "réduire la police pour l'état") — la pastille garde son
// fond/bordure propres mais passe sous la taille du reste des colonnes du tableau.
// Mention demandée à chaque saisie de retard : « en rouge et italique, en petit, que ce retard peut
// mettre en retard uniquement les PJ après » (+ petite icône de danger).
export function DelayScopeNote(){
  return(<div style={{display:"flex",alignItems:"flex-start",gap:4,fontSize:FZ.xs,fontStyle:"italic",color:T.red500,lineHeight:1.35,margin:"2px 0 6px"}}>
    <span style={{display:"inline-flex",flexShrink:0,marginTop:1}}><NavIcon name="warning" size={12}/></span>
    <span>Attention : ce retard ne peut décaler que les PJ planifiés après celui-ci, jamais ceux d'avant.</span>
  </div>);
}

export function Badge({etat,wrap}){const c=ETAT_META[etat]||ETAT_META["NOT ORDERED"];const urgent=etat==="NOT ORDERED";return <span className={urgent?"enogia-pulse-urgent":""} style={{background:c.bg,color:c.text,border:"1px solid "+c.border,borderRadius:wrap?12:20,padding:"2.5px 8px 2.5px 8px",fontSize:FZ.xs,fontWeight:500,letterSpacing:".01em",display:"inline-flex",alignItems:"center",gap:4,maxWidth:"100%",boxSizing:"border-box"}}><span style={{width:6,height:6,borderRadius:"50%",background:c.bar,flexShrink:0,boxShadow:T.mode==="dark"?"0 0 0 1.5px "+T.ink500:"none"}}/>{/* v737 : point visible en sombre */}<span style={wrap?{lineHeight:1.2,overflowWrap:"break-word",minWidth:0}:{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.label||etat}</span></span>;}

// v139.1 : un seul menu flottant à la fois. Tout composant qui ouvre l'un d'eux (ou un panneau) envoie « enogia:closemenus » : les autres se ferment.
export const closeAllMenus=()=>{try{window.dispatchEvent(new Event("enogia:closemenus"));}catch(e){}};
export function useCloseOnSignal(setOpen){
  useEffect(()=>{const f=()=>setOpen(false);window.addEventListener("enogia:closemenus",f);return()=>window.removeEventListener("enogia:closemenus",f);},[setOpen]);
}
// v180 : notifications non bloquantes (remplacent les alert() natifs). notify(message, "error"|"info"|"ok") ; le type est deviné si absent.
// v451 (chantier « premium », brique « message ») : troisième argument facultatif `action` = { label, onClick } — le message porte un
// bouton (« Annuler ») et reste 7 s ; le clic lance l'action et ferme le message.
export function notify(message, kind, action){
  const k=kind||(/erreur|impossible|échec|incorrect|réservée|refus/i.test(String(message))?"error":"info");
  try{window.dispatchEvent(new CustomEvent("enogia:toast",{detail:{message:String(message),kind:k,...(action&&action.label&&typeof action.onClick==="function"?{action}:{})}}));}catch(e){/* hors navigateur */}
}
export function Toaster(){
  const [list,setList]=useState([]);
  useEffect(()=>{
    let n=0;const timers=[];
    const on=e=>{const id=++n,t={id,...e.detail};setList(l=>[...l.slice(-3),t]);timers.push(setTimeout(()=>{setList(l=>l.map(x=>x.id===id?{...x,leaving:true}:x));timers.push(setTimeout(()=>setList(l=>l.filter(x=>x.id!==id)),180));},t.kind==="error"?8000:t.action?7000:4500));};
    window.addEventListener("enogia:toast",on);return()=>{window.removeEventListener("enogia:toast",on);timers.forEach(clearTimeout);};
  },[]);
  if(!list.length)return null;
  return(<div aria-live="polite" style={{position:"fixed",right:16,bottom:"calc(16px + var(--e-bottom-safe, 0px))",zIndex:10060, /* v836 : au-dessus du menu du bas du téléphone */display:"flex",flexDirection:"column",gap:8,maxWidth:"min(420px,calc(100vw - 32px))",fontFamily:T.font}}>
    {list.map(t=>{const err=t.kind==="error",ok=t.kind==="ok";return(
      <div key={t.id} role={err?"alert":"status"} className={"enogia-toast"+(t.leaving?" is-leaving":"")} style={{display:"flex",alignItems:"flex-start",gap:10,background:T.card,color:T.ink900,border:"1px solid "+T.line,borderLeft:"4px solid "+(err?T.red500:ok?T.emerald500:T.teal500),borderRadius:12,padding:"10px 12px",boxShadow:T.shadowFloat,fontSize:FZ.sm,lineHeight:1.45}}>
        {startsWithEmo(t.message)?null:!err&&isSuccessMsg(t.message,t.kind)?<span aria-hidden="true" style={{display:"inline-flex",marginTop:1,fontSize:16,lineHeight:1.2}}>✅</span>:<span aria-hidden="true" style={{color:err?T.red600:ok?T.emerald600:T.teal600,display:"inline-flex",marginTop:1}}><NavIcon name={err?"warning":ok?"check":"inbox"} size={17}/></span>}
        <span style={{flex:1,minWidth:0}}>{t.message}</span>
        {t.action&&<button type="button" onClick={()=>{setList(l=>l.filter(x=>x.id!==t.id));t.action.onClick();}} style={{...btn("sec","sm"),flexShrink:0}}>{t.action.label}</button>}
        <button type="button" onClick={()=>setList(l=>l.filter(x=>x.id!==t.id))} aria-label="Fermer la notification" style={{border:"none",background:"transparent",color:T.ink500,cursor:"pointer",padding:2,minWidth:24,minHeight:24,display:"inline-flex",alignItems:"center",justifyContent:"center"}}><NavIcon name="close" size={14}/></button>
      </div>);})}
  </div>);
}
// v170 : rend une zone cliquable utilisable au clavier (Tab puis Entrée ou Espace), avec son rôle et son état.
export const pressable=(fn,extra={})=>({role:"button",tabIndex:0,onClick:fn,onKeyDown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn(e);}},...extra});
export { PjPlate } from "../pjMeta"; // v174 : défini dans pjMeta (partagé avec ProjectLabelCell)
export function DropFilter({label,options,selected,onChange,getLabel,icon,sort}){
  const [open,setOpen]=useState(false);
  useCloseOnSignal(setOpen);
  const [pos,setPos]=useState({top:0,left:0});
  const btnRef=React.useRef(null);
  const all=options.every(o=>selected.has(o));
  const none=options.every(o=>!selected.has(o));
  const toggle=o=>{const s=new Set(selected);s.has(o)?s.delete(o):s.add(o);onChange(s);};
  const disp=o=>getLabel?getLabel(o):o;
  const openMenu=()=>{
    if(btnRef.current){
      const r=btnRef.current.getBoundingClientRect();
      setPos({top:r.bottom+4,left:Math.min(r.left,window.innerWidth-230)});
    }
    setOpen(v=>!v);
  };
  return(
    <span style={{position:"relative",display:"inline-block"}} onClick={e=>e.stopPropagation()}>
      {/* Bouton resserré (demandé explicitement : "les filtres ... sont trop grandes ... plus
          discret") — mêmes proportions sur le Gantt et le Calendrier (et ici, partout où ce
          composant est utilisé). */}
      <button type="button" ref={btnRef} onClick={openMenu} aria-label={icon?"Filtrer et trier : "+label:undefined} aria-haspopup="menu" style={icon?{padding:"2px 4px",borderRadius:8,border:"none",background:(!all||(sort&&sort.active))?T.teal100:"transparent",color:(!all||(sort&&sort.active))?T.teal600:T.ink300,fontSize:FZ.xs,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:3,verticalAlign:"middle",marginLeft:4}:{padding:"4px 6px",minHeight:28,borderRadius:8,border:"none",background:open?T.surface:"transparent",color:!all?T.ink900:T.ink500,fontSize:FZ.xs,fontWeight:!all?600:500,cursor:"pointer",display:"flex",alignItems:"center",gap:4,whiteSpace:"nowrap",fontFamily:T.font,textDecoration:!all?"underline":"none",textDecorationColor:T.accentInk||T.ink900,textUnderlineOffset:4}} className="e-hov e-hov-ink" data-on={open?"1":undefined}>
        {icon?(<>{!all&&selected.size}{sort&&sort.active&&<span aria-hidden="true" style={{fontSize:FZ.xs,fontWeight:500,color:T.teal600,lineHeight:1}}>{sort.active==="desc"?"↓":"↑"}</span>}<NavIcon name="chevronDown" size={10}/></>):(<>{label}{!all?" ("+selected.size+")":""}<NavIcon name="chevronDown" size={11}/></>)}
      </button>
      {/* Popover affiné (demandé explicitement : "les filtres sur les colonnes sont grossiers quand
          on clique dessus, la police est trop grande") — police et cases à cocher réduites, coins et
          ombre resserrés pour rester dans le même registre que le reste de l'appli. */}
      {open&&createPortal(<>
        <div onClick={()=>setOpen(false)} style={{position:"fixed",inset:0,zIndex:9998}}/>
        <div style={{position:"fixed",top:pos.top,left:pos.left,background:T.card,borderRadius:16,boxShadow:T.shadowLg,border:"none",zIndex:9999,minWidth:200,maxHeight:320,display:"flex",flexDirection:"column",fontFamily:T.font,padding:6}}>{/* v724 (point 5) : lignes de texte, fond pâle au survol, une coche pour le choix */}
          {sort&&<div role="group" aria-label="Trier" style={{display:"flex",flexDirection:"column",borderBottom:"1px solid "+T.line,flexShrink:0,padding:"0 0 4px",marginBottom:4,background:T.card}}>
            {[{id:"asc",label:sort.asc||"Du plus petit au plus grand",arrow:"↑"},{id:"desc",label:sort.desc||"Du plus grand au plus petit",arrow:"↓"},...(sort.extra||[]).map(x=>({...x,arrow:"↓"}))].map(o=>{const on=sort.active===o.id;return(
              <div key={o.id} role="button" tabIndex={0} aria-pressed={on} onClick={()=>{sort.onChange(on?null:o.id);}} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();sort.onChange(on?null:o.id);}}}
                className="e-hov" style={{display:"flex",alignItems:"center",gap:8,padding:"7px 10px",borderRadius:8,cursor:"pointer",background:"transparent","--e-hov-bg":T.surface}}>
                <span aria-hidden="true" style={{width:13,textAlign:"center",fontSize:FZ.xs,fontWeight:500,color:on?T.ink900:T.ink500}}>{o.arrow}</span>
                <span style={{flex:1,fontSize:FZ.xs,color:on?T.ink900:T.ink700,fontWeight:on?600:500}}>{o.label}</span>{on&&<span aria-hidden="true" style={{color:T.accentInk,fontWeight:600,fontSize:FZ.xs}}>✓</span>}
              </div>);})}
          </div>}
          <div {...pressable(()=>onChange(all?new Set():new Set(options)),{role:"checkbox","aria-checked":all})} className="e-hov" style={{display:"flex",alignItems:"center",gap:8,padding:"7px 10px",borderRadius:8,cursor:"pointer",flexShrink:0,"--e-hov-bg":T.surface}}>
            <div style={{width:13,height:13,borderRadius:4,border:"1.5px solid "+(all?T.ink900:T.ink300),background:all?T.ink900:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
              {all&&<span style={{color:T.card,fontSize:FZ.xs,fontWeight:500}}>✓</span>}
              {!all&&!none&&<span style={{color:T.ink900,fontSize:FZ.xs,fontWeight:500}}>—</span>}
            </div>
            <span style={{fontSize:FZ.xs,fontWeight:500,color:T.ink700}}>Tout sélectionner</span>
          </div>
          <div style={{overflowY:"auto",flex:1}}>
            {options.map(o=>{const a=selected.has(o);return(
              <div key={o} {...pressable(()=>toggle(o),{role:"checkbox","aria-checked":a})} className="e-hov" style={{display:"flex",alignItems:"center",gap:8,padding:"7px 10px",borderRadius:8,cursor:"pointer","--e-hov-bg":T.surface}}>
                <div style={{width:13,height:13,borderRadius:4,border:"1.5px solid "+(a?T.ink900:T.ink300),background:a?T.ink900:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{a&&<span style={{color:T.card,fontSize:FZ.xs,fontWeight:500}}>✓</span>}</div>
                <span style={{fontSize:FZ.xs,color:a?T.ink900:T.ink700,fontWeight:a?600:500}}>{disp(o)}</span>
              </div>
            );})}
          </div>
          <div style={{padding:"8px 6px 2px",marginTop:4,borderTop:"1px solid "+T.line,display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
            <span style={{fontSize:FZ.xs,color:T.ink500,fontWeight:500}}>{selected.size}/{options.length}</span>
            <button type="button" onClick={()=>setOpen(false)} className="e-btn e-btn-pri" style={btn("pri","sm")}>OK</button>
          </div>
        </div>
      </>,document.body)}
    </span>
  );
}

// Liste déroulante "premium" (demandé explicitement : près des commentaires/retards, le choix de
// liste "manque de premium") — un <select> natif reste dessous pour l'accessibilité et le picker
// natif mobile, mais son rendu par défaut (flèche système, look plat) est masqué et remplacé par le
// même habillage que le reste de l'appli (bordure fine, coins arrondis, chevron maison).
export function Select({value,onChange,options,getLabel,placeholder,style,compact}){
  const disp=o=>getLabel?getLabel(o):o;
  return(
    <div style={{position:"relative",display:"inline-block",width:style?.width||"100%"}}>
      <select value={value} onChange={onChange} style={{appearance:"none",WebkitAppearance:"none",MozAppearance:"none",width:"100%",padding:compact?"4px 26px 4px 9px":"8px 30px 8px 11px",borderRadius:8,border:"1px solid "+T.line,fontSize:compact?FZ.xs:FZ.sm,fontWeight:600,fontFamily:T.font,color:T.ink700,background:T.card,cursor:"pointer",...style}}>
        {placeholder&&<option value="" disabled>{placeholder}</option>}
        {options.map(o=>(typeof o==="object"?<option key={o.value} value={o.value}>{o.label}</option>:<option key={o} value={o}>{disp(o)}</option>))}
      </select>
      <span style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",pointerEvents:"none",color:T.ink300}}><NavIcon name="chevronDown" size={11}/></span>
    </div>
  );
}

// ── Liste de PJ à cocher, toujours visible (pas un menu déroulant caché) — utilisée partout où on
// doit choisir plusieurs PJ à la fois : commentaires groupés, allocation de retard groupée, etc.
export function PjChecklist({data,selected,onChange,maxHeight=220}){
  const [search,setSearch]=useState("");
  const q=search.trim().toLowerCase();
  const filtered=q?data.filter(d=>{
    const meta=getPjMeta(d.pj,d);
    return d.pj.toLowerCase().includes(q)||(meta.nomProjet||"").toLowerCase().includes(q);
  }):data;
  const toggle=pj=>{const s=new Set(selected);s.has(pj)?s.delete(pj):s.add(pj);onChange(s);};
  const allChecked=filtered.length>0&&filtered.every(d=>selected.has(d.pj));
  const toggleAll=()=>{
    const s=new Set(selected);
    if(allChecked)filtered.forEach(d=>s.delete(d.pj));
    else filtered.forEach(d=>s.add(d.pj));
    onChange(s);
  };
  return(<div style={{border:"1px solid "+T.line,borderRadius:12,background:T.card,overflow:"hidden"}}>
    <div style={{padding:8,borderBottom:"1px solid "+T.line,display:"flex",gap:8,alignItems:"center",background:T.surface}}>
      <input type="text" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher un PJ, un projet…" style={{flex:1,padding:"6px 8px",borderRadius:8,border:"1px solid "+T.line,fontSize:FZ.sm,fontFamily:T.font,color:T.ink700,background:T.card}}/>
      <span style={{fontSize:FZ.xs,color:T.ink500,fontWeight:500,whiteSpace:"nowrap"}}>{selected.size} sélectionné{selected.size!==1?"s":""}</span>
    </div>
    <div {...pressable(toggleAll,{role:"checkbox","aria-checked":allChecked})} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 8px",cursor:"pointer",borderBottom:"1px solid "+T.line}}>
      <div style={{width:15,height:15,borderRadius:4,border:"1.5px solid "+(allChecked?T.teal500:T.ink100),background:allChecked?T.teal500:T.card,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{allChecked&&<span style={{color:T.card,fontSize:FZ.xs,fontWeight:500}}>✓</span>}</div>
      <span style={{fontSize:FZ.xs,fontWeight:500,color:T.ink700}}>Tout sélectionner{q?" (résultats filtrés)":""}</span>
    </div>
    <div style={{maxHeight,overflowY:"auto"}}>
      {filtered.map(d=>{
        const meta=getPjMeta(d.pj,d);
        const checked=selected.has(d.pj);
        return(<div key={d.pj} {...pressable(()=>toggle(d.pj),{role:"checkbox","aria-checked":checked})} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 8px",cursor:"pointer",background:checked?T.teal100:"transparent",borderBottom:"1px solid "+T.surface}}>
          <div style={{width:15,height:15,borderRadius:4,border:"1.5px solid "+(checked?T.teal500:T.ink100),background:checked?T.teal500:T.card,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{checked&&<span style={{color:T.card,fontSize:FZ.xs,fontWeight:500}}>✓</span>}</div>
          <span style={{fontWeight:600,color:T.ink900,fontSize:FZ.sm,fontFamily:T.fontMono,flexShrink:0}}>{d.pj}</span><SerieTag pj={d.pj}/>
          <span style={{fontSize:FZ.xs,color:T.ink500,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{meta.nomProjet}</span>
        </div>);
      })}
      {filtered.length===0&&<div style={{padding:12,textAlign:"center",color:T.ink300,fontSize:FZ.xs}}>Aucun résultat</div>}
    </div>
  </div>);
}


// v692 (audit S3) : plus de code PIN (il était lisible dans le dépôt public) : askConfirm confirme, les règles Firestore décident.

// v146 : plus de clavier PIN pour entrer dans l'espace Manager. L'accès se fait uniquement par adresse mail
// (liste « Accès Manager » + super admin). Cet écran s'affiche aux autres comptes.
export function ManagerAccessNotice({email}){
  return(<div role="status" style={{background:T.card,borderRadius:12,padding:"32px 28px",maxWidth:420,margin:"40px auto",boxShadow:T.shadowLg,textAlign:"center",fontFamily:T.font}}>
    <div style={{width:48,height:48,margin:"0 auto 14px",borderRadius:12,background:T.surface,boxShadow:T.insetSm,color:T.teal600,display:"flex",alignItems:"center",justifyContent:"center"}}><NavIcon name="lock" size={22}/></div>
    <div style={{fontFamily:T.fontDisplay,fontWeight:600,fontSize:FZ.lg,color:T.ink900,marginBottom:8}}>Espace Manager réservé</div>
    <div style={{fontSize:FZ.md,color:T.ink700,lineHeight:1.5}}>
      {email?<>Votre adresse <b>{email}</b> n'est pas dans la liste « Accès Manager ».</>:<>Connectez-vous avec votre adresse pour accéder à cet espace.</>}
      {" "}Demandez au super admin de l'ajouter.
    </div>
  </div>);
}

export function ImportButton({onImport, busy, label, accent, helpText, warnText, confirmMessage, hasExisting, inputId, iconOnly, iconGlyph}){
  const [open,setOpen]=useState(false);
  useCloseOnSignal(setOpen);
  const [pos,setPos]=useState({top:0,left:0});
  const btnRef=React.useRef(null);
  const [err,setErr]=useState("");
  useSheetJS();
  const fileInputId=inputId||"msp-file";
  const btnLabel=label||"Importer un planning MS Project";
  const bg=accent||T.navy700;
  const openMenu=()=>{
    if(btnRef.current){
      const r=btnRef.current.getBoundingClientRect();
      setPos({top:r.bottom+8,left:Math.min(r.left,window.innerWidth-338)});
    }
    setOpen(v=>!v);
  };

  const proceedImport=async parsed=>{
    if(hasExisting&&confirmMessage){
      const ok=await askConfirm({title:"Remplacer les données ?",message:confirmMessage,confirmLabel:"Remplacer",danger:true});
      if(!ok)return false;
    }
    onImport(parsed,"");
    return true;
  };

  const handleFile=async file=>{
    setErr("");
    try{
      if(file.name.endsWith(".xlsx")||file.name.endsWith(".xls")){
        if(!window.XLSX){setErr("Librairie Excel en cours de chargement, réessayez dans 2s.");return;}
        const buf=await file.arrayBuffer();
        const wb=window.XLSX.read(buf,{type:"array"});
        const ws=wb.Sheets[wb.SheetNames[0]];
        const rows=window.XLSX.utils.sheet_to_json(ws,{header:1,raw:false});
        // Feuille optionnelle "Table_affectation" : charge de travail par tâche/ressource (Atelier/Autom)
        const affSheetName=wb.SheetNames.find(n=>n.toLowerCase().includes("affectation"));
        const affRows=affSheetName?window.XLSX.utils.sheet_to_json(wb.Sheets[affSheetName],{header:1,raw:false}):null;
        const parsed=parseMSProjectRows(rows,affRows);
        if(!parsed||parsed.length===0){setErr("Aucun PJ reconnu. Vérifiez les colonnes Nom / Début / Niveau hiérarchique.");return;}
        if(await proceedImport(parsed))setOpen(false);
      } else {
        const text=await file.text();
        const rows=text.trim().split("\n").map(l=>l.split("\t"));
        const parsed=parseMSProjectRows(rows);
        if(!parsed||parsed.length===0){setErr("Aucun PJ reconnu dans ce fichier texte.");return;}
        if(await proceedImport(parsed))setOpen(false);
      }
    }catch(e){setErr("Erreur de lecture : "+e.message);}
  };

  return(<div style={{position:"relative",fontFamily:T.font}}>
    <button ref={btnRef} onClick={openMenu} disabled={busy} aria-label={btnLabel} title={iconOnly?btnLabel:undefined} style={iconOnly?{"--e-lift-shadow":T.shadowMd,width:26,height:26,borderRadius:8,border:"1px solid "+T.line,background:"transparent",color:T.ink500,fontWeight:600,fontSize:FZ.md,lineHeight:1,cursor:busy?"default":"pointer",opacity:busy?.6:1,display:"flex",alignItems:"center",justifyContent:"center",padding:0}:{"--e-lift-shadow":T.shadowMd,padding:"4px 8px",borderRadius:8,border:"none",background:bg,color:T.card,fontWeight:500,fontSize:FZ.xs,cursor:busy?"default":"pointer",opacity:busy?.6:1,display:"flex",alignItems:"center",gap:4,boxShadow:T.shadowSm,transition:"transform var(--e-dur-micro) ease, box-shadow var(--e-dur-micro) ease"}}
      className="e-lift">
      {iconOnly?(busy?"…":(iconGlyph||"⋯")):busy?<span style={{display:"inline-flex",alignItems:"center",gap:6}}><span style={{width:10,height:10,borderRadius:"50%",border:"2px solid rgba(255,255,255,.4)",borderTopColor:"#fff",display:"inline-block",animation:"enogiaSpin .8s linear infinite"}}/>Mise à jour...</span>:<span style={{display:"inline-flex",alignItems:"center",gap:4}}><NavIcon name="upload" size={10}/><span className="enogia-import-label">{btnLabel}</span></span>}
    </button>
    {open&&!busy&&<>
      <div onClick={()=>setOpen(false)} style={{position:"fixed",inset:0,zIndex:9998}}/>
      <div style={{position:"fixed",top:pos.top,left:pos.left,background:T.card,borderRadius:12,boxShadow:T.shadowLg,border:"1px solid "+T.line,zIndex:9999,width:320,padding:16}}>
      <div style={{fontWeight:600,fontSize:FZ.lg,color:T.ink900,marginBottom:8}}>{btnLabel}</div>
      <div style={{fontSize:FZ.md,color:T.ink500,marginBottom:14,lineHeight:1.6}}>
        {helpText||(<>Export Excel (.xlsx) avec colonnes <b>Nom, Début, Niveau hiérarchique</b>.<br/>Niveau 1 = PJ · Niveau 2 = Arrivée / Tests / Fin de production / Départ.</>)}
      </div>
      <div onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)handleFile(f);}}
        style={{border:"2px dashed "+T.ink100,borderRadius:12,padding:"24px 16px",background:T.surface,textAlign:"center",cursor:"pointer",marginBottom:12}}
        onClick={()=>document.getElementById(fileInputId).click()}>
        <div style={{marginBottom:6,color:T.ink500,display:"flex",justifyContent:"center"}}><NavIcon name="upload" size={30}/></div>
        <div style={{fontSize:FZ.md,color:T.ink700,fontWeight:500}}>Glisser-déposer ou cliquer</div>
        <input id={fileInputId} type="file" accept=".xlsx,.xls,.txt,.tsv" style={{display:"none"}} onChange={e=>{const f=e.target.files[0];if(f)handleFile(f);}}/>
      </div>
      {err&&<div style={{color:T.red500,fontSize:FZ.md,background:T.red100,padding:"8px 12px",borderRadius:8,marginBottom:10,fontWeight:500}}>{err}</div>}
      <div style={{fontSize:FZ.sm,color:T.ink300,lineHeight:1.5,display:"flex",alignItems:"center",gap:6}}>{warnText||<><NavIcon name="warning" size={13}/>Remplace les données pour tous les visiteurs du site.</>}</div>
    </div>
    </>}
  </div>);
}


// ── Icônes de navigation vectorielles (identité "instrument technique", pas d'emoji) ──
// v177 : icônes Phosphor (phosphoricons.com, demandé par Gabriel) — mêmes noms qu'avant, donc aucun appel à modifier.
export function NavIcon({name,size=18,fill}){
  const d=(fill&&ICON_FILL[name])||ICON_PATHS[name]; // v473 : fill = graisse pleine (page ouverte du menu), si elle existe
  return d?<svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} fill="currentColor" viewBox="0 0 256 256" aria-hidden="true" style={{flexShrink:0}}><path d={d}/></svg>:null;
}


// ── v140 : un seul style d'état vide (petit pictogramme du même jeu d'icônes + message + action facultative) ─────────────
// icon : "inbox" (rien pour l'instant) · "search" (aucun résultat pour ces filtres) · "check" (tout est à jour) · "comments"…
// compact : pour l'intérieur d'une colonne ou d'un cadre ; sinon version « page ».
export function EmptyState({icon="inbox",title,hint,action,onAction,compact=false,tone,inline=false}){
  const col=tone==="ok"?T.emerald600:T.ink300;
  const bg=tone==="ok"?T.emerald100:T.surfaceAlt;
  // v434 (audit, D6) : état vide sur une ligne — un cadre sans contenu ne prend plus une demi-page
  if(inline)return(<div role="status" style={{display:"flex",alignItems:"center",gap:8,padding:"6px 0",fontFamily:T.font,fontSize:FZ.sm,color:T.ink700,minWidth:0}}><span aria-hidden="true" style={{flex:"none",display:"inline-flex",fontSize:16}}>{emptyEmo({tone,icon})}</span><span style={{minWidth:0}}><span style={{fontWeight:500}}>{title}</span>{hint?<span style={{color:T.ink500}}> — {hint}</span>:null}</span></div>);
  return(<div role="status" style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",textAlign:"center",gap:compact?4:8,padding:compact?"16px 8px":"40px 16px",fontFamily:T.font}}>
    <span aria-hidden="true" style={{width:compact?32:44,height:compact?32:44,borderRadius:R.md,background:bg,color:col,display:"inline-flex",alignItems:"center",justifyContent:"center",marginBottom:compact?2:4}}><span style={{fontSize:compact?18:24,lineHeight:1}}>{emptyEmo({tone,icon})}</span></span>
    {title&&<div style={{fontSize:compact?FZ.sm:FZ.md,fontWeight:600,color:T.ink700,lineHeight:1.35}}>{title}</div>}
    {hint&&<div style={{fontSize:FZ.xs,color:T.ink500,lineHeight:1.4,maxWidth:380}}>{hint}</div>}
    {action&&<button onClick={onAction} className="enogia-btn-tap" style={{marginTop:4,border:"none",background:"transparent",color:T.teal600,fontWeight:500,fontSize:FZ.xs,cursor:"pointer",fontFamily:T.font,padding:"4px 8px",borderRadius:R.sm,textDecoration:"underline"}}>{action}</button>}
  </div>);
}

// ── v140 : squelette de chargement (gris animé) à la place d'un écran vide ou d'un cercle qui tourne ─────────────────────
// Reprend la forme de la page Liste : barre d'outils, en-tête de tableau, lignes, volet de droite.
export function LoadingSkeleton({rows=9,variant}){
  const bar=(w,h=12,extra)=><span className="enogia-skeleton" style={{display:"block",width:w,height:h,borderRadius:R.sm,...extra}}/>;
  if(variant==="home")return(<div role="status" aria-label="Chargement des données" aria-busy="true" style={{display:"flex",flexDirection:"column",gap:12,fontFamily:T.font}}>
    <div style={{display:"flex",gap:12,alignItems:"baseline",marginBottom:4}}>{bar(220,26)}{bar(120,14)}</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:12}}>
      {[0,1,2,3,4].map(i=><div key={i} style={{gridColumn:i===0?"span 2":"auto",minHeight:112,padding:"16px 18px",borderRadius:R.lg,boxShadow:T.shadowCard,background:T.card,display:"flex",flexDirection:"column",gap:12}}>{bar("45%",11)}{bar(i===0?72:44,i===0?40:28)}</div>)}
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(320px,1fr))",gap:12}}>
      {[0,1,2].map(i=><div key={i} style={{minHeight:170,padding:"16px 18px",borderRadius:R.lg,boxShadow:T.shadowCard,background:T.card,display:"flex",flexDirection:"column",gap:12}}>{bar("38%",11)}{bar("92%",14)}{bar("78%",14)}{bar("85%",14)}</div>)}
    </div>
  </div>);
  return(<div role="status" aria-label="Chargement des données" aria-busy="true" style={{display:"flex",gap:16,flexWrap:"wrap",fontFamily:T.font}}>
    <div style={{flex:"3 1 640px",minWidth:0}}>
      <div style={{display:"flex",gap:8,padding:"12px 4px"}}>{bar(150,28,{borderRadius:R.sm})}{bar(110,28)}{bar(90,28)}</div>
      <div style={{display:"flex",gap:16,padding:"10px 12px",background:T.surfaceAlt,borderRadius:R.sm,marginBottom:4,overflow:"hidden"}}>
        {[60,160,70,90,80,90,90,70].map((w,i)=><span key={i} style={{flex:i===1?"1 1 160px":"0 0 "+w+"px"}}>{bar(w*0.7,10)}</span>)}
      </div>
      {Array.from({length:rows}).map((_,i)=><div key={i} style={{display:"flex",gap:16,padding:"14px 12px",alignItems:"center",borderBottom:"1px solid "+T.surfaceAlt,opacity:1-i*0.07,overflow:"hidden"}}>
        {[60,160,70,90,80,90,90,70].map((w,j)=><span key={j} style={{flex:j===1?"1 1 160px":"0 0 "+w+"px"}}>{bar(j===1?"80%":w*(0.6+((i*7+j*3)%4)*0.1),12)}</span>)}
      </div>)}
    </div>
    <div style={{flex:"2 1 300px",maxWidth:340,minWidth:260,paddingTop:36}}>
      <div style={{padding:16,borderRadius:R.lg,boxShadow:T.shadowCard,background:T.card,display:"flex",flexDirection:"column",gap:12}}>
        {bar("55%",20)}{bar("80%",12)}{bar("100%",64,{borderRadius:R.md})}{bar("100%",64,{borderRadius:R.md})}{bar("70%",12)}
      </div>
    </div>
    <span style={{position:"absolute",width:1,height:1,overflow:"hidden",clip:"rect(0 0 0 0)"}}>Chargement…</span>
  </div>);
}

// v143 : n'affiche son contenu que pour le super admin (boutons de suppression, réglages du site).
// v146.14 : créer une nouvelle cause de retard là où l'on choisit une cause (fiche, fenêtre projet, onglet Retards).
// onCreate(listeComplète) écrit la liste dans Firestore (delayTypes) ; onCreated(nom) sélectionne la nouvelle cause.
export function NewDelayType({types,onCreate,onCreated,style}){
  const [open,setOpen]=useState(false),[v,setV]=useState(""),[busy,setBusy]=useState(false);
  if(!onCreate)return null;
  const go=async()=>{const n=v.trim();if(!n||busy)return;setBusy(true);try{if(!(types||[]).some(t=>String(t).toLowerCase()===n.toLowerCase()))await onCreate([...(types||[]),n]);onCreated&&onCreated(n);setV("");setOpen(false);}finally{setBusy(false);}};
  const base={fontFamily:T.font,fontSize:FZ.xs,fontWeight:500,cursor:"pointer"};
  if(!open)return <button type="button" onClick={()=>setOpen(true)} style={{...linkBtn(),minHeight:28,padding:"0 6px",...style}}>＋ Nouvelle cause</button>; /* v725 (Encre, point C) : lien */
  return <span style={{display:"inline-flex",gap:6,alignItems:"center",flexWrap:"wrap",...style}}>
    <input autoFocus={AF} type="text" value={v} maxLength={60} onChange={e=>setV(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();go();}if(e.key==="Escape")setOpen(false);}} placeholder="Nom de la cause" style={{padding:"5px 9px",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink900,fontSize:FZ.sm,fontFamily:T.font,minWidth:150}}/>
    <button type="button" onClick={go} disabled={!v.trim()||busy} className="e-btn e-btn-pri" style={btn("pri","sm")}>Créer</button>
    <button type="button" onClick={()=>{setOpen(false);setV("");}} style={{...base,padding:"5px 6px",border:"none",background:"transparent",color:T.ink500,fontWeight:600}}>Annuler</button>
  </span>;
}

export function SuperOnly({children}){ return isSuperAdmin()?<>{children}</>:null; }

// v162 — nombre qui « monte » jusqu'à sa valeur (1re apparition et à chaque changement). Chiffres tabulaires pour éviter tout saut de largeur.
// Respecte « réduire les animations » : dans ce cas la valeur est affichée directement.
// v285 (audit croisé, lot B) : le chiffre final s'affiche tout de suite — compter depuis 0 montrait un faux chiffre
// pendant l'animation (capture, coup d'œil). Nom gardé pour ne pas toucher les appels ; un simple fondu quand la valeur change.
export function AnimatedNumber({value,style,count,duration=300}){ // v353 : 300 ms au plus
  const target=Number(value)||0;
  // v292 (demandé : « remettre le comptage depuis zéro » sur la page Liste) : count = le chiffre se compte de 0 à sa valeur
  // (300 ms à 600 ms, décélération) ; « réduire les animations » l'affiche directement.
  const calm=(()=>{try{return window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}})();
  const [shown,setShown]=React.useState(count&&!calm?0:target);
  const fromRef=React.useRef(count&&!calm?0:target);
  React.useEffect(()=>{
    if(!count||calm){setShown(target);fromRef.current=target;return undefined;}
    const from=fromRef.current;if(from===target)return undefined;
    let t0=null,id=0;const step=t=>{if(t0==null)t0=t;const k=Math.min(1,(t-t0)/duration),e=1-Math.pow(1-k,3),v=Math.round(from+(target-from)*e);fromRef.current=v;setShown(v);if(k<1)id=requestAnimationFrame(step);};
    id=requestAnimationFrame(step);
    // sécurité : onglet en arrière-plan (requestAnimationFrame suspendu) → valeur finale quand même
    const safe=setTimeout(()=>{cancelAnimationFrame(id);fromRef.current=target;setShown(target);},duration+150);
    return()=>{cancelAnimationFrame(id);clearTimeout(safe);};
  },[target,count,calm,duration]);
  if(!count)return <span key={target} className="enogia-num-in" style={{fontVariantNumeric:"tabular-nums",...style}}>{target}</span>;
  return <span style={{fontVariantNumeric:"tabular-nums",...style}}>{shown}</span>;
}

// ── v162 : bulle d'info au survol (portail, clavier OK) ─────────────────────────────────────────────────────────────────
// Enveloppe n'importe quel élément ; `render()` n'est appelé qu'à l'ouverture. Délai 220 ms pour ne pas clignoter en
// parcourant la liste ; se ferme à la sortie, au scroll, à Échap. Inactive sur écran tactile (pas de survol).
export function HoverPop({render,children,delay=220,width=260,style,disabled}){
  const [pos,setPos]=useState(null);
  const ref=React.useRef(null), timer=React.useRef(null);
  const close=()=>{clearTimeout(timer.current);setPos(null);};
  const open=()=>{
    if(disabled)return;
    clearTimeout(timer.current);
    timer.current=setTimeout(()=>{
      const el=ref.current;if(!el)return;
      const b=el.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight;
      const left=Math.max(8,Math.min(vw-width-8,b.left));
      const below=vh-b.bottom>200||b.top<200;
      setPos(below?{left,top:b.bottom+6}:{left,bottom:vh-b.top+6});
    },delay);
  };
  useEffect(()=>{
    if(!pos)return;
    const k=e=>{if(e.key==="Escape")close();};
    window.addEventListener("scroll",close,{capture:true,passive:true});window.addEventListener("keydown",k);
    return()=>{window.removeEventListener("scroll",close,true);window.removeEventListener("keydown",k);};
  },[pos]);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  // v314 : au doigt (pas de survol), un toucher ouvre la bulle, un autre toucher (ici ou ailleurs) la ferme
  const touched=React.useRef(false);
  useEffect(()=>{if(!pos)return undefined;const t=e=>{if(ref.current&&ref.current.contains(e.target))return;close();};document.addEventListener("touchstart",t,{passive:true});return()=>document.removeEventListener("touchstart",t);},[pos]);
  return(<>
    <span ref={ref} onTouchStart={()=>{touched.current=true;}} onClick={e=>{if(!touched.current)return;touched.current=false;if(pos)close();else{e.stopPropagation();clearTimeout(timer.current);const el=ref.current;if(!el||disabled)return;const b=el.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight;const left=Math.max(8,Math.min(vw-width-8,b.left));setPos(vh-b.bottom>200||b.top<200?{left,top:b.bottom+6}:{left,bottom:vh-b.top+6});}}}
      onMouseEnter={()=>{if(!touched.current)open();}} onMouseLeave={close} onMouseDown={()=>{if(!touched.current)close();}} onFocus={()=>{if(!touched.current)open();}} onBlur={close} style={{display:"inline-flex",maxWidth:"100%",...style}}>{children}</span>
    {pos&&createPortal(
      <div role="tooltip" style={{position:"fixed",zIndex:2600,left:pos.left,top:pos.top,bottom:pos.bottom,width,boxSizing:"border-box",padding:"12px 14px",borderRadius:R.md,background:T.card,color:T.ink900,border:"1px solid "+T.line,boxShadow:"0 12px 32px rgba(10,20,40,.22), 0 2px 6px rgba(10,20,40,.12)",fontSize:FZ.sm,lineHeight:1.4,pointerEvents:"none",animation:"enogiaFadeInUp var(--e-dur-menu) ease-out"}}>{render()}</div>,
      document.body)}
  </>);
}

// ── v162 : en-tête de page commun (kicker en capitales espacées + titre) — même gabarit sur toutes les vues ──────────────
// v178 : « surligneur décalé » (demandé : « les lignes de couleur sous la police, en décalé ») — un trait épais de couleur posé sous le bas des lettres.
// v358 (audit apple-design / UI-UX) : la couleur du surligneur vient de la page ; quand elle est trop proche de l'encre du titre
// (marine, vert forêt, rouge brique en clair), le bas des lettres disparaissait — elle est alors fondue à 34 % dans le fond.
// En sombre, rien ne change : l'or sous un titre clair est le rendu validé.
const hlSafe=c=>{try{return T.mode!=="dark"&&/^#[0-9a-f]{6}$/i.test(c)&&contrastOf(c,T.ink900)<4?"color-mix(in srgb, "+c+" 34%, "+T.surface+")":c;}catch(e){return c;}};
export function Hl({children,color,style}){
  return <span className="enogia-hl" style={{textDecorationLine:"underline",textDecorationColor:hlSafe(color||T.accent),textDecorationThickness:".3em",textUnderlineOffset:"-.08em",textDecorationSkipInk:"none",WebkitTextDecorationSkip:"none",...style}}>{children}</span>;
}
// v173 (direction « Éditorial industriel ») : sur-titre en police d'identifiant couleur ocre (marquage d'atelier), titre éditorial plus grand et léger,
// filet épais marine dessous — même en-tête sur toutes les pages.
// v382 (maquette v381-haut-de-page.html, option B « le titre monte dans la barre » choisie) : sur le site, le titre de la page, sa phrase
// (bulle « i ») et ses sous-pages (right) s'affichent dans la barre du haut (#enogia-bar-title, trait de la couleur de la page dessous) ;
// sans barre (galerie, tests, impression), l'en-tête reste sur place comme avant.
// v842 (lot 6 du téléphone, maquette v842-telephone-lot6.html) : au téléphone, la barre porte une ligne — la sous-page en titre, la page au-dessus
// en petit (toucher = revenir à la première sous-page) ; les onglets et le résumé (right) passent sous la barre, dans la page.
export function activeSub(node){ let hit=null;
  const walk=n=>{ if(hit||!n||typeof n!=="object")return; if(Array.isArray(n)){n.forEach(walk);return;}
    const p=n.props||{}, list=p.views||p.tabs||p.options;
    if(Array.isArray(list)&&p.value!=null){ const o=list.find(v=>v&&(v.id??v.value??v.v)===p.value); const l=o&&(o.l??o.label);
      if(typeof l==="string"){ hit={ label:l, first:list[0]&&(list[0].id??list[0].value??list[0].v), go:p.onGo||p.onChange }; return; } }
    walk(p.children); };
  walk(node); return hit; }
function PhoneBarHead({title,cur}){
  const back=cur.go&&cur.first!=null;
  return <div style={{display:"flex",flexDirection:"column",justifyContent:"center",minWidth:0,lineHeight:1.15}}>
    {back?<button type="button" onClick={()=>cur.go(cur.first)} style={{all:"unset",position:"relative",cursor:"pointer",fontFamily:T.font,fontSize:12,color:T.ink500,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",minHeight:24,margin:"-3px 0",display:"flex",alignItems:"center"}}>{title}</button>
      :<span style={{fontFamily:T.font,fontSize:12,color:T.ink500,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{title}</span>}
    <h1 style={{margin:0,fontFamily:T.fontDisplay,fontSize:19,fontWeight:500,letterSpacing:"-.01em",color:T.ink900,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{cur.label}</h1>
  </div>;
}
function BarHead({title,sub,right,accent,plain}){ // v452 : plain = titre déjà mis en forme (accueil : « Cockpit » + « BU ORC » au surligneur)
  return <>
    <h1 title={typeof sub==="string"?sub:undefined} style={{margin:0,fontFamily:T.fontDisplay,fontSize:"clamp(22px,2vw,28px)",fontWeight:600,letterSpacing:"-.02em",color:T.ink900,lineHeight:1.15,whiteSpace:"nowrap"}}>{!plain&&pageEmo(title)?<span aria-hidden="true" style={{marginRight:".3em"}}>{pageEmo(title)}</span>:null}{plain?title:<Hl color={accent}>{title}</Hl>}</h1>
    {/* v386 (demandé : « enlève le i à côté des titres ») : plus de bulle ; la phrase reste le nom accessible de l'en-tête */}
    {right&&<div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",minWidth:0,maxWidth:"100%"}}>{right}</div>}
  </>;
}
// v385 (demandé : « faire la chasse aux espaces inutiles ») : les boutons d'outils d'une page (export, colonnes, affichage…) montent dans
// la barre du haut, à droite du titre (#enogia-bar-tools) ; sans barre (galerie, tests), ils restent sur place.
export function BarTools({children}){
  const [slot,setSlot]=React.useState(null);
  React.useLayoutEffect(()=>{setSlot((typeof document!=="undefined"&&document.getElementById("enogia-bar-tools"))||false);},[]);
  if(slot===null)return null;
  if(slot)return createPortal(children,slot);
  return <div style={{display:"flex",justifyContent:"flex-end",alignItems:"center",gap:8,flexWrap:"wrap",padding:"4px 4px 8px"}}>{children}</div>;
}
// v385 : dans une page qui porte déjà le titre (Turbines › Production), le titre de la sous-page ne s'affiche pas en double
export const PageHeadOff=React.createContext(false);
export function PageHead({kicker,title,sub,right,style,accent,inline,plain}){ // v185 : accent = couleur du trait sous le titre (une par page)
  const off=React.useContext(PageHeadOff), phone=useIsPhone();
  const [slot,setSlot]=React.useState(null);
  React.useLayoutEffect(()=>{
    if(off)return undefined;
    const el=!inline&&typeof document!=="undefined"?document.getElementById("enogia-bar-title"):null; setSlot(el||false);
    const bar=el&&document.getElementById("enogia-bar"); if(bar){bar.style.setProperty("--page-accent",accent||T.teal500);return()=>bar.style.removeProperty("--page-accent");}
    return undefined;
  },[accent,inline,off]);
  if(off||slot===null)return null;
  if(slot&&phone&&right){ const cur=activeSub(right);
    return <>{createPortal(cur?<PhoneBarHead title={title} cur={cur}/>:<BarHead title={title} sub={sub} accent={accent} plain={plain}/>,slot)}
      <div className="e-ph-subs" style={{display:"flex",flexDirection:"column",alignItems:"stretch",gap:4,minWidth:0,margin:"0 0 10px"}}>{right}</div></>; }
  if(slot)return createPortal(<BarHead title={title} sub={sub} right={right} accent={accent} plain={plain}/>,slot);
  // v178 : en-tête plus bas (demandé : « trop de hauteur à chaque fois ») — sur-titre, titre et sous-titre sur une même ligne de base.
  return(<div className="enogia-view-in" style={{display:"flex",alignItems:"flex-end",gap:12,flexWrap:"wrap",marginBottom:12,paddingBottom:6,borderBottom:"3px solid "+T.teal500,...style}}>
    <div style={{minWidth:0,flex:1,display:"flex",alignItems:"baseline",gap:"4px 14px",flexWrap:"wrap"}}>
      {kicker&&<span style={{fontFamily:T.font,fontSize:12,fontWeight:500,color:T.accentInk}}>{kicker}</span>}
      <h1 style={{margin:0,fontFamily:T.fontDisplay,fontSize:"clamp(32px,3.6vw,44px)",fontWeight:600,letterSpacing:"-.02em",color:T.ink900,lineHeight:1.1}}>{!plain&&pageEmo(title)?<span aria-hidden="true" style={{marginRight:".3em"}}>{pageEmo(title)}</span>:null}{plain?title:<Hl color={accent}>{title}</Hl>}</h1>
      {sub&&<span style={{fontSize:FZ.sm,color:T.ink500,maxWidth:"75ch"}}>{sub}</span>}
    </div>
    {right}
  </div>);
}

// v286 : bouton commun du site — <Btn v="pri|sec|ghost|dan" size="sm|md" …> ; survol et désactivé via les classes e-btn (styles.css)
// v311 (revue, point 4) — briques communes. À utiliser dans tout nouveau code à la place des styles écrits sur place :
//  · hoverVars(fond, encre) + className "e-hov" / "e-hov-ink" : survol en CSS (plus de onMouseEnter / onMouseLeave pour une couleur) ;
//  · Pill : pastille d'état (fond pâle + texte foncé de la même teinte) — tons ok, warn, bad, info, accent, violet, neutral, muted, ou bg / ink ;
//  · Chip / chipStyle(on) : puce à cocher (filtres, choix multiples), aria-pressed ;
//  · Panel : cadre (carte 12 px, filet, titre + actions à droite).
export const hoverVars = (bg, ink) => ({ ...(bg ? { "--e-hov-bg": bg } : {}), ...(ink ? { "--e-hov-ink": ink } : {}) });
export const PILL_TONES = () => ({ ok: [T.emerald100, T.emerald600], warn: [T.amber100, T.amber600], bad: [T.red100, T.red600], info: [T.info100, T.info600],
  accent: [T.accentSoft || T.teal100, T.accentInk || T.teal600], violet: [T.violet100, T.violet600], neutral: [T.surfaceAlt, T.ink700], muted: [T.surface, T.ink500] });
// v724 (maquette v724-encre-ailleurs.html, point 2 validé) : une pastille de statut = un point de la couleur puis le mot (plus de pilule pleine) ;
// « bad » garde son rouge en 600 et un losange (second signe) ; neutral / muted (étiquettes, compteurs) et une pastille au fond imposé (style.background) restent en pilule.
// v794 (B1 validé : « le losange rouge pour le retard ne me convient pas ») : un retard = petite horloge rouge + mot ; un autre défaut = point rond
export const LateMark = ({ c, size = 12 }) => <span aria-hidden="true" style={{ display: "inline-flex", color: c || "currentColor", flexShrink: 0 }}><NavIcon name="clock" size={size} /></span>;
export const isLateWord = t => /retard|dépass|échu|en souffrance/i.test(String(t == null ? "" : t));
export function Pill({ tone = "neutral", bg, ink, size = "sm", children, style, title, className, emo }) { // v592 : emo={false} = sans émoji de statut
  const se = emo === false ? "" : statusEmo(children);
  const [b, i] = PILL_TONES()[tone] || PILL_TONES().neutral;
  if (!(tone === "neutral" || tone === "muted") && !(style && style.background)) { const bad = tone === "bad";
    return <span className={"e-pill e-pill-dot" + (className ? " " + className : "")} title={title} style={{ display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0, fontFamily: T.fontLabel || T.font, fontSize: FZ.xs, fontWeight: bad ? 600 : 500, lineHeight: size === "md" ? "22px" : "18px", color: bad ? (ink || i) : T.ink700, whiteSpace: "nowrap", ...style }}>{se ? <span aria-hidden="true">{se}</span> : (bad && isLateWord(children) ? <LateMark c={ink || i} /> : <i aria-hidden="true" style={{ width: 8, height: 8, flexShrink: 0, borderRadius: 999, background: ink || (bg && !ink ? bg : i) }} />)}{children}</span>; }
  return <span className={"e-pill" + (className ? " " + className : "")} title={title} style={{ display: "inline-flex", alignItems: "center", gap: 5, flexShrink: 0, fontFamily: T.fontLabel || T.font, fontSize: FZ.xs, fontWeight: 500, lineHeight: size === "md" ? "22px" : "18px", padding: size === "md" ? "0 10px" : "0 8px", borderRadius: 999, background: bg || b, color: ink || i, whiteSpace: "nowrap", ...style }}>{se ? <span aria-hidden="true">{se}</span> : null}{children}</span>;
}
// v723 (Encre) : puce sans contour ni fond au repos (texte gris) ; choisie = fond gris doux, texte encre en 600 ; survol = fond très pâle.
// v724 (point 1) : liste de choix d'un filtre écrite comme du texte — sans cadre, valeur en encre 600, chevron gris ; fond pâle au survol (.e-sel)
export const selInk = () => ({ appearance: "none", WebkitAppearance: "none", MozAppearance: "none", border: "none", borderRadius: 8, backgroundColor: "transparent",
  backgroundImage: "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='m6 9 6 6 6-6' fill='none' stroke='" + T.ink500 + "' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>") + "\")",
  backgroundRepeat: "no-repeat", backgroundPosition: "right 4px center", backgroundSize: "12px", padding: "0 20px 0 6px", minHeight: 30, fontFamily: T.font, fontSize: FZ.xs, fontWeight: 600, color: T.ink900, cursor: "pointer", maxWidth: 220, "--e-sel-hov": T.surface });
export const chipStyle = on => ({ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 28, padding: "2px 10px", borderRadius: 8, border: "1px solid transparent", background: on ? T.surfaceAlt : "transparent", color: on ? T.ink900 : T.ink500, fontFamily: T.font, fontSize: FZ.xs, fontWeight: on ? 600 : 500, cursor: "pointer", "--e-chip-hover": T.surface, "--e-chip-ink": T.ink900 });
// v723 : toggle = bascule (Week-ends, Par projet…) dessinée en interrupteur devant le libellé ; le libellé ne change pas de forme.
export function Chip({ on, onClick, children, count, style, title, disabled, toggle }) {
  if (toggle) return <button type="button" className="e-chip e-toggle" aria-pressed={!!on} onClick={onClick} title={title} disabled={disabled} style={{ ...chipStyle(false), padding: "2px 8px 2px 6px", gap: 8, color: on ? T.ink900 : T.ink500, "--e-sw-on": T.ink900, "--e-sw-off": T.ink300, "--e-sw-knob": T.card, ...style }}><span aria-hidden="true" className="e-sw" />{children}</button>;
  return <button type="button" className="e-chip" aria-pressed={!!on} onClick={onClick} title={title} disabled={disabled} style={{ ...chipStyle(on), ...style }}>{children}{count != null && <span style={{ fontWeight: 600, opacity: 0.75, fontVariantNumeric: "tabular-nums" }}>{count}</span>}</button>;
}
// v313 (revue, point 4 — lot 2) : tableau et filtres communs.
//  · tableTh({ num, align, sticky, bg }) / tableTd({ num, ink, h, wrap, dense }) : en-têtes 12 px gris en casse normale, sans bande de fond
//    (sauf collés en haut), lignes ≥ 36 px, filets 1 px, chiffres tabulaires alignés à droite (num) ;
//  · SortTh : en-tête triable (bouton, aria-sort, flèche) ; useSort(rows, getters, init) : tri prêt à l'emploi ;
//  · Segmented : choix exclusif court (2 à 4 valeurs) en piste ; ChipGroup : filtres en puces (un choix ou plusieurs, nombres).
export const tableTh = (o = {}) => ({ textAlign: o.num ? "right" : o.align || "left", fontFamily: T.font, fontSize: 12, fontWeight: 600, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line, whiteSpace: "nowrap", verticalAlign: "bottom",
  ...(o.sticky ? { position: "sticky", top: 0, zIndex: 1, background: o.bg || T.surface } : {}) });
export const tableTd = (o = {}) => ({ padding: o.dense ? "4px 8px" : "6px 8px", height: o.h || 36, boxSizing: "border-box", borderBottom: "1px solid " + T.line, fontSize: FZ.sm, color: o.ink || T.ink700,
  textAlign: o.num ? "right" : o.align || "left", fontVariantNumeric: "tabular-nums", verticalAlign: "middle", whiteSpace: o.wrap ? "normal" : "nowrap" });
export function useSort(rows, getters, init) {
  const [sort, setSortS] = React.useState(init || { col: null, dir: null });
  const sorted = React.useMemo(() => { const g = sort.col && getters[sort.col]; if (!g || !sort.dir) return rows;
    const k = sort.dir === "desc" ? -1 : 1; return [...rows].sort((a, b) => { const x = g(a), y = g(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "fr", { numeric: true })) * k; });
  }, [rows, sort, getters]);
  const setSort = col => setSortS(s => s.col !== col ? { col, dir: "asc" } : s.dir === "asc" ? { col, dir: "desc" } : { col: null, dir: null });
  return { sorted, sort, setSort };
}
export function SortTh({ label, col, sort, onSort, num, style, title }) {
  const on = sort && sort.col === col && sort.dir;
  return <th aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"} style={{ ...tableTh({ num }), ...style }}>
    <button type="button" onClick={() => onSort(col)} title={title || "Trier"} className="e-hov-ink" style={{ border: "none", background: "transparent", padding: 0, font: "inherit", color: on ? T.ink900 : "inherit", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, "--e-hov-ink": T.ink900 }}>
      {label}<span aria-hidden="true" style={{ fontSize: 12, opacity: on ? 1 : 0.45 }}>{on ? (sort.dir === "asc" ? "↑" : "↓") : "↕"}</span></button></th>;
}
// v723 (Encre) : plus de piste grise — des mots ; le choix est en encre (600) avec un point d'accent dessous (second signe que la couleur).
export function Segmented({ options, value, onChange, label, bare, size = "sm" }) {
  const items = options.map(([id, l]) => { const on = value === id; return <button key={id} type="button" aria-pressed={on} onClick={() => onChange(id)} className="e-hov-ink e-seg"
    style={{ position: "relative", border: "none", borderRadius: 8, minHeight: size === "md" ? 32 : 30, padding: "0 6px", fontSize: FZ.xs, fontWeight: on ? 600 : 500, cursor: "pointer", fontFamily: T.font, background: "transparent", color: on ? T.ink900 : T.ink500, "--e-hov-ink": T.ink900 }}>{l}{on && <span aria-hidden="true" style={{ position: "absolute", left: "50%", bottom: 1, width: 5, height: 5, marginLeft: -2.5, borderRadius: 999, background: T.accentInk || T.ink900 }} />}</button>; });
  if (bare) return <>{items}</>;
  return <div role="group" aria-label={label} style={{ display: "inline-flex", gap: 6, marginRight: 4 }}>{items}</div>;
}
export function ChipGroup({ options, value, onChange, label, multi }) {
  const isOn = id => multi ? (value || []).includes(id) : value === id;
  const flip = id => multi ? onChange(isOn(id) ? value.filter(x => x !== id) : [...(value || []), id]) : onChange(id);
  return <div role="group" aria-label={label} style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
    {options.map(([id, l, count]) => <Chip key={id} on={isOn(id)} onClick={() => flip(id)} count={count}>{l}</Chip>)}
  </div>;
}

// v496 : soft = carte douce de l'accueil (rayon 20, ombre légère, sans contour) ; icon = icône ronde devant le titre
export function Panel({ title, right, children, pad = 14, style, id, as: Tag = "section", level = 3, soft, icon }) { // v348 : level = niveau du titre (2 sous le h1 d'une page)
  const H = "h" + level, p = soft && pad === 14 ? "18px 20px" : pad;
  return <Tag id={id} aria-label={typeof title === "string" ? title : undefined} style={{ background: T.card, ...(soft ? { boxShadow: T.shadowCard, borderRadius: 20 } : { border: "1px solid " + T.line, borderRadius: 12 }), padding: p, display: "flex", flexDirection: "column", gap: 10, minWidth: 0, ...style }}>
    {(title || right) && <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", ...(soft && !pad ? { padding: "16px 20px 4px" } : {}) }}>{icon && <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: 999, background: T.ink900, color: T.card, display: "grid", placeItems: "center", flexShrink: 0 }}><NavIcon name={icon} size={16} /></span>}{title && <H style={{ margin: 0, fontFamily: T.font, fontSize: FZ.md, fontWeight: 600, color: T.ink900, flex: 1, minWidth: 0 }}>{title}</H>}{right}</div>}
    {children}
  </Tag>;
}

// v310 (revue, point 4 « les pages ne partagent pas leurs briques ») : le même lien « Ouvrir dans … » partout où une page renvoie vers une autre
// (fiche d'un PJ → Tests, Turbines, Achats…). Bouton secondaire, petite taille, flèche à droite.
export function OpenIn({ label, onClick, style }) {
  return <Btn v="sec" size="sm" onClick={onClick} style={{ alignSelf: "flex-start", gap: 6, ...style }}>{label}<NavIcon name="arrow" size={14} /></Btn>;
}

// v458 (demandé : « tu dois y toucher » — onglets, tuiles et ruban de la fiche d'un PJ) : cinq briques de plus, sur la planche.
//  · Tabs : onglets soulignés (role tablist). tabs = [{ id, label, badge?, warn?, icon? }] ; fill = onglets de largeur égale
// v716 (audit A4, maquette v716 validée) : un seul trait sous l'onglet choisi, qui glisse d'un onglet à l'autre (200 ms, transform seul,
// immobile si « réduire les animations ») ; au premier affichage il est posé sans mouvement.
// v839 (lot 3 du téléphone, maquette validée) : une barre d'onglets plus large que l'écran se fond au bord qui continue
// (data-ov, styles .e-tabs) et ramène l'onglet ouvert au milieu ; commun à Tabs et PlanSwitch. Renvoie de quoi se détacher.
export function trackTabs(el, animate) {
  const edges = () => { const s = el.scrollWidth - el.clientWidth; el.dataset.ov = s <= 1 ? "" : (el.scrollLeft > 2 ? "l" : "") + (el.scrollLeft < s - 2 ? "r" : ""); };
  const b = el.querySelector("[role=tab][aria-selected=true]");
  if (b && el.scrollWidth > el.clientWidth + 1) {
    const x = Math.max(0, b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2);
    const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (Math.abs(el.scrollLeft - x) > 4) { if (el.scrollTo) el.scrollTo({ left: x, behavior: animate && !calm ? "smooth" : "auto" }); else el.scrollLeft = x; }
  }
  edges(); el.addEventListener("scroll", edges, { passive: true });
  const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(edges); if (ro) ro.observe(el);
  return () => { el.removeEventListener("scroll", edges); if (ro) ro.disconnect(); };
}
export function Tabs({ tabs, value, onChange, label, fill, style }) {
  const box = React.useRef(null), [ind, setInd] = useState(null), moved = React.useRef(false);
  React.useLayoutEffect(() => {
    const el = box.current; if (!el) return undefined;
    const place = () => { const b = el.querySelector("[role=tab][aria-selected=true]");
      setInd(p => { const n = b ? { x: b.offsetLeft, w: b.offsetWidth } : null; if (p && n && p.x === n.x && p.w === n.w) return p; if (p) moved.current = true; return n; }); };
    place();
    const off = trackTabs(el, moved.current); // v839 : fondu au bord, onglet ouvert au milieu
    if (typeof ResizeObserver === "undefined") return off;
    const ro = new ResizeObserver(place); ro.observe(el); Array.from(el.children).forEach(c => ro.observe(c));
    return () => { ro.disconnect(); off(); };
  }, [value, tabs.length]);
  return <div ref={box} role="tablist" aria-label={label} className="e-tabs" style={{ position: "relative", display: "flex", gap: fill ? 0 : 18, borderBottom: "1px solid " + T.line, overflowX: "auto", overflowY: "hidden", ...style }}>
    {ind && <span aria-hidden="true" className="e-tab-ind" style={{ position: "absolute", left: 0, bottom: 0, width: 1, height: 2, background: T.ink900, transformOrigin: "left", pointerEvents: "none", transform: "translateX(" + ind.x + "px) scaleX(" + ind.w + ")", transition: moved.current ? "transform .2s var(--e-ease, ease-out)" : "none" }} />}
    {tabs.map(t => { const on = value === t.id; return <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => onChange(t.id)} className="e-hov-ink"
      style={{ border: "none", background: "transparent", padding: fill ? "8px 6px" : "8px 0", minHeight: 36, cursor: "pointer", fontFamily: T.font, fontSize: FZ.sm, fontWeight: on ? 600 : 500, color: on ? T.ink900 : T.ink500, borderBottom: "2px solid transparent", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, flex: fill ? 1 : "none", flexShrink: 0, whiteSpace: "nowrap", "--e-hov-ink": T.ink900 }}>
      {t.icon && <NavIcon name={t.icon} size={14} />}{t.label}{t.badge != null && t.badge !== "" && t.badge !== 0 && <span style={{ fontSize: 12, fontWeight: 500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", color: t.warn ? T.red600 : T.ink500 }}>{t.badge}</span>}</button>; })}
  </div>;
}
//  · tileBtn : carte cliquable (tuile). soft = fond discret sans filet (citation, rappel)
export const tileBtn = (o = {}) => ({ textAlign: "left", border: o.soft ? "none" : "1px solid " + T.line, borderRadius: 12, background: o.soft ? T.surface : T.card, padding: "10px 12px", cursor: "pointer", fontFamily: T.font, fontSize: FZ.sm, color: T.ink900, display: "flex", flexDirection: "column", gap: 4, minWidth: 0, width: o.full ? "100%" : undefined, boxSizing: "border-box" });
//  · linkBtn : lien discret dans un texte (« Modifier », « Voir tout »)
// v723 (Encre) : texte encre souligné d'un trait gris clair, plus de « › » ni de bleu
// v771 / v773 : un mode d'emploi se replie dans « Comment faire ? », jamais en phrase sous une vue
export function HowTo({ children, label = "Comment faire ?" }) {
  return <details className="e-howto" style={{ fontSize: 12, color: T.ink500 }}><summary style={{ ...linkBtn(), fontSize: 12, cursor: "pointer", listStyle: "none", display: "inline-flex", minHeight: 24, alignItems: "center" }}>{label}</summary><div style={{ marginTop: 6, maxWidth: "80ch", lineHeight: 1.5 }}>{children}</div></details>;
}
export const linkBtn = () => ({ border: "none", background: "transparent", color: T.ink700, fontFamily: T.font, fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", minHeight: 24, minWidth: 24, padding: 0, textDecoration: "underline", textDecorationColor: T.ink300, textUnderlineOffset: 4, textDecorationThickness: 1 });
//  · iconBtn(size, soft) : le style seul, pour un bouton d'icône déjà écrit (croix de suppression dans une ligne)
export const iconBtn = (size = 34, soft) => ({ border: "none", background: soft ? T.surface : "transparent", color: T.ink500, borderRadius: 8, width: size, height: size, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, padding: 0 });
//  · IconBtn : bouton d'une seule icône, toujours nommé (aria-label). size = côté en px (34 par défaut, 28 dans une ligne dense)
export function IconBtn({ icon, label, title, onClick, size = 34, soft, style, ...rest }) {
  return <button type="button" onClick={onClick} aria-label={label} title={title || label} className="e-hov e-hov-ink" {...rest} style={{ ...iconBtn(size, soft), "--e-hov-bg": T.surface, "--e-hov-ink": T.ink900, ...style }}><NavIcon name={icon} size={size >= 34 ? 14 : 13} /></button>;
}
//  · StepRibbon : ruban d'étapes (une barre par étape, la courante à la couleur donnée). steps = [{ id, label, flex? }] ; cur = rang de
//    l'étape en cours ; allDone = tout est fait ; focus / onFocus = étape détaillée dessous (facultatif)
export function StepRibbon({ steps, cur, allDone, focus, onFocus, color, doneColor, label }) {
  return <ol aria-label={label} style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", gap: 3 }}>
    {steps.map((s, i) => { const done = allDone || i < cur, isCur = !allDone && i === cur, on = focus === s.id;
      const body = <><span aria-hidden="true" style={{ display: "block", height: 10, borderRadius: 4, background: isCur ? color : done ? (doneColor || T.emerald100) : T.surfaceAlt, boxShadow: on ? "0 0 0 2px " + T.ink900 : "none" }} />
        <span style={{ display: "block", marginTop: 3, fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: isCur || on ? 500 : 400, color: isCur || on ? T.ink900 : T.ink500 }}>{done ? "✓ " : ""}{s.label}</span></>;
      return <li key={s.id} style={{ flex: s.flex || 2, minWidth: 0 }}>{onFocus
        ? <button type="button" onClick={() => onFocus(s.id)} aria-pressed={on} aria-current={isCur ? "step" : undefined} title={"Voir les sous-étapes · " + s.label} style={{ width: "100%", border: "none", background: "transparent", padding: "0 0 2px", cursor: "pointer", textAlign: "left", fontFamily: T.font, minWidth: 0, minHeight: 24, verticalAlign: "top" }}>{body}</button>
        : <div aria-current={isCur ? "step" : undefined}>{body}</div>}</li>; })}
  </ol>;
}

// v723 : arrow = flèche dans une case à droite (action principale qui ouvre une autre vue), elle glisse de 2 px au survol
export function Btn({ v = "sec", size = "md", style, className, type = "button", arrow, children, ...rest }) {
  return <button type={type} className={"e-btn e-btn-" + v + (className ? " " + className : "")} style={{ ...btn(v, size), ...(arrow ? { paddingRight: 6, gap: 10 } : {}), ...style }} {...rest}>{children}{arrow && <span aria-hidden="true" className="e-btn-ar"><NavIcon name="arrow" size={14} /></span>}</button>;
}
