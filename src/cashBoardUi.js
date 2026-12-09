// v605 : petits formats communs à Finance › Tableau complet (CashBoard, CashBoardTabs, export)
import { T, stageSoft } from "./theme";
import { dateWords } from "./dateWords";
import { LateMark } from "./components/SharedUI"; // v794 : retard = horloge
export const eur = v => (v == null || v === "" || isNaN(Number(v)) ? "" : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(Number(v))) + " €");
// v775 : une date de Finance s'écrit en mots (« 23 oct. », l'année hors année en cours)
export const fdt = iso => (iso ? dateWords(String(iso).slice(0, 10), "") : "");
// v775 : un statut = point + mot, sans fond (losange pour un retard) ; le point se pose par stDot(k)
export const stColor = k => { const S = stageSoft(); return ({ paid: S.finProd.solid, invoiced: S.production.solid, tobill: S.arrivee.solid, late: T.red500 })[k] || T.ink300; };
export const pillStyle = k => ({ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: k === "late" ? 600 : 500, padding: "2px 0", background: "transparent", whiteSpace: "nowrap", color: k === "late" ? T.red500 : T.ink700 });
export const stDot = k => k === "late" ? <LateMark c={stColor(k)} /> : <i aria-hidden="true" style={{ width: 8, height: 8, flexShrink: 0, borderRadius: 999, background: stColor(k) }} />;
