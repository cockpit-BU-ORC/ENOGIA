import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initMotion } from './motion';
import { initPan } from './pan';
import { initTips } from './tips';
import { initChunkReload } from './chunkReload';
import { installCheckboxFx } from './validateFx';
import { registerSW } from './swRegister'; // v828 : le site s'ouvre sans réseau
import { installOverscroll } from './overscroll'; // v764 : ressort en fin de défilement // v653 : toute case cochée rebondit (galerie comprise)

initMotion(); // v247 : sortie animée et focus clavier communs à toutes les fenêtres
initPan(); // v259 : clic droit maintenu = faire défiler, partout
initChunkReload(); // v430 : page ouverte avant un déploiement = rechargée une fois au lieu d'une erreur
initTips(); // v286 : bulle maison à la place des bulles du navigateur (souris, clavier, doigt)
installCheckboxFx(); // v653 : animations des cases cochées
registerSW(); // v828 : site gardé sur l'appareil (ouverture sans réseau)
installOverscroll(); // v764 : une liste arrivée au bout s'étire puis revient (molette, pavé tactile ; pas sur Mac)
const root = ReactDOM.createRoot(document.getElementById('root'));
// v321 (revue, point 7) : galerie des pages avec données d'exemple, http://localhost:3000/?demo — en développement seulement
// (process.env.NODE_ENV vaut « production » dans le site publié : ce code et la galerie n'y sont pas inclus)
const DemoGallery = process.env.NODE_ENV !== 'production' && /[?&]demo(=|&|$)/.test(window.location.search) ? React.lazy(() => import('./demo/DemoGallery')) : null;
root.render(
  <React.StrictMode>
    {DemoGallery ? <React.Suspense fallback={null}><DemoGallery /></React.Suspense> : <App />}
  </React.StrictMode>
);
