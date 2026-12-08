// v768 : code machine d'un PJ = fiche de lancement de fab d'abord, sinon configuration machine (cfgFallback)
import { launchOf } from "./launchFab";
import { cfgFallback } from "./passportConfigs";
import { machineCode } from "./machineCode";

export function machineCodeOf(doc, pj, gamme, L0) {
  const L = L0 || launchOf(doc, pj), design = L.design || {};
  const get = id => (design[id] ? String(design[id]) : cfgFallback(doc, pj, gamme, id));
  return machineCode({ gamme, get, manual: L.code });
}
