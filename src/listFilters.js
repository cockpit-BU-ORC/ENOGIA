// v261 : sorti de App.js — filtres de la Liste (état, options proposées, calcul de la liste filtrée). Même code qu'avant.
import { useState, useEffect, useCallback } from "react";
import { loadFilters, saveFilters, setsOf, snapOf } from "./listViews";
import { getPjMeta, chefsOf, MONTHS, EXCLUDED_CHEFS } from "./pjMeta";

export function useListFilters(){
  // v459 : filtres mémorisés sur le poste (enogia_list_filters) — on retrouve la Liste comme on l'a laissée
  const [m0]=useState(()=>setsOf(loadFilters()));
  const [selEtats,setSelEtats]=useState(m0.selEtats); // slots libres et machines expédiées masqués de base (à cocher dans le filtre État)
  const [selGammes,setSelGammes]=useState(m0.selGammes);
  const [selMoisArrivee,setSelMoisArrivee]=useState(m0.selMoisArrivee);
  const [selMoisTests,setSelMoisTests]=useState(m0.selMoisTests);
  const [selMoisFinProd,setSelMoisFinProd]=useState(m0.selMoisFinProd);
  const [selMoisDepart,setSelMoisDepart]=useState(m0.selMoisDepart);
  const [selPJs,setSelPJs]=useState(m0.selPJs);
  const [selProjets,setSelProjets]=useState(m0.selProjets);
  const [selPays,setSelPays]=useState(m0.selPays);
  const [selChefs,setSelChefs]=useState(m0.selChefs);
  const [onlyDrift,setOnlyDrift]=useState(m0.onlyDrift); // v126 : « En dérive seulement » (départ plus tard que dans le planning initial)
  const F={selEtats,setSelEtats,selGammes,setSelGammes,selMoisArrivee,setSelMoisArrivee,selMoisTests,setSelMoisTests,selMoisFinProd,setSelMoisFinProd,selMoisDepart,setSelMoisDepart,selPJs,setSelPJs,selProjets,setSelProjets,selPays,setSelPays,selChefs,setSelChefs,onlyDrift,setOnlyDrift};
  const snap=JSON.stringify(snapOf(F));
  useEffect(()=>{saveFilters(JSON.parse(snap));},[snap]);
  // pose d'un coup tous les filtres d'une vue (setsOf)
  const applyAll=useCallback(v=>{setSelEtats(v.selEtats);setSelGammes(v.selGammes);setSelMoisArrivee(v.selMoisArrivee);setSelMoisTests(v.selMoisTests);setSelMoisFinProd(v.selMoisFinProd);setSelMoisDepart(v.selMoisDepart);setSelPJs(v.selPJs);setSelProjets(v.selProjets);setSelPays(v.selPays);setSelChefs(v.selChefs);setOnlyDrift(v.onlyDrift);},[]);
  return {...F,applyAll};
}

// Valeurs proposées dans les filtres (PJ, projets, pays, chefs de projet)
export function filterOptions(data){
  const allPJs=[...new Set(data.map(r=>r.pj))].sort();
  const allProjets=[...new Set(data.map(r=>getPjMeta(r.pj,r).nomProjet))].sort();
  const allPays=[...new Set(data.map(r=>getPjMeta(r.pj,r).pays))].sort();
  // Mêmes noms exclus que dans le sélecteur d'édition (demandé explicitement : "enlever CMA et Clément Bablon du choix du chef
  // de projet") — n'affecte que la liste proposée au filtre, pas les projets déjà assignés à ces noms.
  const allChefs=[...new Set(data.map(r=>getPjMeta(r.pj,r).chefProjet))].filter(c=>!EXCLUDED_CHEFS.has(c)).sort();
  return {allPJs,allProjets,allPays,allChefs};
}

// f : sélections en cours ; changeMarks : repères « modifié » (filtre « Modifiés seulement »)
export function filterRows(rows,f,changeMarks){
  const {selEtats,selGammes,selPJs,selProjets,selPays,selChefs,onlyDrift,onlyChanged,selMoisArrivee,selMoisTests,selMoisFinProd,selMoisDepart}=f;
  return rows.filter(r=>{
    if(!selEtats.has(r.etat))return false;
    if(r.etat!=="SLOT_LIBRE"&&!selGammes.has(r.gamme))return false;
    if(selPJs&&!selPJs.has(r.pj))return false;
    const meta=getPjMeta(r.pj,r);
    if(selProjets&&!selProjets.has(meta.nomProjet))return false;
    if(selPays&&!selPays.has(meta.pays))return false;
    if(selChefs&&!(selChefs.has(meta.chefProjet)||chefsOf(meta).some(c=>selChefs.has(c))))return false; // v191 : tous les chefs du PJ
    if(onlyDrift&&!(r.drift>0))return false;
    if(onlyChanged&&!changeMarks.marks.has(r.pj))return false;
    if(selMoisArrivee.size<MONTHS.length){const m=r.arrivee?MONTHS[new Date(r.arrivee).getMonth()]:null;if(!m||!selMoisArrivee.has(m))return false;}
    if(selMoisTests.size<MONTHS.length){const m=r.tests?MONTHS[new Date(r.tests).getMonth()]:null;if(!m||!selMoisTests.has(m))return false;}
    if(selMoisFinProd.size<MONTHS.length){const m=r.finProd?MONTHS[new Date(r.finProd).getMonth()]:null;if(!m||!selMoisFinProd.has(m))return false;}
    if(selMoisDepart.size<MONTHS.length){const m=r.depart?MONTHS[new Date(r.depart).getMonth()]:null;if(!m||!selMoisDepart.has(m))return false;}
    return true;
  });
}
