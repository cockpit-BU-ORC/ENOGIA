// v828 : enregistre le service worker du site publié (src/service-worker.js) → le Cockpit s'ouvre sans réseau.
// Jamais en développement (localhost lit la base de production, et le rechargement à chaud ne doit pas être gardé en cache).
export function registerSW() {
  if (process.env.NODE_ENV !== "production" || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname)) return;
  const base = process.env.PUBLIC_URL || "";
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(base + "/service-worker.js", { scope: base + "/" }).catch(() => {}); // sans service worker, le site marche comme avant
  });
}
