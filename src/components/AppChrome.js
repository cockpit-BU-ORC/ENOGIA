// v260 : sorti de App.js — bandeau de la version bêta et identité du compte connecté (en-tête).
import React, { useState, useEffect } from "react";
import { doc, getDoc, setDoc, getDocs, collection, deleteDoc, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import { T, FZ, inkOn } from "../theme";
import { BETA_DOCS } from "../appDocs";
import { betaCopyPlan, fallbackIds, orcCopyPlan, stripMedia, orcCopyColls } from "../betaCopy";
import { ORC_COLLS, orcCollName } from "../prodOrcSafe";
import { NavIcon } from "./SharedUI";
import { askConfirm } from "../confirm";
import { OfflineLoginSetup } from "./OfflineLoginSetup"; // v869 : connexion sans internet
import { enrolledFor } from "../offlineLogin";

// Bandeau de la version bêta + copie « production → bêta » (écrase les données de la bêta, jamais celles de la production).
export function BetaBanner({canCopy}){
  const [st,setSt]=useState("");
  const copy=async()=>{
    if(!(await askConfirm({title:"Copier la production vers la bêta ?",message:"Les données actuelles de la bêta seront remplacées, sans les photos. La production n'est pas modifiée.",confirmLabel:"Remplacer la bêta",danger:true})))return;
    setSt("Copie en cours…");let n=0;
    try{
      // v431 : on part de la liste réelle des documents (voir betaCopy.js) ; si elle ne peut pas être lue, repli sur la liste connue
      let data=null,plan,viaList=true;
      try{const all=await getDocs(collection(db,"planning"));data={};all.forEach(d=>{data[d.id]=d.data();});plan=betaCopyPlan(Object.keys(data));}
      catch(e){console.warn("liste des documents illisible, copie de la liste connue :",e&&e.message);let rows=[];try{const c=await getDoc(doc(db,"planning","current"));rows=(c.exists()&&c.data().rows)||[];}catch(_){}plan={copy:fallbackIds(BETA_DOCS,rows),remove:[]};viaList=false;}
      const fails=[];
      const done=await Promise.all(plan.copy.map(async name=>{try{
        let d=data?data[name]:null;if(!data){const snap=await getDoc(doc(db,"planning",name));if(!snap.exists())return 0;d=snap.data();}
        await setDoc(doc(db,"planning","beta_"+name),stripMedia(name,d));return 1;
      }catch(e){console.error(name,e);fails.push(name);return 0;}}));
      n=done.reduce((x,y)=>x+y,0);
      let rm=0;await Promise.all(plan.remove.map(async id=>{try{await deleteDoc(doc(db,"planning",id));rm++;}catch(e){console.warn("non retiré de la bêta :",id,e&&e.message);}}));
      // v598 : Production ORC (collections orc_*), par lots de 400 écritures
      let orcN=0;const orcFails=[];
      for(const c of orcCopyColls(ORC_COLLS)){try{
        setSt("Copie en cours… Production ORC ("+c+")");
        const src=await getDocs(collection(db,orcCollName(c))),dst=await getDocs(collection(db,orcCollName(c,"beta_")));
        const docs={};src.forEach(d=>{docs[d.id]=d.data();});
        const op=orcCopyPlan(Object.keys(docs),dst.docs.map(d=>d.id));
        // lots de 400 écritures au plus et d'environ 6 Mo (les morceaux de modèles 3D sont lourds ; Firestore refuse un lot de plus de 10 Mo)
        const ops=[...op.copy.map(id=>[JSON.stringify(docs[id]).length,b=>b.set(doc(db,orcCollName(c,"beta_"),id),docs[id])]),...op.remove.map(id=>[100,b=>b.delete(doc(db,orcCollName(c,"beta_"),id))])];
        let lot=[],sz=0;const flush=async()=>{if(!lot.length)return;const b=writeBatch(db);lot.forEach(f=>f(b));await b.commit();lot=[];sz=0;};
        for(const [w,f] of ops){if(lot.length>=400||(lot.length&&sz+w>6e6))await flush();lot.push(f);sz+=w;}await flush();
        orcN+=op.copy.length;
      }catch(e){console.error("orc_"+c,e);orcFails.push("orc_"+c);}}
      const allFails=[...fails,...orcFails];
      if(allFails.length){setSt("⚠ "+n+" documents copiés, "+allFails.length+" en échec : "+allFails.slice(0,6).join(", ")+(allFails.length>6?"…":""));return;}
      setSt("✓ "+n+" documents copiés depuis la production (sans les photos)"+(orcN?" · Production ORC : "+orcN+" éléments":"")+(viaList?"":" (liste de secours : la liste complète des documents n'a pas pu être lue)")+(rm?" · "+rm+" ancien"+(rm>1?"s":"")+" retiré"+(rm>1?"s":"")+" de la bêta":""));
      setTimeout(()=>setSt(""),8000);return;
    }catch(e){console.error(e);setSt("Échec de la copie : "+e.message);}
    setTimeout(()=>setSt(""),8000);
  };
  return(<div style={{flexShrink:0,display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",padding:"6px 28px",background:T.amber600,color:inkOn(T.amber600),fontSize:FZ.sm,fontWeight:600,fontFamily:T.font}}>
    <span style={{letterSpacing:".08em"}}>VERSION BÊTA</span>
    <span style={{fontWeight:500,opacity:.95}}>Données de test séparées : rien de ce que vous faites ici n'affecte la production.</span>
    {canCopy&&<button onClick={copy} style={{marginLeft:"auto",padding:"4px 12px",borderRadius:8,border:"1px solid rgba(255,255,255,.7)",background:"rgba(255,255,255,.15)",color:T.onFill,fontWeight:500,fontSize:FZ.xs,cursor:"pointer",fontFamily:T.font}}>Copier la production vers la bêta</button>}
    {st&&<span style={{fontWeight:600}}>{st}</span>}
  </div>);
}


// ── Identité de l'utilisateur connecté, en haut de l'appli : on voit tout de suite
// sous quel compte on est, avec un accès direct à la déconnexion. ──
export function UserChip({user,onSignOut,role}){
  const [open,setOpen]=useState(false);
  const [offSet,setOffSet]=useState(false);
  const ref=React.useRef(null);
  useEffect(()=>{
    const onClick=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false);};
    document.addEventListener("mousedown",onClick);
    return ()=>document.removeEventListener("mousedown",onClick);
  },[]);
  const name=user.displayName||user.email;
  const initial=(name||"?").trim().charAt(0).toUpperCase();
  return(<div ref={ref} style={{position:"relative"}}>
    {offSet&&<OfflineLoginSetup user={user} onClose={()=>setOffSet(false)}/>}
    <button onClick={()=>setOpen(o=>!o)} aria-haspopup="menu" aria-expanded={open} style={{display:"flex",alignItems:"center",gap:8,background:T.surfaceAlt,border:"none",borderRadius:999,padding:"4px 12px 4px 6px",cursor:"pointer",color:T.ink900}}>
      <span style={{width:26,height:26,borderRadius:"50%",background:T.teal500,color:inkOn(T.teal500),display:"flex",alignItems:"center",justifyContent:"center",fontSize:FZ.sm,fontWeight:600,flexShrink:0}}>{initial}</span>
      <span className="enogia-user-name" style={{fontSize:FZ.sm,fontWeight:600,maxWidth:160,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",color:T.ink900}}>{name}</span>
    </button>
    {open&&<div style={{position:"absolute",top:"calc(100% + 8px)",right:0,background:T.card,borderRadius:12,boxShadow:T.shadowLg,padding:8,minWidth:200,zIndex:50}}>
      <div style={{padding:"6px 8px 8px",borderBottom:"1px solid "+T.line,marginBottom:6}}>
        <div style={{fontSize:FZ.sm,fontWeight:600,color:T.ink900,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{name}</div>
        <div style={{fontSize:FZ.xs,color:T.ink500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{user.email}</div>
        {role&&<div style={{marginTop:4,display:"inline-block",fontSize:FZ.xs,fontWeight:500,color:role==="Super admin"?T.onFill:T.teal600,background:role==="Super admin"?T.teal500:T.teal100,borderRadius:999,padding:"1px 8px"}}>{role}</div>}
      </div>
      <button type="button" onClick={()=>{setOpen(false);setOffSet(true);}} aria-haspopup="dialog" style={{width:"100%",display:"flex",alignItems:"center",gap:8,background:"none",border:"none",borderRadius:8,padding:"8px 8px",fontSize:FZ.sm,fontWeight:500,color:T.ink900,cursor:"pointer",textAlign:"left"}} className="e-hov"><NavIcon name="wifiOff" size={16}/>Connexion sans internet{enrolledFor(user.uid)?<span style={{marginLeft:"auto",fontSize:FZ.xs,color:T.ink500,fontWeight:500}}>activée</span>:null}</button>
      <button onClick={onSignOut} style={{width:"100%",display:"flex",alignItems:"center",gap:8,background:"none",border:"none",borderRadius:8,padding:"8px 8px",fontSize:FZ.sm,fontWeight:600,color:T.red500,cursor:"pointer",textAlign:"left"}}><NavIcon name="logout" size={15}/>Se déconnecter</button>
    </div>}
  </div>);
}

