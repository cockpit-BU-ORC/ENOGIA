// v583 — Production ORC, lot 5b : bloc « Vue 3D de l'étape » dans la checklist (colonne viewer de l'origine, index.html l. 2592-3635).
// Le fichier de l'étape vient d'abord du montage (orc_stepModels), sinon de la gamme (orc_machineModelFiles : chargé une fois, il
// sert à tous les montages suivants). « Charger un fichier .obj » l'enregistre pour ce montage et pour la gamme (comme l'origine).
// Bloc replié par défaut (fichiers de plusieurs Mo) ; ouvert ou fermé est retenu sur l'appareil. Fichier du kit.
import React, { useEffect, useMemo, useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import * as V from "./view3dModel";

const card = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px" });
const btn = () => ({ border: "1px solid " + T.line, background: "transparent", color: T.ink900, borderRadius: 12, minHeight: 40, padding: "0 14px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, position: "relative" });
const OPEN = "enogia_orc_3d";

// v587 : open / onOpenChange fournis par la checklist (deux colonnes quand la vue 3D est ouverte), sinon état interne
export function Step3D({ ref0, session, step, si, modelId, orcApi, ui, open: openP, onOpenChange, height }) {
  const [open0, setOpenI] = useState(() => ui.lsGet(OPEN) !== "0"), open = openP != null ? openP : open0, setOpen0 = v => { setOpenI(v); if (onOpenChange) onOpenChange(v); }, [file, setFile] = useState(null), [state, setState] = useState("idle"), [saving, setSaving] = useState(false);
  const setOpen = v => { setOpen0(v); ui.lsSet(OPEN, v ? "1" : "0"); }; // v624 : ouverte par défaut (comme l'origine) ; refermée = retenu sur l'appareil
  const sid = session.id, ss = session.steps[si];
  useEffect(() => { if (!open) return undefined; let on = true; setState("load"); setFile(null);
    (async () => { const f = (await V.fetchModel(orcApi, "session", V.sessionKey(sid, si))) || (await V.fetchModel(orcApi, "machine", V.machineKey(modelId, si)));
      if (on) { setFile(f); setState(f ? "ok" : "none"); } })().catch(() => on && setState("none")); return () => { on = false; }; }, [open, sid, si, modelId, orcApi]);
  const kind = useMemo(() => V.fileKind(file && file.name), [file]);
  const colorOf = useMemo(() => o => V.baseColor(ref0, kind, o), [ref0, kind]);
  const hi = useMemo(() => file ? V.highlightFor(ref0, step, ss, file.name) : null, [ref0, step, ss, file]);
  const arrows = useMemo(() => file ? V.arrowsFor(step, ss, file.name) : [], [step, ss, file]);
  const load = async f => { if (!f) return; const ext = f.name.split(".").pop().toLowerCase();
    if (ext !== "obj") { ui.notify("Seuls les fichiers OBJ sont pris en charge (le GLB n'était qu'un aperçu dans l'app d'origine)", "warn"); return; }
    const text = await f.text(); setFile({ name: f.name, ext, text }); setState("ok"); setSaving(true);
    const meta = { name: f.name, ext }, a = await V.saveModel(orcApi, "session", V.sessionKey(sid, si), { ...meta, sessionId: sid, stepIndex: si }, text);
    const b = a.error ? a : await V.saveModel(orcApi, "machine", V.machineKey(modelId, si), { ...meta, modelId, stepIndex: si }, text); setSaving(false);
    ui.notify(b.error ? "Fichier affiché mais pas enregistré : " + b.error : "Modèle 3D enregistré pour ce montage et pour la gamme", b.error ? "warn" : "ok"); };
  const Viewer = ui.Viewer3D;
  return <section aria-label="Vue 3D de l'étape" style={card()}>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} style={{ ...btn(), border: "none", padding: "0 4px", fontWeight: 600 }}>
        <span aria-hidden="true" style={{ display: "inline-flex", transform: open ? "rotate(90deg)" : "none", transition: "transform var(--e-dur-fast,150ms)" }}><NavIcon name="caretRight" size={14} /></span>Vue 3D de l'étape</button>
      {open && file && <span style={{ fontSize: 12, color: T.ink500 }}>{file.name}{saving ? " · enregistrement…" : ""}</span>}
      <span style={{ flex: 1 }} />
      {open && <label style={{ ...btn(), cursor: "pointer" }}><NavIcon name="upload" size={15} />Charger un fichier .obj<input type="file" accept=".obj,.glb,.gltf" onChange={e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; load(f); }} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} /></label>}</div>
    {open && <div style={{ marginTop: 10 }}>
      {hi && <div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: FZF.sm, marginBottom: 6 }}><span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 3, background: T.red500 }} />Pièce suivante en rouge : <b style={{ fontWeight: 600 }}>{hi.label}</b>{arrows.length > 0 && <span style={{ color: T.ink500 }}> · la flèche montre le sens du flux</span>}</div>}
      {state === "load" && <p style={{ margin: 0, fontSize: FZF.sm, color: T.ink500 }}>Chargement du modèle 3D…</p>}
      {state === "none" && <p style={{ margin: 0, fontSize: FZF.sm, color: T.ink500 }}>Aucun modèle 3D pour cette étape : chargez un fichier .obj, il servira aussi aux prochains montages de la gamme</p>}
      {state === "ok" && file && Viewer && <React.Suspense fallback={<p style={{ margin: 0, fontSize: FZF.sm, color: T.ink500 }}>Préparation de la vue 3D…</p>}><Viewer name={file.name} text={file.text} colorOf={colorOf} hi={hi} arrows={arrows} height={height || 420} /></React.Suspense>}
    </div>}
  </section>;
}
