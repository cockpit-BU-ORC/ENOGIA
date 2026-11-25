// v575 — services du Cockpit pour la page Production ORC (kit) : tout ce qui touche au navigateur passe par ici, jamais par la page.
// confirm (askConfirm), notify, print, mémoire de l'appareil (localStorage, clés enogia_orc_*), compression des photos
// (même réglage que l'app d'origine : 1 280 px, JPEG 0,62, en data URL — compressImage, index.html l. 4295).
import { askConfirm } from "./confirm";
import { notify } from "./components/SharedUI";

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
export const ORC_UI = { confirm: askConfirm, notify, print: () => window.print(), lsGet, lsSet, compressImage };
