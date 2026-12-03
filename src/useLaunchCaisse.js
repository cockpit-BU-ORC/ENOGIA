// v678 : lecture ponctuelle (pas en direct) des données de Production ORC utiles à l'état des lieux de la caisse d'un PJ — référence
// (nomenclatures CAISSE_BOM), stock, caisses, réglages des caisses. Lecture réservée par les règles Firestore au propriétaire et à la liste
// « Accès à la page » de Production ORC : sans accès, la tuile le dit. Galerie (?demo) : données fictives de src/prodorc/demoData.js.
import { useEffect, useState } from "react";
import { getDoc, getDocs, doc, collection } from "firebase/firestore";
import { db } from "./firebase";
import { DOC_PFX } from "./appDocs";
import { orcCollName, decOrc } from "./prodOrcSafe";

const isDemo = () => { try { return process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).has("demo"); } catch (e) { return false; } };
const one = async (c, id) => { const s = await getDoc(doc(db, orcCollName(c, DOC_PFX), id)); return s.exists() ? decOrc(s.data()) : null; };
const all = async c => { const s = await getDocs(collection(db, orcCollName(c, DOC_PFX))); const m = {}; s.forEach(d => { m[d.id] = decOrc(d.data()); }); return m; };

// { orc, appros } une fois lus ; { error: "access" } sans droit ; null pendant la lecture
export function useLaunchCaisse(on, tick) {
  const [res, setRes] = useState(null);
  useEffect(() => {
    if (!on) return undefined; let alive = true;
    (async () => {
      try {
        if (isDemo()) { const D = await import("./prodorc/demoData"); const o = D.makeDemoOrc(); if (alive) setRes({ orc: o, appros: D.ORC_DEMO_APPROS }); return; }
        const [reference, planC, stock, caisses] = await Promise.all([one("config", "reference"), one("planConfig", "caisses"), all("stock"), all("caisses")]);
        if (alive) setRes({ orc: { config: { reference }, planConfig: { caisses: planC || {} }, stock, caisses } });
      } catch (e) { if (alive) setRes({ error: /permission/i.test(String(e && (e.code || e.message))) ? "access" : "read" }); }
    })();
    return () => { alive = false; };
  }, [on, tick]);
  return res;
}
