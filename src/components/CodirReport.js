import React, { useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { T } from "../theme";
import { getPjMeta, SerieTag, CountryFlag, ETAT_META, today } from "../pjMeta";
import { diffDays } from "../parsers";
import { Chip, Btn, IconBtn, Segmented } from "./SharedUI";
import { dateWords } from "../dateWords";
import { payPct, montantOf, fmtEur, itemsOf, sortedItems } from "../pjProgress";
import { FEUX, feuxOf, worstFeu } from "./Feux";
import { penaltyCalc, pjBase } from "../penalties";

// ── Rapport CODIR : page de garde, synthèse du portefeuille, puis une page éditoriale par PJ ────────────────
// Exporté en PDF par l'impression du navigateur (texte vectoriel, rien n'est envoyé ailleurs). Le papier est
// toujours clair, quel que soit le thème de l'appli. Les commentaires PRIVÉS ne sortent jamais dans le rapport.
// Direction artistique (v146.13) : gabarit ENOGIA « Template_slide » — bandeau photo avec plume et titre blanc, couleurs 004659 / 27A99E / E6F3F2,
// page de garde et page de contact à fond forêt ; Roboto pour le texte (police de l'appli), peu de cadres, feux à halo.
const RPT=f=>process.env.PUBLIC_URL+"/report/"+f;
const F_DISPLAY="'Roboto',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";
const F_BODY=F_DISPLAY;
const C={ink:"#1F2A30",ink2:"#404040",mute:"#5F6B73",faint:"#68757D",hair:"#CFE3E1",wash:"#F1F8F7",navy:"#004659",navy2:"#0B5C73",navy3:"#2F7A8C",brass:"#1E8F85",accent:"#27A99E",pale:"#E6F3F2",orange:"#F1963B",red:"#D64541",amber:"#E3A008",green:"#2A9D6F"};
// v290 : couleurs de TEXTE (les couleurs de la marque, en texte, tombaient sous 4,5:1 : vert 3,4, ambre 2,3, bleu-vert 4,0)
const TX={red:"#B3322E",green:"#1D7350",amber:"#8A5A00",yellow:"#8A5A00",brass:"#146B63"};
const MONTHS=["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];
const PAGE_W=1123;                       // 297 mm à 96 dpi — sert au calcul de l'échelle de l'aperçu
const FIRST_ROWS=9,NEXT_ROWS=18;         // v550 : lignes (projets) du tableau de synthèse : 1re page / suivantes

const dOf=v=>v?new Date(v):null;
const fd=d=>d?d.getDate()+" "+MONTHS[d.getMonth()]+" "+d.getFullYear():"—";
const fdm=d=>d?d.getDate()+" "+MONTHS[d.getMonth()]:"—";
const plural=(n,a,b)=>n>1?b:a;
// Pénalités d'une fiche, prêtes à afficher : { txt, color, sub, amount } (amount = montant compté dans les totaux)
function penView(pen){
  if(pen&&pen.status==="inactive")return{txt:"non activées",color:C.faint,sub:"par le client",amount:0};
  if(!pen||pen.status==="off")return{txt:"—",color:C.faint,sub:"non paramétrées",amount:0};
  if(pen.status==="incomplete")return{txt:"à compléter",color:C.amber,sub:pen.missing.slice(0,2).join(", "),amount:0};
  const late=pen.lateDays>0;
  return{txt:pen.amount>0?fmtEur(pen.amount):"0 €",color:pen.amount>0?C.red:late?C.amber:C.green,
    sub:pen.amount>0?pen.lateDays+" j de retard · "+(pen.provisional?"à ce jour":"prévision")+(pen.capped?" · plafond":""):late?pen.lateDays+" j (franchise)":"dans les temps",amount:pen.amount||0};
}


// ── Données d'un PJ pour le rapport ───────────────────────────────────────────────────────────────────────────
function pjInfo(r,{initialByPj,comments,delays,progress}){
  const meta=getPjMeta(r.pj,r);
  const feux=feuxOf(meta);
  const ini=initialByPj[r.pj]||null;
  const dl=[...(delays?.[r.pj]||[])];
  const byType={};dl.forEach(d=>{byType[d.type]=(byType[d.type]||0)+(d.days||0);});
  const types=Object.entries(byType).sort((a,b)=>b[1]-a[1]);
  const cm=(comments?.[r.pj]||[]).filter(c=>!c.private).sort((a,b)=>new Date(b.date)-new Date(a.date));
  const pv=progress&&progress[r.pj]!=null?progress[r.pj]:r.etat==="SHIPPED"?100:0;
  const dep=dOf(r.depart),tf=meta.contratTFin?dOf(meta.contratTFin):null,t0=meta.contratT0?dOf(meta.contratT0):null;
  const drift=ini&&ini.depart&&dep?diffDays(dOf(ini.depart),dep):null;
  const ecart=tf&&dep?diffDays(tf,dep):null;
  const notes=meta.notes||{};
  const pen=penView(penaltyCalc(meta,r.depart,today));
  return{pen,r,meta,feux,notes,ini,types,totalDelay:dl.reduce((a,d)=>a+(d.days||0),0),nDelays:dl.length,comments:cm,pv,dep,tf,t0,drift,ecart,worst:worstFeu(feux)};
}
const severity=i=>{const v=Object.values(i.feux);return v.filter(l=>l==="red").length*100+v.filter(l=>l==="yellow").length*10+(i.ecart>0?5:0);};

// ── Cadre de page ────────────────────────────────────────────────────────────────────────────────────────────
const Page=({children,bg})=><div className="codir-page" style={{width:"297mm",height:"210mm",background:bg||"#fff",display:"flex",flexDirection:"column",overflow:"hidden",boxSizing:"border-box",fontFamily:F_BODY,color:C.ink,margin:"0 auto 18px",boxShadow:"0 2px 14px rgba(15,25,50,.18)",position:"relative"}}>{children}</div>;

// ── Page de garde ────────────────────────────────────────────────────────────────────────────────────────────
function CoverPage({label,all,page,total}){
  const risk=all.filter(i=>i.worst==="red").length,watch=all.filter(i=>i.worst==="yellow").length,soon=all.filter(i=>i.dep&&diffDays(today,i.dep)>=0&&diffDays(today,i.dep)<=30).length;
  const st=(v,l)=><div><div style={{fontFamily:F_DISPLAY,fontSize:36,fontWeight:500,color:"#fff",lineHeight:1}}>{v}</div><div style={{fontSize:9.5,fontWeight:600,color:"rgba(255,255,255,.6)",marginTop:8}}>{l}</div></div>;
  const Badges=()=><div style={{position:"absolute",right:"14mm",bottom:"9mm",display:"flex",alignItems:"center",gap:"3mm"}}><img src={RPT("badge-coq.png")} alt="" style={{height:"11mm"}}/><img src={RPT("badge-bpi.png")} alt="" style={{height:"12mm"}}/><img src={RPT("badge-aleno.png")} alt="" style={{height:"11mm"}}/></div>;
  return(<Page bg="#05323F">
    <div style={{position:"absolute",inset:0,background:"#05323F url("+RPT("cover-bg.jpg")+") center/cover no-repeat"}}/>
    <img src={RPT("wave.png")} alt="" style={{position:"absolute",left:0,top:"68mm",width:"100%",height:"92mm"}}/>
    <div style={{position:"relative",flex:1,display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center",color:"#fff"}}>
      <div style={{marginTop:"28mm",fontSize:11,fontWeight:600,color:"#BFE6E2"}}>Revue de portefeuille · BU ORC</div>
      <div style={{fontFamily:F_DISPLAY,fontSize:60,fontWeight:600,lineHeight:1.05,marginTop:10,letterSpacing:"-.01em"}}>Comité de Direction</div>
      <div style={{fontSize:24,fontWeight:600,marginTop:12}}>{label.replace(/^CODIR du /,"")}</div>
      <div style={{display:"flex",gap:"14mm",marginTop:"11mm",padding:"4mm 10mm",borderRadius:12,background:"rgba(0,40,52,.55)"}}>
        {st(all.length,plural(all.length,"Projet suivi","Projets suivis"))}{st(risk,"À risque")}{st(watch,"En vigilance")}{st(soon,"Départs sous 30 j")}
      </div>
      <img src={RPT("logo.png")} alt="ENOGIA" style={{position:"absolute",left:"50%",bottom:"24mm",transform:"translateX(-50%)",height:"22mm",width:"auto"}}/>
      <div style={{position:"absolute",left:0,right:0,bottom:"11mm",fontSize:14,fontStyle:"italic"}}>Micro-turbomachinery for a more sustainable world</div>
    </div>
    <Badges/>
  </Page>);
}

// ── Page de contact (dernière page, gabarit « contact ») ──────────────────────────────────────────────────────
function ContactPage(){
  const L=(t,o={})=><div style={{fontSize:14,lineHeight:"9mm",...o}}>{t}</div>;
  return(<Page bg="#05323F">
    <div style={{position:"absolute",inset:0,background:"#05323F url("+RPT("cover-bg.jpg")+") center/cover no-repeat"}}/>
    <div style={{position:"relative",flex:1,display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center",color:"#fff",paddingTop:"42mm"}}>
      <img src={RPT("logo.png")} alt="ENOGIA" style={{height:"26mm",width:"auto",marginBottom:"12mm"}}/>
      {L("Gabriel VINCENT / Head of Operations & Projects",{fontWeight:600})}
      {L("gabriel.vincent@enogia.com",{fontStyle:"italic"})}
      {L("+33 7 67 84 14 90")}
      <div style={{height:"6mm"}}/>
      {L("43, avenue de Boisbaudran, 13015 Marseille, France")}
      {L("+33(0)4 84 25 60 17 - info@enogia.com")}
      {L("www.enogia.com",{color:C.accent})}
    </div>
    <div style={{position:"absolute",right:"14mm",bottom:"9mm",display:"flex",alignItems:"center",gap:"3mm"}}><img src={RPT("badge-coq.png")} alt="" style={{height:"11mm"}}/><img src={RPT("badge-bpi.png")} alt="" style={{height:"12mm"}}/><img src={RPT("badge-aleno.png")} alt="" style={{height:"11mm"}}/></div>
  </Page>);
}


// ── Page d'un PJ : une phrase, puis où en est-on · ce qui coince · ce qu'on fait, et le contrat sur une ligne ──
function pjSentence(i){
  const r=i.r,em=ETAT_META[r.etat]||ETAT_META["NOT ORDERED"];
  if(r.etat==="SHIPPED")return <>Expédiée{i.dep?<> le <b style={{color:C.navy}}>{fd(i.dep)}</b></>:null}{i.ecart>0?<>, <span style={{color:TX.red,fontWeight:600}}>{i.ecart} j après la MaD ORC contractuelle</span></>:null}.</>;
  return(<>{em.label}{i.dep?<>, départ le <b style={{color:C.navy}}>{fd(i.dep)}</b></>:null}
    {i.drift>0?<>, <span style={{color:TX.red,fontWeight:600}}>{i.drift} jours après le planning initial</span></>:i.drift<0?<>, <span style={{color:TX.green,fontWeight:600}}>{-i.drift} jours d'avance sur le planning initial</span></>:null}
    {i.ecart>0?<> et après la MaD ORC contractuelle (+{i.ecart} j)</>:null}.
    {i.types[0]?<> Cause principale : {i.types[0][0].toLowerCase()} ({i.types[0][1]} j).</>:null}
    {i.types[1]?<> Puis : {i.types[1][0].toLowerCase()} ({i.types[1][1]} j).</>:null}</>);
}

// ── v550 (maquette v545-rapports.html validée : « code les 2 pages » ; « une page par projet (multi-ORC compris), pdf de qualité premium CODIR
// entreprise industrielle ») : papier blanc, encre bleu nuit, une seule couleur de signal (orange) pour ce qui demande une décision ;
// la synthèse liste les PROJETS (une ligne par projet, machines comptées), chaque projet a UNE page avec une ligne par machine.
const Q = { ink: "#0E1726", ink2: "#3A4658", mute: "#6B7686", hair: "#E3E6EB", navy: "#0B2545", sig: "#FF6B2C", sig1: "#FFF1E9", sigT: "#B4441A", gold: "#FFC14D",
  red: "#D7263D", red1: "#FCE7EA", amb: "#E8A317", amb1: "#FDF3DC", ambT: "#8A5A00", grn: "#1F8A5B", grn1: "#E2F3EA" };
const QF = "'Funnel Display','Segoe UI',sans-serif", QB = "Satoshi,'Segoe UI',sans-serif";
const LVC = { red: [Q.red1, Q.red], yellow: [Q.amb1, Q.ambT], green: [Q.grn1, Q.grn] };
const VERD = { red: "À risque", yellow: "Vigilance", green: "Dans les temps" };
const worstOf = lv => (lv.includes("red") ? "red" : lv.includes("yellow") ? "yellow" : lv.includes("green") ? "green" : null);
// un projet = les machines qui partagent la base du PJ (PJ461-1…-5) ; une machine seule est son propre projet
function projectsOf(chosen, all) {
  const m = new Map();
  chosen.forEach(i => { const b = pjBase(i.r.pj); if (!m.has(b)) m.set(b, { base: b, items: all.filter(x => pjBase(x.r.pj) === b) }); });
  return [...m.values()].map(p => { const its = p.items.length ? p.items : chosen.filter(x => pjBase(x.r.pj) === p.base), lead = its[0];
    const deps = its.map(x => x.dep).filter(Boolean).sort((a, b) => b - a), drifts = its.map(x => x.drift).filter(x => x != null), ecarts = its.map(x => x.ecart).filter(x => x != null);
    const mt = its.reduce((t, x) => t + (montantOf(x.meta) || 0), 0), enc = its.reduce((t, x) => t + (montantOf(x.meta) || 0) * (payPct(x.meta, x.r.pj) || 0) / 100, 0);
    return { ...p, items: its, lead, worst: worstOf(its.map(x => x.worst).filter(Boolean)), dep: deps[0] || null, drift: drifts.length ? Math.max(...drifts) : null, ecart: ecarts.length ? Math.max(...ecarts) : null,
      pv: Math.round(its.reduce((t, x) => t + (x.pv || 0), 0) / Math.max(1, its.length)), mt, enc, feux: Object.fromEntries(FEUX.map(([k]) => [k, worstOf(its.map(x => x.feux[k]).filter(Boolean))])) };
  }).sort((a, b) => ({ red: 0, yellow: 1, green: 2 }[a.worst] ?? 3) - ({ red: 0, yellow: 1, green: 2 }[b.worst] ?? 3) || Math.max(b.ecart || 0, b.drift || 0) - Math.max(a.ecart || 0, a.drift || 0));
}
const Dot = ({ lv, s = 10 }) => <span style={{ display: "inline-block", width: s, height: s, borderRadius: "50%", background: lv ? LVC[lv][1] : Q.hair, verticalAlign: "middle" }} />;
const Big = ({ l, v, sub, c }) => <div style={{ minWidth: 0 }}><div style={{ fontSize: 10.5, color: Q.mute }}>{l}</div><div style={{ fontFamily: QF, fontSize: 30, fontWeight: 600, color: c || Q.ink, lineHeight: 1.1, letterSpacing: "-.02em", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{v}</div>{sub && <div style={{ fontSize: 10.5, color: Q.mute }}>{sub}</div>}</div>;
const PageFoot = ({ left, page, total }) => <div style={{ flexShrink: 0, display: "flex", justifyContent: "space-between", padding: "3mm 12mm 4mm", borderTop: "1px solid " + Q.hair, fontSize: 9.5, color: Q.mute }}><span>{left}</span><span>ENOGIA · document interne · {page} / {total}</span></div>;
const decOf = p => { const d = p.items.map(x => x.meta.decision).find(d => d && d.t); return d || null; };

function SummaryPage2({ projects, label, page, total, decEdits, onDecEdit, chunk, first }) {
  const machines = projects.reduce((t, p) => t + p.items.length, 0), risk = projects.filter(p => p.worst === "red").length;
  const soon = projects.flatMap(p => p.items).filter(i => i.dep && diffDays(today, i.dep) >= 0 && diffDays(today, i.dep) <= 30), soonOk = soon.filter(i => !((i.drift || 0) > 0 || (i.ecart || 0) > 0)).length;
  const mt = projects.reduce((t, p) => t + p.mt, 0), enc = projects.reduce((t, p) => t + p.enc, 0);
  const dec = first ? projects.map(p => ({ p, d: decOf(p) })).filter(x => x.d).slice(0, 4) : [];
  return (<Page>
    <div style={{ flex: 1, minHeight: 0, padding: "10mm 12mm 0", display: "flex", flexDirection: "column", gap: "6mm", fontFamily: QB, color: Q.ink }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 16, borderBottom: "2px solid " + Q.ink, paddingBottom: "3mm" }}>
        <div style={{ fontFamily: QF, fontSize: 28, fontWeight: 600, letterSpacing: "-.02em" }}>Comité de direction · BU ORC</div><div style={{ color: Q.mute, fontSize: 13 }}>{label.replace(/^CODIR du /, "")}</div>
        <div style={{ marginLeft: "auto", fontSize: 11, fontWeight: 600, color: Q.mute }}>Synthèse du portefeuille{first ? "" : " (suite)"}</div></div>
      {first && <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "8mm" }}>
        <Big l="Projets suivis" v={projects.length} sub={machines + " machine" + (machines > 1 ? "s" : "")} />
        <Big l="À risque" v={risk} c={risk ? Q.red : Q.grn} sub={risk ? "au moins un feu rouge" : "aucun feu rouge"} />
        <Big l="Départs sous 30 jours" v={soon.length} sub={soonOk + " dans les temps"} />
        <Big l="Encaissé" v={mt > 0 ? Math.round(enc / mt * 100) + " %" : "—"} sub={mt > 0 ? fmtEur(enc) + " sur " + fmtEur(mt) : "montants non renseignés"} /></div>}
      <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: first && dec.length ? "1.45fr 1fr" : "1fr", gap: "8mm", alignItems: "start" }}>
        <div><div style={{ fontSize: 10.5, color: Q.mute, marginBottom: 4 }}>Projets par niveau de risque</div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}><thead><tr style={{ textAlign: "left", fontSize: 10, color: Q.mute }}>
            <th style={{ padding: "4px 4px 5px", fontWeight: 500 }}>Projet</th><th style={{ fontWeight: 500, textAlign: "right" }}>Machines</th><th style={{ fontWeight: 500, textAlign: "right" }}>Départ</th><th style={{ fontWeight: 500, textAlign: "right" }}>Écart</th><th style={{ fontWeight: 500, paddingLeft: 12 }}>Voyants</th></tr></thead>
            <tbody>{chunk.map(p => { const e = Math.max(p.ecart || 0, p.drift || 0); return <tr key={p.base} style={{ borderTop: "1px solid " + Q.hair }}>
              <td style={{ padding: "7px 4px" }}><Dot lv={p.worst} s={9} /> <b style={{ fontWeight: 600 }}>{p.lead.meta.nomProjet || p.base}</b><span style={{ color: Q.mute }}>{p.lead.meta.pays && p.lead.meta.pays !== "—" ? " · " + p.lead.meta.pays : ""} · {p.base}</span></td>
              <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{p.items.length}</td>
              <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{p.dep ? fdm(p.dep) : "—"}</td>
              <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: e > 3 ? 600 : 400, color: e > 3 ? Q.red : Q.ink2 }}>{e ? "+" + e + " j" : "="}</td>
              <td style={{ paddingLeft: 12, whiteSpace: "nowrap" }}>{FEUX.map(([k]) => <span key={k} style={{ marginRight: 3 }}><Dot lv={p.feux[k]} s={9} /></span>)}</td></tr>; })}</tbody></table>
          <div style={{ fontSize: 9.5, color: Q.mute, marginTop: 6 }}>Voyants : {FEUX.map(([, l]) => l.toLowerCase()).join(" · ")} · écart = départ prévu sur le planning initial ou la MaD contractuelle (le plus grand)</div></div>
        {first && dec.length > 0 && <div style={{ background: Q.sig1, borderRadius: 16, padding: "5mm 6mm" }}><div style={{ fontSize: 12, fontWeight: 600, color: Q.sigT }}>À décider aujourd'hui</div>
          <ol style={{ margin: "3mm 0 0", paddingLeft: 18 }}>{dec.map(({ p, d }, n) => <li key={p.base} style={{ fontSize: 13.5, lineHeight: 1.45, margin: "0 0 2.5mm", fontWeight: 500 }}><b style={{ fontWeight: 600 }}>{p.lead.meta.nomProjet || p.base}</b> : <span contentEditable suppressContentEditableWarning title="Cliquez pour reformuler avant l'export" onBlur={e => onDecEdit && onDecEdit(n, e.currentTarget.innerText)} style={{ outline: "none" }}>{decEdits && decEdits[n] != null ? decEdits[n] : d.t}</span>{d.due ? <span style={{ color: Q.mute, fontWeight: 400 }}> · avant le {fdm(dOf(d.due))}</span> : null}</li>)}</ol></div>}
      </div>
    </div>
    <PageFoot left={label} page={page} total={total} />
  </Page>);
}

function ProjectPage({ p, label, page, total }) {
  const m = p.lead.meta, its = p.items, e = Math.max(p.ecart || 0, p.drift || 0), d = decOf(p);
  const situ = (m.notes && m.notes.gen) || "";
  const acts = its.flatMap(x => sortedItems(itemsOf(x.meta, "mitigations")).filter(y => !y.done).map(y => ({ ...y, mit: true }))).concat(its.flatMap(x => sortedItems(itemsOf(x.meta, "actions")).filter(y => !y.done))).slice(0, 4);
  const dates = its.flatMap(x => [x.r.arrivee, x.r.depart].filter(Boolean).map(dOf)), lo = dates.length ? Math.min(...dates) : null, hi = dates.length ? Math.max(...dates) : null;
  const pos = v => (lo != null && hi > lo ? Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)) : 0);
  return (<Page>
    <div style={{ background: Q.navy, color: "#fff", padding: "6mm 12mm", display: "flex", alignItems: "center", gap: "5mm", flexShrink: 0, fontFamily: QB }}>
      <div style={{ width: 6, alignSelf: "stretch", borderRadius: 3, background: p.worst ? (p.worst === "red" ? "#FF8A8A" : p.worst === "yellow" ? Q.gold : "#7FD6A8") : "#5A6487" }} />
      <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 11.5, opacity: .75 }}>{[m.chefProjet ? "CdP " + m.chefProjet : null, m.pays && m.pays !== "—" ? m.pays : null, p.base].filter(Boolean).join(" · ")}</div>
        <div style={{ fontFamily: QF, fontSize: 30, fontWeight: 600, letterSpacing: "-.02em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{(m.nomProjet || p.base) + (its.length > 1 ? " — " + its.length + " ORC " + (p.lead.r.gamme || "") : " — " + (p.lead.r.gamme || ""))}</div></div>
      <div style={{ textAlign: "right" }}>{p.worst && <div style={{ fontFamily: QF, fontSize: 22, fontWeight: 600, color: p.worst === "red" ? "#FF8A8A" : p.worst === "yellow" ? Q.gold : "#7FD6A8" }}>{VERD[p.worst]}</div>}
        <div style={{ fontSize: 11.5, opacity: .75 }}>{p.dep ? "départ " + fdm(p.dep) : "départ non daté"}{e ? " · +" + e + " j" : ""}</div></div>
    </div>
    <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "9mm", padding: "6mm 12mm 0", fontFamily: QB, color: Q.ink }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "4mm", minWidth: 0 }}>
        <div><div style={{ fontSize: 10.5, color: Q.mute }}>Situation</div><div style={{ marginTop: 2, fontSize: 15, lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 5, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{situ || pjSentence(p.lead)}</div></div>
        {d && <div style={{ background: Q.sig1, borderLeft: "5px solid " + Q.sig, borderRadius: "0 14px 14px 0", padding: "3.5mm 5mm" }}><div style={{ fontSize: 10.5, fontWeight: 600, color: Q.sigT }}>Décision attendue du comité{d.due ? " · avant le " + fdm(dOf(d.due)) : ""}</div><div style={{ fontFamily: QF, fontSize: 17, fontWeight: 600, marginTop: 2 }}>{d.t}</div></div>}
        {acts.length > 0 && <div><div style={{ fontSize: 10.5, color: Q.mute, marginBottom: 3 }}>Risques et actions</div>
          {acts.map((x, n) => <div key={n} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 10, alignItems: "center", fontSize: 12.5, padding: "2px 0" }}>
            <span style={{ fontSize: 10, fontWeight: 600, borderRadius: 999, padding: "2px 9px", background: x.mit ? (x.level === "low" ? "#EEF1F5" : x.level === "high" ? Q.red1 : Q.amb1) : "#EEF1F5", color: x.mit ? (x.level === "low" ? Q.ink2 : x.level === "high" ? Q.red : Q.ambT) : Q.ink2 }}>{x.mit ? ({ high: "élevé", low: "faible" }[x.level] || "moyen") : "action"}</span>
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.text}{x.scope ? <span style={{ color: Q.mute }}> · {x.scope}</span> : null}</span>
            <span style={{ fontSize: 10.5, color: x.deadline && x.deadline < new Date().toISOString().slice(0, 10) ? Q.red : Q.mute }}>{x.deadline ? fdm(dOf(x.deadline)) : ""}</span></div>)}</div>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5mm", alignContent: "start" }}>
        <Big l="Avancement" v={p.pv + " %"} sub={its.length > 1 ? "moyenne des " + its.length + " machines" : null} />
        <Big l="Écart au départ" v={e ? "+" + e + " j" : "="} c={e > 3 ? Q.red : null} sub={p.ecart > 0 ? "après la MaD contractuelle" : p.drift > 0 ? "sur le planning initial" : "dans les temps"} />
        <Big l="Prix du projet" v={p.mt ? fmtEur(p.mt) : "—"} />
        <Big l="Encaissé" v={p.mt ? fmtEur(p.enc) : "—"} sub={p.mt ? Math.round(p.enc / p.mt * 100) + " %" : null} />
        <div style={{ gridColumn: "1 / -1" }}><div style={{ fontSize: 10.5, color: Q.mute, marginBottom: 4 }}>Voyants</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{FEUX.map(([k, l]) => { const lv = p.feux[k], [bg, fg] = lv ? LVC[lv] : ["#EEF1F5", Q.mute]; return <span key={k} style={{ fontSize: 11, fontWeight: 600, borderRadius: 999, padding: "3px 11px", background: bg, color: fg }}>{l}{lv ? "" : " · non évalué"}</span>; })}</div></div>
      </div>
    </div>
    <div style={{ padding: "4mm 12mm 3mm", flexShrink: 0, fontFamily: QB }}><div style={{ fontSize: 10.5, color: Q.mute, marginBottom: 4 }}>{its.length > 1 ? "Les machines" : "La machine"}{lo ? " · " + fdm(new Date(lo)) + " → " + fdm(new Date(hi)) : ""}</div>
      <div style={{ display: "grid", gridTemplateColumns: "100px minmax(0,1fr) 120px 64px", gap: "5px 12px", alignItems: "center", fontSize: 12 }}>
        {its.slice(0, 8).map(x => { const em = ETAT_META[x.r.etat] || ETAT_META["NOT ORDERED"], a = x.r.arrivee ? pos(dOf(x.r.arrivee)) : 0, b = x.r.depart ? pos(dOf(x.r.depart)) : 0, late = (x.ecart || 0) > 0 || (x.drift || 0) > 3;
          return <React.Fragment key={x.r.pj}><b style={{ fontFamily: "'JetBrains Mono',Consolas,monospace", fontSize: 11.5 }}>{x.r.pj}</b>
            <div style={{ position: "relative", height: 12, background: Q.hair, borderRadius: 6 }}><i style={{ position: "absolute", left: a + "%", width: Math.max(2, b - a) * (x.pv || 0) / 100 + "%", top: 0, bottom: 0, background: em.text, borderRadius: 6 }} /><i style={{ position: "absolute", left: a + "%", width: Math.max(2, b - a) + "%", top: 0, bottom: 0, borderRadius: 6, boxShadow: "inset 0 0 0 1px " + em.text }} /></div>
            <span style={{ color: late ? Q.red : Q.ink2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{em.label}</span>
            <span style={{ fontVariantNumeric: "tabular-nums", textAlign: "right", color: late ? Q.red : Q.ink, fontWeight: late ? 600 : 400 }}>{x.dep ? fdm(x.dep) : "—"}</span></React.Fragment>; })}
        {its.length > 8 && <span style={{ gridColumn: "1 / -1", fontSize: 10.5, color: Q.mute }}>+ {its.length - 8} autres machines</span>}
      </div></div>
    <PageFoot left={label + " · " + (m.nomProjet || p.base)} page={page} total={total} />
  </Page>);
}

// ── Dialogue : choix des PJ, aperçu, export PDF ─────────────────────────────────────────────────────────────
const PRINT_CSS=`@page{size:A4 landscape;margin:0}
@media print{
  html,body{background:#fff!important;margin:0!important}
  body>*:not(#codir-root){display:none!important}
  #codir-root{position:static!important;display:block!important;background:#fff!important;overflow:visible!important;height:auto!important}
  #codir-root .codir-noprint{display:none!important}
  #codir-root .codir-preview{overflow:visible!important;padding:0!important;background:#fff!important;height:auto!important;display:block!important}
  #codir-root .codir-pages{zoom:1!important}
  #codir-root .codir-page{margin:0!important;box-shadow:none!important;break-after:page;page-break-after:always;break-inside:avoid}
  #codir-root .codir-page:last-child{break-after:auto;page-break-after:auto}
  *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
}`;
export function CodirDialog({data,initialData,comments,delays,progress,initialPj,onClose}){
  const initialByPj=useMemo(()=>{const m={};(initialData||[]).forEach(x=>{m[x.pj]=x;});return m;},[initialData]);
  const infosAll=useMemo(()=>data.filter(r=>r.etat!=="SLOT_LIBRE").map(r=>pjInfo(r,{initialByPj,comments,delays,progress})),[data,initialByPj,comments,delays,progress]);
  const [sel,setSel]=useState(()=>initialPj?new Set([initialPj]):new Set(data.filter(r=>r.etat!=="SHIPPED"&&r.etat!=="SLOT_LIBRE").map(r=>r.pj)));
  const [q,setQ]=useState("");
  const [withCover,setWithCover]=useState(true);
  const [withSummary,setWithSummary]=useState(true);
  const [meeting,setMeeting]=useState(()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");});
  const [scale,setScale]=useState(.7);
  const [decEdits,setDecEdits]=useState({}); // v290 : « À décider aujourd'hui » reformulé dans l'aperçu (imprimé tel quel, non enregistré)
  const prevRef=useRef(null);
  useEffect(()=>{
    const st=document.createElement("style");st.id="codir-print-style";st.textContent=PRINT_CSS;document.head.appendChild(st);
    const prevOverflow=document.body.style.overflow;document.body.style.overflow="hidden";
    const onKey=e=>{if(e.key==="Escape")onClose();};window.addEventListener("keydown",onKey);
    return()=>{st.remove();document.body.style.overflow=prevOverflow;window.removeEventListener("keydown",onKey);};
  },[onClose]);
  useEffect(()=>{
    const el=prevRef.current;if(!el)return;
    const upd=()=>setScale(Math.max(.3,Math.min(1,(el.clientWidth-40)/PAGE_W)));
    upd();const ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(upd):null;ro&&ro.observe(el);return()=>ro&&ro.disconnect();
  },[]);
  // v545 (« je n'arrive pas à défiler dans le preview ») : si la molette ou le clavier ne font pas défiler l'aperçu, il défile lui-même
  useEffect(()=>{
    const el=prevRef.current;if(!el)return undefined;
    const wheel=e=>{if(e.ctrlKey||e.metaKey)return;const t0=el.scrollTop,dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1);requestAnimationFrame(()=>{if(el.scrollTop===t0)el.scrollTop=t0+dy;});};
    const key=e=>{const k={PageDown:el.clientHeight*.9,PageUp:-el.clientHeight*.9,ArrowDown:60,ArrowUp:-60,Home:-1e9,End:1e9}[e.key];if(k==null||e.target.closest("input,textarea,select"))return;const t0=el.scrollTop;requestAnimationFrame(()=>{if(el.scrollTop===t0)el.scrollTop=t0+k;});};
    el.addEventListener("wheel",wheel,{passive:true});el.addEventListener("keydown",key);setTimeout(()=>{try{el.focus({preventScroll:true});}catch(x){}},50);
    return()=>{el.removeEventListener("wheel",wheel);el.removeEventListener("keydown",key);};
  },[]);
  const chosen=useMemo(()=>infosAll.filter(i=>sel.has(i.r.pj)).sort((a,b)=>severity(b)-severity(a)||a.r.pj.localeCompare(b.r.pj)),[infosAll,sel]);
  const listed=useMemo(()=>{const s=q.trim().toLowerCase();return infosAll.filter(i=>!s||i.r.pj.toLowerCase().includes(s)||(i.meta.nomProjet||"").toLowerCase().includes(s)||(i.meta.pays||"").toLowerCase().includes(s));},[infosAll,q]);
  const toggle=pj=>setSel(s=>{const n=new Set(s);n.has(pj)?n.delete(pj):n.add(pj);return n;});
  const setBy=f=>setSel(new Set(infosAll.filter(f).map(i=>i.r.pj)));
  const label="CODIR du "+new Date(meeting+"T12:00:00").toLocaleDateString("fr-FR",{day:"2-digit",month:"long",year:"numeric"});
  const projects=useMemo(()=>projectsOf(chosen,infosAll),[chosen,infosAll]); // v550 : un projet = une page (multi-ORC compris)
  const chunks=[];if(projects.length){chunks.push(projects.slice(0,FIRST_ROWS));for(let k=FIRST_ROWS;k<projects.length;k+=NEXT_ROWS)chunks.push(projects.slice(k,k+NEXT_ROWS));}
  const nCov=withCover&&chosen.length?1:0;const nSum=withSummary?chunks.length:0;const total=nCov+nSum+projects.length+nCov;
  // v792 (maquette v792, A1 B1 C1) : barre sur une ligne (date en mots, interrupteurs, un seul compte, croix), raccourcis en liens,
  // ligne sans fond avec le voyant le plus grave en point + mot ; téléphone : onglets Projets / Aperçu / Réglages. Les pages imprimées ne changent pas.
  const [narrow,setNarrow]=useState(()=>typeof window!=="undefined"&&window.innerWidth<700);
  const [tab,setTab]=useState("projets"),[editDate,setEditDate]=useState(false);
  useEffect(()=>{const f=()=>setNarrow(window.innerWidth<700);window.addEventListener("resize",f);return()=>window.removeEventListener("resize",f);},[]);
  const RISK={red:["À risque",T.red600,true],yellow:["Vigilance",T.amber600,false]};
  const quick=[["tous",()=>setBy(()=>true)],["hors expédiés",()=>setBy(i=>i.r.etat!=="SHIPPED")],["à risque",()=>setBy(i=>i.worst==="red")],["à risque et vigilance",()=>setBy(i=>i.worst==="red"||i.worst==="yellow")],["aucun",()=>setSel(new Set())]];
  const lnk={border:"none",background:"transparent",padding:"2px 0",minHeight:24,cursor:"pointer",fontFamily:T.font,fontSize:13,color:T.ink900,textDecoration:"underline",textUnderlineOffset:3,textDecorationColor:T.ink300};
  const count=<span style={{fontSize:13,color:T.ink500,whiteSpace:"nowrap"}}>{projects.length} projet{projects.length>1?"s":""}{chosen.length!==projects.length?" · "+chosen.length+" machines":""} · {total} page{total>1?"s":""}</span>;
  const exportBtn=<Btn v="pri" disabled={total===0} title={total?undefined:"Choisissez au moins un projet"} onClick={()=>window.print()}>Exporter en PDF</Btn>;
  const dateCtl=editDate?<input type="date" autoFocus value={meeting} aria-label="Date du CODIR" onBlur={()=>setEditDate(false)} onChange={e=>e.target.value&&setMeeting(e.target.value)} style={{padding:"4px 8px",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink900,fontFamily:T.font,fontSize:13,colorScheme:T.mode==="dark"?"dark":"light"}}/>
    :<button type="button" onClick={()=>setEditDate(true)} style={lnk}>changer la date</button>;
  const toggles=<><Chip toggle on={withCover} onClick={()=>setWithCover(v=>!v)}>Page de garde</Chip><Chip toggle on={withSummary} onClick={()=>setWithSummary(v=>!v)}>Page de synthèse</Chip></>;
  const showList=!narrow||tab==="projets",showPrev=!narrow||tab==="apercu";
  return createPortal(
    <div id="codir-root" role="dialog" aria-modal="true" aria-label="Rapport CODIR" style={{position:"fixed",inset:0,zIndex:10050,background:T.surface,display:"flex",flexDirection:"column",fontFamily:T.font}}>
      <div className="codir-noprint" style={{display:"flex",alignItems:"center",gap:narrow?10:16,padding:"10px 16px",background:T.card,borderBottom:"1px solid "+T.line,flexWrap:narrow?"nowrap":"wrap"}}>
        <div style={{fontFamily:T.fontDisplay,fontWeight:500,fontSize:narrow?16:18,color:T.ink900,whiteSpace:"nowrap"}}>{narrow?"CODIR":"Rapport CODIR"} du {dateWords(meeting)}</div>
        {!narrow&&dateCtl}{!narrow&&toggles}
        <span style={{flex:1}}/>
        {!narrow&&count}{!narrow&&exportBtn}
        <IconBtn icon="close" label="Fermer le rapport" onClick={onClose}/>
      </div>
      {narrow&&<div className="codir-noprint" style={{display:"flex",gap:14,padding:"4px 12px",background:T.card,borderBottom:"1px solid "+T.line}}>
        <Segmented label="Partie du rapport" value={tab} onChange={setTab} options={[["projets","Projets "+sel.size],["apercu","Aperçu "+total+" p."],["reglages","Réglages"]]}/></div>}
      <div style={{flex:1,minHeight:0,display:"flex"}}>
        {showList&&<div className="codir-noprint" style={{width:narrow?"100%":300,flexShrink:0,borderRight:narrow?"none":"1px solid "+T.line,background:T.card,display:"flex",flexDirection:"column",minHeight:0}}>
          <div style={{padding:12,borderBottom:"1px solid "+T.line,display:"flex",flexDirection:"column",gap:8}}>
            <input type="text" value={q} onChange={e=>setQ(e.target.value)} aria-label="Rechercher un PJ, un projet, un pays" placeholder="Rechercher un PJ, un projet, un pays" style={{width:"100%",boxSizing:"border-box",padding:"7px 10px",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink900,fontSize:13,fontFamily:T.font}}/>
            <div style={{fontSize:13,color:T.ink500,lineHeight:1.7}}>Choisir : {quick.map(([l,f],k)=><React.Fragment key={l}>{k>0&&" · "}<button type="button" onClick={f} style={lnk}>{l}</button></React.Fragment>)}</div>
          </div>
          <div style={{overflowY:"auto",flex:1}}>
            {listed.map(i=>{const on=sel.has(i.r.pj),rk=RISK[i.worst];return(
              <label key={i.r.pj} style={{display:"grid",gridTemplateColumns:"22px minmax(0,1fr) auto",alignItems:"center",gap:10,padding:"7px 12px",minHeight:44,boxSizing:"border-box",borderBottom:"1px solid "+T.line,cursor:"pointer"}}>
                <input type="checkbox" checked={on} onChange={()=>toggle(i.r.pj)} style={{width:18,height:18,accentColor:T.ink900,margin:0}}/>
                <div style={{minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}><span style={{fontFamily:T.fontMono,fontWeight:600,fontSize:13,color:T.ink900,whiteSpace:"nowrap"}}>{i.r.pj}</span><SerieTag pj={i.r.pj} size={12}/><CountryFlag pays={i.meta.pays} size={12}/></div>
                  <div style={{fontSize:12,color:T.ink500,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}} title={i.meta.nomProjet||undefined}>{i.meta.nomProjet}</div>
                </div>
                {i.r.etat==="SHIPPED"?<span style={{fontSize:12,color:T.ink500}}>expédiée</span>
                  :rk?<span style={{display:"inline-flex",alignItems:"center",gap:6,fontSize:12,fontWeight:500,color:rk[1],whiteSpace:"nowrap"}}><span aria-hidden="true" style={{width:7,height:7,background:rk[1],borderRadius:rk[2]?1:999,transform:rk[2]?"rotate(45deg)":"none"}}/>{rk[0]}</span>:<span/>}
              </label>);})}
            {!listed.length&&<p style={{margin:0,padding:16,fontSize:13,color:T.ink500}}>Aucun projet ne correspond à la recherche</p>}
          </div>
        </div>}
        {narrow&&tab==="reglages"&&<div className="codir-noprint" style={{flex:1,background:T.card,padding:16,display:"flex",flexDirection:"column",gap:14,alignItems:"flex-start"}}>
          <label style={{display:"flex",flexDirection:"column",gap:4,fontSize:12,color:T.ink500}}>Date du CODIR<input type="date" value={meeting} onChange={e=>e.target.value&&setMeeting(e.target.value)} style={{padding:"6px 8px",borderRadius:8,border:"1px solid "+T.line,background:T.card,color:T.ink900,fontFamily:T.font,fontSize:14,colorScheme:T.mode==="dark"?"dark":"light"}}/></label>
          {toggles}</div>}
        <div ref={prevRef} className="codir-preview" tabIndex={0} aria-label="Aperçu du rapport (molette ou touches Page suivante / précédente)" style={{flex:1,minWidth:0,minHeight:0,outline:"none",overflow:"auto",padding:narrow?"12px 8px 40px":"20px 20px 40px",background:T.mode==="dark"?"#161C24":"#E9EBEF",display:showPrev?"block":"none"}}>
          {total===0?<div className="codir-noprint" style={{textAlign:"center",color:T.ink500,marginTop:80,fontSize:14}}>Choisissez au moins un projet{narrow?" dans Projets":" à gauche"}</div>:
          <div className="codir-pages" style={{zoom:scale,width:PAGE_W,margin:"0 auto"}}>
            {nCov>0&&<CoverPage label={label} all={chosen} page={1} total={total}/>}
            {withSummary&&chunks.map((ch,n)=><SummaryPage2 key={"s"+n} chunk={ch} first={n===0} projects={projects} label={label} page={nCov+n+1} total={total} decEdits={decEdits} onDecEdit={(k,t)=>setDecEdits(e=>({...e,[k]:t}))}/>)}
            {projects.map((p,n)=><ProjectPage key={p.base} p={p} label={label} page={nCov+nSum+n+1} total={total}/>)}
            {nCov>0&&<ContactPage/>}
          </div>}
        </div>
      </div>
      {narrow&&<div className="codir-noprint" style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",background:T.card,borderTop:"1px solid "+T.line}}>{count}<span style={{flex:1}}/>{exportBtn}</div>}
    </div>,document.body);
}
