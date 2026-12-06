// v731 : réduction d'une image du livret (1 100 px de large au plus, JPEG), partagée par l'import du Word et l'éditeur du livret
export const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", webp: "image/webp" };
export const shrink = (bytes, ext) => new Promise(res => {
  const mime = MIME[ext]; if (!mime) { res(null); return; }
  const url = URL.createObjectURL(new Blob([bytes], { type: mime })), im = new Image();
  im.onload = () => { const out = (w, q) => { const k = Math.min(1, w / im.width), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const g = c.getContext("2d"); g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", q); };
    let d = out(1100, 0.75); if (d.length > 700000) d = out(900, 0.6); if (d.length > 900000) d = out(700, 0.5); URL.revokeObjectURL(url); res(d.length > 950000 ? null : d); };
  im.onerror = () => { URL.revokeObjectURL(url); res(null); };
  im.src = url;
});
