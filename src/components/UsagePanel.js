// v444 : usage du site (propriétaire) — pages ouvertes par semaine et par poste, sans nom. Une unité = une personne qui ouvre la page
// dans sa journée. Modèle : src/usage.js ; lecture : useUsage (useAppData.js).
import React from "react";
import { T, FZ } from "../theme";
import { Panel, EmptyState, tableTh, tableTd } from "./SharedUI";
import { usageTable } from "../usage";
import { useUsage } from "../useAppData";
import { roleLabel } from "../profiles";

const PAGE_L = { home: "Accueil", table: "Liste", gantt: "Gantt", calendar: "Calendrier", changes: "Modifications", comments: "Commentaires", demandes: "Demandes", tests: "Tests", planner: "Planificateur",
  cashin: "Cash in", turbines: "Turbines", achats: "Achats / Appro", manager: "Manager", access: "Personnes et accès", sav: "SAV / MES" };
const pageL = p => { const [v, s] = String(p).split("."); return (PAGE_L[v] || v) + (s ? " › " + s : ""); };

export function UsagePanel() {
  const doc = useUsage(true), t = usageTable(doc, 8);
  return <Panel level={2} title="Usage du site">
    <div style={{ fontSize: FZ.xs, color: T.ink500, maxWidth: "75ch" }}>Pages ouvertes par semaine : une unité = une personne qui ouvre la page dans sa journée. Aucun nom n'est enregistré, seulement le poste</div>
    {doc === undefined ? <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Chargement…</div>
      : !t.rows.length ? <EmptyState inline title="Pas encore de mesure" hint="Le comptage commence à la première visite après la mise en ligne de cette version" />
        : <><div style={{ overflowX: "auto" }}><table style={{ borderCollapse: "collapse", width: "100%", minWidth: 560 }}>
          <thead><tr><th style={tableTh()}>Page</th>{t.weeks.map(w => <th key={w} style={{ ...tableTh(), textAlign: "right" }}>{w.slice(5)}</th>)}<th style={{ ...tableTh(), textAlign: "right" }}>Total</th><th style={tableTh()}>Postes</th></tr></thead>
          <tbody>{t.rows.map(r => <tr key={r.page}>
            <td style={tableTd()}>{pageL(r.page)}</td>
            {r.perWeek.map((c, i) => <td key={i} style={{ ...tableTd({ num: true }), color: c ? T.ink900 : T.ink500 }}>{c || "—"}</td>)}
            <td style={{ ...tableTd({ num: true }), fontWeight: 600 }}>{r.total}</td>
            <td style={{ ...tableTd(), color: T.ink500, fontSize: FZ.xs }}>{Object.entries(r.byRole).sort((a, b) => b[1] - a[1]).map(([k, v]) => (k === "auto" ? "Automatique" : roleLabel(k)) + " " + v).join(" · ")}</td>
          </tr>)}</tbody></table></div>
          <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 8 }}>Par poste, sur ces {t.weeks.length} semaine{t.weeks.length > 1 ? "s" : ""} : {t.roles.map(x => (x.role === "auto" ? "Automatique" : roleLabel(x.role)) + " " + x.total).join(" · ")}</div></>}
  </Panel>;
}
