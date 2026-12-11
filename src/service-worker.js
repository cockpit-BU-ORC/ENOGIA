/* eslint-disable no-restricted-globals */
// v828 (demandé : « est-ce que le mode hors ligne fonctionne ? » → « oui, ajoute-la ») : le site s'ouvre sans réseau.
// Construit par react-scripts (InjectManifest) : tout le site (index.html, JS de toutes les pages, CSS) est gardé sur l'appareil
// à la première visite, puis mis à jour à chaque déploiement. Les données restent celles du cache Firestore (v714).
// Production (/ENOGIA/) et bêta (/ENOGIA/beta/) sont sur le même domaine : chaque version ne s'occupe que de ses pages.
import { clientsClaim } from "workbox-core";
import { precacheAndRoute, createHandlerBoundToURL, cleanupOutdatedCaches } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { CacheFirst, StaleWhileRevalidate } from "workbox-strategies";
import { ExpirationPlugin } from "workbox-expiration";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { swMine } from "./swScope";

const BASE = process.env.PUBLIC_URL || "";

clientsClaim();
self.skipWaiting(); // une nouvelle version prend la main tout de suite (une page ouverte avant garde son code : chunkReload la recharge si besoin)
cleanupOutdatedCaches();
// + fichiers de public/ affichés dès l'ouverture (logos, icônes) ; changer PUBLIC_REV si l'un d'eux change
const PUBLIC_REV = "v828";
const PUBLIC_FILES = ["enogia-logo-color-crop.svg", "enogia-logo-color.svg", "enogia-logo-white.svg", "icon.svg", "favicon.ico", "app-icon-192-v561.png", "manifest.json", "world-map-bg.svg"];
precacheAndRoute([...self.__WB_MANIFEST, ...PUBLIC_FILES.map(n => ({ url: BASE + "/" + n, revision: PUBLIC_REV }))]);

// une page de cette version (adresse sans extension, ?mcpAuth compris) = index.html gardé sur l'appareil ;
// la production ne répond pas pour /beta/ (la bêta a son propre service worker)
const shell = createHandlerBoundToURL(BASE + "/index.html");
registerRoute(({ request, url }) => request.mode === "navigate" && url.origin === self.location.origin && swMine(url.pathname, BASE) && !/\/[^/]+\.[a-z0-9]+$/i.test(url.pathname), shell);

// bibliothèques de public/vendor (Excel, cartes, 3D, PowerPoint) et images du site : gardées après la première utilisation
registerRoute(({ url, request }) => url.origin === self.location.origin && swMine(url.pathname, BASE) && (url.pathname.includes("/vendor/") || request.destination === "image" || request.destination === "font"),
  new CacheFirst({ cacheName: "cockpit-fichiers", plugins: [new CacheableResponsePlugin({ statuses: [200] }), new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 60 * 864e2 })] }));

// polices (Google Fonts, Fontshare)
registerRoute(({ url }) => /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|api\.fontshare\.com|cdn\.fontshare\.com)$/.test(url.hostname),
  new StaleWhileRevalidate({ cacheName: "cockpit-polices", plugins: [new CacheableResponsePlugin({ statuses: [0, 200] }), new ExpirationPlugin({ maxEntries: 40 })] }));
