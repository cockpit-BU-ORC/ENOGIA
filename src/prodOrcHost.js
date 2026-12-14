// v575 — services du Cockpit pour la page Production ORC (kit) : tout ce qui touche au navigateur passe par ici, jamais par la page.
// confirm (askConfirm), notify, print, mémoire de l'appareil (localStorage, clés enogia_orc_*), compression des photos
// (même réglage que l'app d'origine : 1 280 px, JPEG 0,62, en data URL — compressImage, index.html l. 4295).
// v577 : QR codes (qrcode, chargé à la demande), étiquettes de bacs imprimées (gabarit de l'origine, l. 6358, valeurs échappées),
// lecture d'un QR à la caméra (BarcodeDetector, l. 6364), copie dans le presse-papiers, liens directs (?p=prodatelier&stk=…).
import { askConfirm } from "./confirm";
import { notify } from "./components/SharedUI";
import { lazyPage } from "./chunkReload";
import { PlanSwitch } from "./components/PlanSwitch"; // v628 : sélecteur de sous-pages des autres pages

export function compressImage(file, maxDim = 1280, q = 0.62) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const k = Math.min(1, maxDim / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", q)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("photo illisible")); };
    img.src = url;
  });
}
const lsGet = k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
const lsSet = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* stockage indisponible */ } };
const END_SCRIPT = ["</", "script>"].join(""); // fin de balise écrite en deux morceaux (sinon elle fermerait un script englobant)
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// lien direct vers la page Production ORC (adresse du site + paramètres), ex. { stk: id } ou { s: id }
export const orcLink = params => { const u = new URL(window.location.href); u.search = ""; u.hash = ""; u.searchParams.set("p", "prodatelier"); Object.entries(params || {}).forEach(([k, v]) => u.searchParams.set(k, v)); return u.toString(); };
export async function qrDataUrl(text, size = 220) { const QR = (await import("qrcode")).default; return QR.toDataURL(String(text), { width: size, margin: 1, errorCorrectionLevel: "M" }); }
// étiquettes de bacs : items [{ title, ref, empl, url }] — 3 par ligne, QR + désignation, référence, emplacement
export async function printBinLabels(items) {
  if (!items.length) { notify("Aucun article à étiqueter", "info"); return; }
  const imgs = await Promise.all(items.map(x => qrDataUrl(x.url, 180)));
  const w = window.open("", "_blank"); if (!w) { notify("Autorisez les fenêtres pop-up pour imprimer les étiquettes", "warn"); return; }
  w.document.write("<html><head><meta charset='utf-8'><title>Étiquettes bacs</title><style>body{font-family:Arial;margin:8mm}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}.l{border:1.5px solid #06303f;border-radius:3mm;padding:3mm;display:flex;gap:3mm;align-items:center;break-inside:avoid;height:38mm}.l img{width:32mm;height:32mm}.t b{display:block;font-size:11pt;color:#06303f;line-height:1.15}.t span{display:block;font-size:9pt;color:#333;margin-top:1.5mm}.t i{display:block;font-style:normal;font-size:8pt;color:#1b84cf;margin-top:2mm;font-weight:bold}</style></head><body><div class='g'>"
    + items.map((x, i) => "<div class='l'><img src='" + imgs[i] + "' alt=''><div class='t'><b>" + esc(x.title) + "</b><span>" + esc(x.ref) + "</span><span>" + esc(x.empl) + "</span><i>ENOGIA · scanner pour sortir / entrer</i></div></div>").join("")
    + "</div><script>setTimeout(function(){print()},400)" + END_SCRIPT + "</body></html>");
  w.document.close();
}
// lecture d'un QR à la caméra : renvoie le texte lu, ou null (fermé, caméra indisponible, navigateur sans BarcodeDetector)
export function scanQR() {
  return new Promise(resolve => {
    if (!("BarcodeDetector" in window)) { notify("Scannez l'étiquette avec l'appareil photo de la tablette : le lien ouvre directement le bac", "info"); resolve(null); return; }
    const ov = document.createElement("div"); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Scanner un QR code");
    ov.style.cssText = "position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.75);display:grid;place-items:center;padding:16px";
    const box = document.createElement("div"); box.style.cssText = "background:#fff;border-radius:20px;padding:14px;width:min(480px,100%);text-align:center;font-family:inherit";
    const v = document.createElement("video"); v.setAttribute("playsinline", ""); v.style.cssText = "width:100%;border-radius:12px;background:#000";
    const b = document.createElement("button"); b.type = "button"; b.textContent = "Fermer"; b.style.cssText = "margin-top:10px;min-height:44px;padding:0 18px;border-radius:12px;border:1px solid #ccc;background:#fff;cursor:pointer";
    box.append(v, b); ov.append(box); document.body.append(ov);
    let stream = null, done = false; const stop = val => { if (done) return; done = true; try { stream && stream.getTracks().forEach(t => t.stop()); } catch (e) { /* déjà arrêtée */ } ov.remove(); resolve(val); };
    b.onclick = () => stop(null);
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(async s => { stream = s; v.srcObject = s; await v.play();
      const det = new window.BarcodeDetector({ formats: ["qr_code"] });
      const loop = async () => { if (done) return; try { const r = await det.detect(v); if (r.length) { stop(r[0].rawValue); return; } } catch (e) { /* image suivante */ } requestAnimationFrame(loop); };
      loop(); }).catch(() => { notify("Caméra indisponible : autorisez l'accès à la caméra ou utilisez l'appareil photo de la tablette", "warn"); stop(null); });
  });
}
// v578 : export CSV (séparateur « ; », BOM UTF-8 pour Excel, chaque valeur entre guillemets) — caisseCsv de l'origine (l. 7451)
export function downloadCsv(name, rows) {
  const csv = "﻿" + rows.map(r => r.map(v => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(";")).join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const copy = text => navigator.clipboard.writeText(text).then(() => true, () => false);
// paramètre d'adresse lu une fois puis retiré (lien d'étiquette ouvert depuis la caméra de la tablette)
const takeParam = k => { try { const u = new URL(window.location.href), v = u.searchParams.get(k); if (v != null) { u.searchParams.delete(k); window.history.replaceState(null, "", u.toString()); } return v; } catch (e) { return null; } };
// v580 : case du planning sous le pointeur (glisser une tâche, attribut data-cell) ; plein écran pour l écran TV
const cellAt = (x, y) => { const el = document.elementFromPoint(x, y), c = el && el.closest("[data-cell]"); return c ? c.getAttribute("data-cell") : null; };
const fullscreen = on => { try { if (on) { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* plein écran refusé */ } };
// v581 : téléchargement d un fichier texte (export SVG de la VSM)
const download = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
// v582 : étiquette QR d une machine (à coller sur le skid : en la scannant, la checklist de la machine s ouvre) — gabarit de l origine (l. 6129)
export async function printMachineLabel({ model, serie, projet, url }) {
  const img = await qrDataUrl(url, 260); const w = window.open("", "_blank", "width=420,height=560"); if (!w) { notify("Autorisez les fenêtres pop-up pour imprimer l étiquette", "warn"); return; }
  w.document.write("<html><head><meta charset=\"utf-8\"><title>Étiquette " + esc(serie) + "</title></head><body style=\"font-family:Arial;text-align:center;padding:20px\"><div style=\"border:2px solid #06303f;border-radius:10px;padding:16px;display:inline-block\"><div style=\"font-size:22px;font-weight:700;color:#06303f\">ENOGIA</div><div style=\"font-size:15px;margin:4px 0 10px\">" + esc(model) + "</div><img src=\"" + img + "\" width=\"240\" height=\"240\" alt=\"\"><div style=\"font-size:20px;font-weight:700;margin-top:8px\">" + esc(serie) + "</div><div style=\"font-size:14px\">Projet " + esc(projet) + "</div></div><script>setTimeout(function(){print()},300)" + END_SCRIPT + "</body></html>");
  w.document.close();
}
// v582 : lecture du n° de série (caméra, code-barres, OCR local), composant chargé à la demande (à rendre dans un Suspense)
const SerialScan = lazyPage(() => import("./prodOrcSerial"));
// v583 : vue 3D d'une étape (three.js), chargée à la demande (à rendre dans un Suspense)
const Viewer3D = lazyPage(() => import("./prodOrcViewer"));
// v584 : atelier 3D en direct (cadre vers public/orc-atelier.html), chargé à la demande
const Atelier3D = lazyPage(() => import("./prodOrcAtelier"));
// v585 : export SVG d un dessin du kit (la page du kit ne lit pas le HTML elle-même)
const SVG_HEAD = '<?xml version="1.0" encoding="UTF-8"?>' + String.fromCharCode(10);
const downloadSvg = (el, name) => { if (el && el.outerHTML) download(name, SVG_HEAD + el.outerHTML, "image/svg+xml"); };
// v850 (lot 9 téléphone) : la page du kit ne lit pas la fenêtre ; elle demande au site si l'écran est un téléphone (≤ 700 px)
const isPhone = () => { try { return !!(window.matchMedia && window.matchMedia("(max-width: 700px)").matches); } catch (e) { return false; } };
export const ORC_UI = { isPhone, PlanSwitch, confirm: askConfirm, notify, print: () => window.print(), lsGet, lsSet, compressImage, qrDataUrl, printBinLabels, scanQR, copy, link: orcLink, takeParam, downloadCsv, cellAt, fullscreen, download, downloadSvg, printMachineLabel, SerialScan, Viewer3D, Atelier3D };
