// v605 : petits formats communs à Finance › Tableau complet (CashBoard, CashBoardTabs, export)
import { statusSoft } from "./theme";
export const eur = v => (v == null || v === "" || isNaN(Number(v)) ? "" : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(Number(v))) + " €");
export const fdt = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) + "/" + String(iso).slice(2, 4) : "");
export const pillStyle = k => { const S = statusSoft(), m = { paid: S.paid, invoiced: S.invoiced, tobill: S.tobill, late: S.late, future: S.future, epc: S.epc }[k] || S.future; return { display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 600, padding: "2px 9px", borderRadius: 999, whiteSpace: "nowrap", background: m.bg, color: m.ink }; };
