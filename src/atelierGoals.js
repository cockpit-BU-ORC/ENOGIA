// v541 (maquette v540-objectifs-atelier.html, validée : « Objectifs : OK ») : objectifs de la semaine de l'atelier, écrits par le chef
// d'atelier (rôle atelier), le propriétaire ou un admin ; planning/atelierGoals = { w: { "2026-W48": [{ id, t, pj, due, done }] } }.
// Cinq au plus par semaine ; lus par le cadran d'accueil « Objectifs de la semaine » et par la diapositive de l'écran atelier.
import { useCallback, useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { DOC_PFX } from "./appDocs";
import { notify } from "./components/SharedUI";

export const GOALS_MAX = 5;
const REF = () => doc(db, "planning", DOC_PFX + "atelierGoals");
// semaine ISO : « 2026-W48 »
export function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return y + "-W" + String(w).padStart(2, "0");
}
export const prevWeekKey = (d = new Date()) => weekKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7));
export const weekNum = k => Number(String(k).slice(6));

export function useAtelierGoals(on = true) {
  const [doc0, setDoc0] = useState(undefined);
  useEffect(() => { if (!on) return undefined; return onSnapshot(REF(), s => setDoc0(s.exists() ? s.data() : {}), e => { console.warn("objectifs atelier (lecture) :", e && e.message); setDoc0({}); }); }, [on]);
  const saveWeek = useCallback(async (k, list) => { try { await setDoc(REF(), { w: { [k]: list.slice(0, GOALS_MAX) } }, { merge: true }); return true; } catch (e) { console.error(e); notify("Erreur lors de l'enregistrement des objectifs : " + e.message); return false; } }, []);
  return [doc0, saveWeek];
}
export const goalsOf = (d, k) => ((d && d.w && d.w[k]) || []).filter(x => x && x.t);
// v545 (« rajouter qui (équipe ou personne) et pouvoir choisir plusieurs PJ à la fois ») : who (texte libre) et pjs (liste) ;
// un ancien objectif à un seul PJ (pj) est relu comme pjs = [pj]
export const pjsOf = g => (Array.isArray(g && g.pjs) ? g.pjs : g && g.pj ? [g.pj] : []).filter(Boolean);
export const parsePjs = txt => [...new Set(String(txt || "").split(/[\s,;]+/).map(x => x.replace(/^PJ/i, "").trim()).filter(x => /^\d{2,4}(-\d+)?$/.test(x)))];
export const GOAL_TEAMS = ["Méca", "Élec", "Tests", "Packaging", "Logistique", "Tout l'atelier"];
