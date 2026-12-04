// v522 : chargeur de Leaflet partagé (carte du parc SAV, carte des PJ de l'accueil) — bibliothèque chargée à la demande.
// v691 : servie par le site (public/vendor/leaflet-1.9.4), plus par jsDelivr.
const LEAF = process.env.PUBLIC_URL + "/vendor/leaflet-1.9.4/";
let leafP = null;
export function loadLeaflet() {
  if (window.L && window.L.map) return Promise.resolve(window.L);
  if (leafP) return leafP;
  leafP = new Promise((ok, ko) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = LEAF + "leaflet.css"; document.head.appendChild(css);
    const sc = document.createElement("script"); sc.src = LEAF + "leaflet.js"; sc.onload = () => ok(window.L); sc.onerror = e => { leafP = null; ko(e); }; document.head.appendChild(sc);
  });
  return leafP;
}

// centre approximatif des pays (noms de COUNTRY_ISO, pjMeta.js) pour placer un PJ sans adresse précise
export const COUNTRY_CENTER = {
  "France": [46.6, 2.4], "FR-La Réunion": [-21.1, 55.5], "UK": [53.5, -1.8], "Royaume-Uni": [53.5, -1.8], "Irlande": [53.2, -8.0], "Espagne": [40.2, -3.6], "Portugal": [39.6, -8.0],
  "Allemagne": [51.1, 10.4], "Belgique": [50.6, 4.6], "Pays-Bas": [52.2, 5.5], "Luxembourg": [49.8, 6.1], "Suisse": [46.8, 8.2], "Autriche": [47.6, 14.1], "Italie": [42.8, 12.6],
  "Danemark": [56.0, 9.5], "Norvège": [61.5, 9.0], "Suède": [62.0, 15.5], "Finlande": [63.5, 26.0], "Islande": [64.9, -18.6], "Pologne": [52.0, 19.4], "Tchéquie": [49.8, 15.5],
  "République tchèque": [49.8, 15.5], "Slovaquie": [48.7, 19.7], "Hongrie": [47.2, 19.4], "Roumanie": [45.9, 24.9], "Bulgarie": [42.7, 25.3], "Grèce": [39.1, 22.0], "Croatie": [45.1, 15.2],
  "Slovénie": [46.1, 14.8], "Serbie": [44.0, 20.9], "Turquie": [39.0, 35.2], "Ukraine": [49.0, 31.4], "Lituanie": [55.3, 23.9], "Lettonie": [56.9, 24.6], "Estonie": [58.6, 25.0],
  "Maroc": [31.8, -7.1], "Algérie": [28.0, 2.6], "Tunisie": [34.0, 9.5], "Égypte": [26.8, 30.8], "Nigeria": [9.1, 8.7], "Ghana": [7.9, -1.0], "Côte d'Ivoire": [7.5, -5.5], "Sénégal": [14.5, -14.5],
  "Cameroun": [7.4, 12.4], "Kenya": [0.0, 37.9], "Éthiopie": [9.1, 40.5], "Tanzanie": [-6.4, 34.9], "Zambie": [-13.1, 27.8], "Afrique du Sud": [-30.6, 22.9], "Madagascar": [-18.8, 46.9], "Maurice": [-20.3, 57.6],
  "Arabie Saoudite": [23.9, 45.1], "Émirats Arabes Unis": [23.4, 53.8], "Oman": [21.5, 55.9], "Qatar": [25.3, 51.2], "Koweït": [29.3, 47.5], "Israël": [31.0, 34.9], "Jordanie": [30.6, 36.2], "Iran": [32.4, 53.7], "Irak": [33.2, 43.7],
  "Inde": [21.0, 78.0], "Pakistan": [30.4, 69.3], "Bangladesh": [23.7, 90.4], "Chine": [35.9, 104.2], "Hong Kong": [22.3, 114.2], "Japon": [36.2, 138.3], "Corée": [36.5, 127.9], "Corée du Sud": [36.5, 127.9],
  "Taïwan": [23.7, 121.0], "Vietnam": [14.1, 108.3], "Thaïlande": [15.9, 100.9], "Malaisie": [4.2, 102.0], "Singapore": [1.35, 103.8], "Singapour": [1.35, 103.8], "Indonésie": [-2.5, 117.9], "Philippines": [12.9, 121.8],
  "Australie": [-25.3, 133.8], "Nouvelle-Zélande": [-41.5, 172.8], "Canada": [56.1, -106.3], "États-Unis": [39.8, -98.6], "Mexique": [23.6, -102.6], "Colombie": [4.6, -74.3], "Pérou": [-9.2, -75.0],
  "Chili": [-35.7, -71.5], "Argentine": [-38.4, -63.6], "Brésil": [-14.2, -51.9], "Équateur": [-1.8, -78.2], "Bolivie": [-16.3, -63.6], "Uruguay": [-32.5, -55.8], "Kazakhstan": [48.0, 66.9], "Russie": [61.5, 105.3],
};
