// v445 : KPI › Qualité et fiabilité — tests réussis du premier coup et jalons tenus par rapport au planning initial.
// Règles des KPI (V215 / V216) : KpiRow (libellé gris, chiffre 28 px, rouge = mauvais, vert = bon), RankBars (classement, une couleur),
// et la règle de calcul écrite sous chaque bloc. Modèle : src/kpiQuality.js.
import React, { useContext, useMemo } from "react";
import { T, FZ } from "../theme";
import { Panel, EmptyState, tableTh, tableTd } from "./SharedUI";
import { PjPlate } from "../pjMeta";
import { KpiRow, RankBars } from "./ManagerParts";
import { PjDialogCtx } from "../pjDialogCtx";
import { firstPass, planReliability, KO1_SINCE } from "../kpiQuality";
import { Answer } from "./KpiStory";
import { dateWords } from "../dateWords";

const tone = (p, good, bad) => (p == null ? undefined : p >= good ? T.emerald600 : p < bad ? T.red500 : undefined);
const fd = iso => dateWords(iso.slice(0, 10));
const how = t => <div style={{ fontSize: FZ.xs, color: T.ink500, maxWidth: "80ch" }}>{t}</div>;

export function KpiQualite({ rows, initialByPJ, hasInitial, onOpenPj }) {
  const testsDoc = useContext(PjDialogCtx).testsDoc;
  const f = useMemo(() => firstPass(testsDoc, rows), [testsDoc, rows]);
  const r = useMemo(() => planReliability(rows, initialByPJ), [rows, initialByPJ]);
  const jal = r.total ? "Jalons : " + r.kept + " sur " + r.total + " tenus (à " + r.tol + " jours près)" : hasInitial === false ? "Jalons : pas de planning initial pour comparer" : "Jalons : aucun jalon passé à comparer";
  const tst = f.total ? "Tests : " + (f.pct == null ? "—" : f.pct + " %") + " réussis du premier coup (" + f.ok1 + " sur " + f.total + ")" : "Tests : aucun test terminé pour l'instant";
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ marginBottom: -12 }}><Answer q="Les tests passent-ils du premier coup, les jalons tiennent-ils ?" a={jal + ". " + tst + "."} ctx={["planning initial", "tests terminés", "à " + r.tol + " jours près"]} /></div>
    <KpiRow items={[
      [f.pct == null ? "—" : f.pct + " %", "Tests réussis du premier coup", tone(f.pct, 90, 75), f.total ? f.ok1 + " sur " + f.total + " tests terminés" : "aucun test terminé"],
      [f.fails, "Tests avec au moins un échec", f.fails ? T.red500 : undefined, f.byTest.length ? f.byTest.length + " test" + (f.byTest.length > 1 ? "s" : "") + " concerné" + (f.byTest.length > 1 ? "s" : "") : "aucun"],
      [r.pct == null ? "—" : r.pct + " %", "Jalons tenus", tone(r.pct, 80, 60), r.total ? r.kept + " sur " + r.total + " jalons passés, à " + r.tol + " j près" : hasInitial === false ? "pas de planning initial" : "aucun jalon passé"],
      [r.off.length, "Jalons hors délai", r.off.length ? T.red500 : undefined, r.off.length ? "le plus grand écart : " + (r.off[0].delta > 0 ? "+" : "−") + Math.abs(r.off[0].delta) + " j" : "aucun"],
    ]} />
    <div className="e-kpi-two" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))", gap: 12, alignItems: "start" }}>
      <Panel level={2} title="Tests réussis du premier coup, par gamme">
        {!f.total ? <EmptyState inline title="Aucun test terminé" hint="Le taux apparaît dès qu'un test est marqué réussi ou en échec dans la page Tests" />
          : <table style={{ borderCollapse: "collapse", width: "100%" }}><thead><tr><th style={tableTh()}>Gamme</th><th style={{ ...tableTh(), textAlign: "right" }}>Du premier coup</th><th style={{ ...tableTh(), textAlign: "right" }}>Tests terminés</th><th style={{ ...tableTh(), textAlign: "right" }}>Taux</th></tr></thead>
            <tbody>{f.byGamme.map(g => <tr key={g.k}><td style={tableTd()}>{g.k}</td><td style={tableTd({ num: true })}>{g.ok1}</td><td style={tableTd({ num: true })}>{g.total}</td>
              <td style={{ ...tableTd({ num: true }), fontWeight: 600, color: tone(g.pct, 90, 75) || T.ink900 }}>{g.pct} %</td></tr>)}</tbody></table>}
        {f.byTest.length > 0 && <><div style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, marginTop: 6 }}>Tests qui échouent le plus</div>
          <RankBars items={f.byTest.map(t => ({ label: t.name, value: t.fails }))} max={6} color={T.red500} /></>}
        {how("Tests réussis qui n'ont jamais été en échec, divisés par les tests terminés (réussis ou en échec). Le premier échec d'un test est gardé depuis le " + fd(KO1_SINCE) + " : avant, un test repassé après un échec compte comme réussi du premier coup")}
      </Panel>
      <Panel level={2} title="Jalons tenus, par étape">
        {!r.total ? <EmptyState inline title={hasInitial === false ? "Pas de planning initial" : "Aucun jalon passé à comparer"} hint="La fiabilité compare les dates passées du planning à celles du planning initial" />
          : <table style={{ borderCollapse: "collapse", width: "100%" }}><thead><tr><th style={tableTh()}>Étape</th><th style={{ ...tableTh(), textAlign: "right" }}>Tenus</th><th style={{ ...tableTh(), textAlign: "right" }}>Passés</th><th style={{ ...tableTh(), textAlign: "right" }}>Taux</th></tr></thead>
            <tbody>{r.bySteps.map(s => <tr key={s.k}><td style={tableTd()}>{s.label}</td><td style={tableTd({ num: true })}>{s.kept}</td><td style={tableTd({ num: true })}>{s.total}</td>
              <td style={{ ...tableTd({ num: true }), fontWeight: 600, color: tone(s.pct, 80, 60) || T.ink900 }}>{s.pct == null ? "—" : s.pct + " %"}</td></tr>)}</tbody></table>}
        {r.off.length > 0 && <><div style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, marginTop: 6 }}>Plus grands écarts</div>
          <div>{r.off.slice(0, 6).map(x => <div key={x.pj + x.k} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 32, borderTop: "1px solid " + T.line, fontSize: FZ.sm }}>
            <button type="button" onClick={() => onOpenPj && onOpenPj(x.pj)} aria-label={"Ouvrir la fiche de " + x.pj} style={{ all: "unset", cursor: "pointer", position: "relative" }}><PjPlate pj={x.pj} /></button>
            <span style={{ flex: 1, minWidth: 0, color: T.ink700 }}>{x.label}</span>
            <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, color: x.delta > 0 ? T.red500 : T.ink700 }}>{x.delta > 0 ? "+" : "−"}{Math.abs(x.delta)} j</span></div>)}
            {r.off.length > 6 && <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 4 }}>Les 6 plus grands sur {r.off.length}</div>}</div></>}
        {how("Jalons déjà passés (arrivée, début des tests, fin de production, départ) dont la date est à " + r.tol + " jours près de celle du planning initial, divisés par les jalons passés qui ont une date initiale. Un jalon en avance de plus de " + r.tol + " jours compte aussi hors délai")}
      </Panel>
    </div>
  </div>;
}
