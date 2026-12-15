// v582 — service du Cockpit pour la page Production ORC : lecture du n° de série d'un composant (index.html l. 6955-7090).
// Caméra arrière (zoom et mise au point continue si la tablette le permet), code-barres / QR lus en direct (BarcodeDetector), sinon
// photo du cadre « Ligne » ou « Zone large » lue par OCR local (tesseract.js 6.0.1, chargé à la demande ; contraste local contre les
// reflets, 3 passes : normal, inversé, épars), ou photo de la galerie. Candidats corrigés d'après les numéros déjà saisis
// (src/prodorc/serialModel.js). La lecture renforcée Google de l'origine passait par la feuille Google Sheets, abandonnée : non reprise.
import React, { useEffect, useRef, useState } from "react";
import { holdPortrait, turnOf } from "./portraitLock"; // v858
import { T, FZF } from "./theme";
import { NavIcon } from "./components/SharedUI";
import { AF } from "./autoFocusOk";
import * as N from "./prodorc/serialModel";

const FRAMES = { line: { w: 0.86, h: 0.22, lbl: "Ligne" }, zone: { w: 0.9, h: 0.62, lbl: "Zone large" } };
const btn = (kind = "sec") => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.navy900 : T.card, color: kind === "pri" ? T.onFill : T.ink900,
  borderRadius: 12, minHeight: 44, padding: "0 14px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, position: "relative" });
let workerP = null;
const getWorker = () => workerP || (workerP = (async () => { const { createWorker } = await import("tesseract.js"); const w = await createWorker("eng", 1);
  await w.setParameters({ tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-/._#", preserve_interword_spaces: "1" }); return w; })().catch(e => { workerP = null; throw e; }));
// image préparée pour l'OCR : agrandie, niveaux de gris, contraste local (écart à la moyenne locale), seuillage doux
function ocrCanvas(src, sw, sh, opt = {}) {
  const scale = Math.min(3, (opt.w || 1400) / sw), c = document.createElement("canvas"); c.width = Math.round(sw * scale); c.height = Math.round(sh * scale);
  const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, sw, sh, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, W = c.width, H = c.height, gray = new Float32Array(W * H);
  for (let i = 0, j = 0; i < p.length; i += 4, j++) gray[j] = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
  const R = Math.max(8, Math.round(W / 60)), ii = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) { let rs = 0; for (let x = 0; x < W; x++) { rs += gray[y * W + x]; ii[(y + 1) * (W + 1) + x + 1] = ii[y * (W + 1) + x + 1] + rs; } }
  const out = new Float32Array(W * H); let mn = 1e9, mx = -1e9;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), x1 = Math.min(W, x + R + 1), y1 = Math.min(H, y + R + 1);
    const s = ii[y1 * (W + 1) + x1] - ii[y0 * (W + 1) + x1] - ii[y1 * (W + 1) + x0] + ii[y0 * (W + 1) + x0], v = gray[y * W + x] - s / ((x1 - x0) * (y1 - y0)); out[y * W + x] = v; if (v < mn) mn = v; if (v > mx) mx = v; }
  const k = 255 / Math.max(1, mx - mn);
  for (let j = 0, i = 0; j < out.length; j++, i += 4) { let v = (out[j] - mn) * k; if (opt.invert) v = 255 - v; v = v > 128 ? 255 : (v < 70 ? 0 : v); p[i] = p[i + 1] = p[i + 2] = v; }
  g.putImageData(d, 0, 0); return c;
}

// v672 : S/N d'une photo déjà prise (import de photos dans la RAI) — code-barres d'abord, sinon OCR local de toute l'image (épars, puis inversé)
export async function readSnFromFile(file, hist = []) {
  const url = URL.createObjectURL(file), img = new Image();
  try { await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = url; }); } catch (e) { URL.revokeObjectURL(url); return []; }
  URL.revokeObjectURL(url);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  if ("BarcodeDetector" in window) { try { const det = new window.BarcodeDetector({ formats: ["code_128", "code_39", "qr_code", "data_matrix", "ean_13"] }), r = await det.detect(c);
    const L = r.map(x => String(x.rawValue || "").trim()).filter(Boolean); if (L.length) return L; } catch (e) { /* pas de code-barres */ } }
  const w = await getWorker(); let text = "";
  for (const inv of [false, true]) { await w.setParameters({ tessedit_pageseg_mode: "11" }); const { data } = await w.recognize(ocrCanvas(c, c.width, c.height, { invert: inv, w: 1600 })); text += "\n" + data.text; if (N.snCandidates(text, hist).length) break; }
  return N.snCandidates(text, hist);
}

// v858 : onPhoto(blob) = garder aussi l'image lue comme photo de la plaque (RAI) ; la vue reste en portrait au téléphone (portraitLock)
export default function SerialScan({ comp, hist = [], onAccept, onClose, onPhoto }) {
  const [turn, setTurn] = useState(0), [keepPh, setKeepPh] = useState(true);
  useEffect(() => { const h = holdPortrait(); let lk = false; h.locked.then(v => { lk = v; if (!v) setTurn(turnOf()); });
    const on = () => { if (!lk) setTurn(turnOf()); }; window.addEventListener("orientationchange", on); window.addEventListener("resize", on);
    return () => { window.removeEventListener("orientationchange", on); window.removeEventListener("resize", on); h.release(); }; }, []);
  const accept = async v => { if (onPhoto && frozen && keepPh) { try { const b = await (await fetch(frozen)).blob(); onPhoto(b); } catch (e) { /* la photo n'est qu'un plus */ } } onAccept(v); };
  const vid = useRef(null), stream = useRef(null), track = useRef(null), alive = useRef(true);
  const [frame, setFrame] = useState("line"), [msg, setMsg] = useState("Préparation…"), [cam, setCam] = useState(true), [zoom, setZoom] = useState(null), [res, setRes] = useState(null), [val, setVal] = useState(""), [busy, setBusy] = useState(false), [frozen, setFrozen] = useState(null);
  useEffect(() => { alive.current = true; getWorker().then(() => alive.current && setMsg(m => m === "Préparation…" ? "Prêt : cadrez le numéro puis « Lire le numéro »" : m), () => {}); let loop = 0;
    (async () => { try { const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 2560 }, height: { ideal: 1440 } } }); if (!alive.current) { st.getTracks().forEach(t => t.stop()); return; }
      stream.current = st; const v = vid.current; v.srcObject = st; await v.play();
      try { const tr = st.getVideoTracks()[0], cap = tr.getCapabilities ? tr.getCapabilities() : {}; if (cap.focusMode && cap.focusMode.includes("continuous")) tr.applyConstraints({ advanced: [{ focusMode: "continuous" }] });
        if (cap.zoom && cap.zoom.max > 1) { track.current = tr; setZoom({ min: cap.zoom.min || 1, max: Math.min(cap.zoom.max, 5), step: cap.zoom.step || 0.1, v: cap.zoom.min || 1 }); } } catch (e) { /* réglages non pris en charge */ }
      if ("BarcodeDetector" in window) { try { const det = new window.BarcodeDetector({ formats: ["code_128", "code_39", "qr_code", "data_matrix", "ean_13"] });
        const tick = async () => { if (!alive.current) return; try { const r = await det.detect(v); if (r.length && r[0].rawValue) { show([r[0].rawValue.trim()], "Code-barres lu"); return; } } catch (e) { /* image suivante */ } loop = setTimeout(tick, 350); }; tick(); } catch (e) { /* pas de détecteur */ } }
    } catch (e) { setCam(false); setMsg("Caméra indisponible : utilisez « Photo »"); } })();
    return () => { alive.current = false; clearTimeout(loop); try { stream.current && stream.current.getTracks().forEach(t => t.stop()); } catch (e) { /* déjà arrêtée */ } };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- une seule fois : la caméra s'ouvre au montage et se ferme au démontage
  const show = (list, title) => { if (!alive.current) return; setRes({ list, title, sim: N.snSimilar(list, hist) }); setVal(list[0]); };
  const read = async (region, ft) => { setBusy(true); let text = "";
    try { const w = await getWorker(), passes = [{ inv: false, psm: ft === "line" ? "7" : "6" }, { inv: true, psm: ft === "line" ? "7" : "6" }, { inv: false, psm: "11" }];
      for (let i = 0; i < passes.length; i++) { setMsg("Lecture… " + (i + 1) + "/" + passes.length); await w.setParameters({ tessedit_pageseg_mode: passes[i].psm });
        const { data } = await w.recognize(ocrCanvas(region, region.width, region.height, { invert: passes[i].inv })); text += "\n" + data.text; if (i === 0 && N.snCandidates(data.text).length && data.confidence > 78) break; }
    } catch (e) { setMsg("Lecture impossible : saisissez le numéro à la main"); setBusy(false); return; }
    const c = N.snCandidates(text, hist); setBusy(false);
    if (c.length) show(c, "Numéro lu"); else { setFrozen(null); setMsg("Aucun numéro reconnu : rapprochez-vous ou passez en « Zone large », évitez les reflets, puis réessayez"); } };
  const capture = async () => { const v = vid.current; if (!v || !v.videoWidth) return; const F = FRAMES[frame], W = v.videoWidth, H = v.videoHeight, bw = W * F.w, bh = H * F.h;
    const r = document.createElement("canvas"); r.width = Math.round(bw); r.height = Math.round(bh); r.getContext("2d").drawImage(v, (W - bw) / 2, (H - bh) / 2, bw, bh, 0, 0, r.width, r.height);
    const fz = document.createElement("canvas"); fz.width = W; fz.height = H; fz.getContext("2d").drawImage(v, 0, 0); setFrozen(fz.toDataURL("image/jpeg", 0.7)); await read(r, frame); };
  const fromFile = f => { if (!f) return; const img = new Image(), url = URL.createObjectURL(f);
    img.onload = async () => { URL.revokeObjectURL(url); const k = Math.min(1, 2200 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); setFrozen(c.toDataURL("image/jpeg", 0.7)); await read(c, "zone"); };
    img.src = url; };
  const retry = () => { setRes(null); setFrozen(null); setMsg("Cadrez puis « Lire le numéro »"); };
  const F = FRAMES[frame];
  const rot = turn ? { inset: "auto", top: "50%", left: "50%", width: "100vh", height: "100vw", transform: "translate(-50%, -50%) rotate(" + turn + "deg)" } : null;
  return <div role="dialog" aria-modal="true" aria-label={"Lire le n° de série : " + comp} style={{ position: "fixed", inset: 0, zIndex: 90, background: "rgba(0,0,0,.6)", display: "grid", placeItems: "center", padding: 12, boxSizing: "border-box", ...rot }}>
    <div style={{ background: T.card, color: T.ink900, borderRadius: 20, padding: 14, width: "min(620px,100%)", boxSizing: "border-box", maxHeight: turn ? "100%" : "94dvh", overflow: "auto", display: "flex", flexDirection: "column", gap: 10, fontFamily: T.font }}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><b style={{ flex: 1, fontSize: FZF.md }}>N° de série · {comp}<span style={{ display: "block", fontSize: 12, fontWeight: 400, color: T.ink500 }}>Lecture sur la tablette ; code-barres et QR lus directement</span></b>
        <button type="button" onClick={onClose} aria-label="Fermer" style={btn()}><NavIcon name="close" size={16} /></button></div>
      {cam && <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", background: "#000", aspectRatio: "16 / 10" }}>
        <video ref={vid} playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover", display: frozen ? "none" : "block" }} />
        {frozen && <img src={frozen} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
        {!res && <div aria-hidden="true" style={{ position: "absolute", left: (1 - F.w) / 2 * 100 + "%", right: (1 - F.w) / 2 * 100 + "%", top: (1 - F.h) / 2 * 100 + "%", bottom: (1 - F.h) / 2 * 100 + "%", border: "2px solid " + T.amber500, borderRadius: 8, boxShadow: "0 0 0 2000px rgba(0,0,0,.35)", display: "grid", placeItems: "end center" }}>
          <span style={{ color: T.onFill, fontSize: 12, padding: 4 }}>Placez le numéro dans le cadre</span></div>}</div>}
      {!res && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <div role="radiogroup" aria-label="Cadre" style={{ display: "flex", gap: 4 }}>{Object.entries(FRAMES).map(([k, f]) => <button key={k} type="button" role="radio" aria-checked={frame === k} onClick={() => setFrame(k)} style={btn(frame === k ? "pri" : "sec")}>{f.lbl}</button>)}</div>
        {zoom && <label style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: FZF.sm }}>Zoom<input type="range" min={zoom.min} max={zoom.max} step={zoom.step} value={zoom.v} onChange={e => { const z = +e.target.value; setZoom(o => ({ ...o, v: z })); try { track.current.applyConstraints({ advanced: [{ zoom: z }] }); } catch (er) { /* non pris en charge */ } }} /></label>}</div>}
      {!res && <p style={{ margin: 0, fontSize: 12, color: T.ink500 }}>Texte long, gravé ou en arc : choisissez « Zone large » et englobez tout le texte. Reflets : inclinez légèrement la tablette</p>}
      {res ? <div style={{ display: "flex", flexDirection: "column", gap: 8 }}><span style={{ fontSize: 12, color: T.ink500 }}>{res.title} — touchez un morceau pour le choisir, « + » pour l'ajouter à la suite</span>
        <input autoFocus={AF} aria-label="Numéro de série" value={val} onChange={e => setVal(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} style={{ border: "1px solid " + T.fieldLine, borderRadius: 10, minHeight: 48, padding: "0 12px", fontFamily: T.fontMono, fontSize: 20, background: T.card, color: T.ink900 }} />
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{res.list.map(x => <span key={x} style={{ display: "inline-flex" }}><button type="button" onClick={() => setVal(x)} style={{ ...btn(), fontFamily: T.fontMono, borderRadius: "12px 0 0 12px" }}>{x}</button>
          <button type="button" aria-label={"Ajouter " + x + " à la suite"} onClick={() => setVal(v => (v + " " + x).trim())} style={{ ...btn(), borderRadius: "0 12px 12px 0", borderLeft: "none" }}><NavIcon name="plus" size={14} /></button></span>)}</div>
        {onPhoto && frozen && <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: FZF.sm, minHeight: 32, cursor: "pointer" }}><input type="checkbox" checked={keepPh} onChange={e => setKeepPh(e.target.checked)} style={{ width: 18, height: 18 }} />Garder aussi cette image comme photo de la plaque</label>}
        {res.sim.length > 0 && <div style={{ fontSize: 12, color: T.ink500 }}>Déjà vu sur d'autres machines : {res.sim.map(x => <button key={x} type="button" onClick={() => setVal(x)} style={{ ...btn(), minHeight: 36, margin: 2, fontFamily: T.fontMono }}>{x}</button>)}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}><button type="button" onClick={retry} style={btn()}><NavIcon name="undo" size={14} />Reprendre</button>
          <button type="button" disabled={!N.snClean(val)} title={N.snClean(val) ? undefined : "Le numéro est vide"} onClick={() => accept(N.snClean(val))} style={btn("pri")}><NavIcon name="check" size={14} />Enregistrer ce numéro</button></div></div>
        : <><p role="status" style={{ margin: 0, fontSize: FZF.sm, color: T.ink700 }}>{msg}</p>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}><button type="button" onClick={onClose} style={btn()}>Annuler</button>
            <label style={{ ...btn(), cursor: "pointer", position: "relative" }}><NavIcon name="image" size={14} />Photo<input type="file" accept="image/*" capture="environment" onChange={e => fromFile(e.target.files && e.target.files[0])} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} /></label>
            <label style={{ ...btn(), cursor: "pointer", position: "relative" }}>Galerie<input type="file" accept="image/*" aria-label="Lire le numéro sur une photo de la galerie" onChange={e => fromFile(e.target.files && e.target.files[0])} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} /></label>
            {cam && <button type="button" onClick={capture} disabled={busy} title={busy ? "Lecture en cours" : undefined} style={btn("pri")}><NavIcon name="image" size={14} />{busy ? "Lecture…" : "Lire le numéro"}</button>}</div></>}
    </div></div>;
}
