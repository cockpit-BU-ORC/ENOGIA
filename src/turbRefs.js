// v619 (demandé : « les noms des turbines dans le passeport sont faux, ils doivent uniquement se baser sur les roues et injecteurs
// déjà existants d'après la prod turbine ») : roues et injecteurs proposés dans le Passeport ORC et la fiche de lancement de fab =
// références du stock de Production turbines (planning/prodTurbines : roues, injecteurs) de la gamme du PJ (20 ou 100 kW), comme
// dans la fiche projet. Module léger : le calcul (turbineNeeds) est chargé à la demande.
import { useContext, useMemo } from "react";
import { ProdDocCtx } from "./prodDocCtx";
import { useProdModel } from "./prodModel";
import { getPjMeta } from "./pjMeta";
import { holesInfo } from "./turbCfg";

const uniq = L => [...new Set(L.map(x => String(x || "").trim()).filter(Boolean))];

// Liste des références (sans doublon, dans l'ordre du stock) ; la valeur déjà choisie reste proposée si elle n'y est plus.
export function turbRefsFrom(tiles, keep = {}) {
  const t = tiles || {}, roue = uniq((t.roues || []).map(x => x.ref)), injecteur = uniq((t.injs || []).map(x => x.ref));
  if (keep.roue && !roue.includes(keep.roue)) roue.push(keep.roue);
  if (keep.injecteur && !injecteur.includes(keep.injecteur)) injecteur.push(keep.injecteur);
  return { roue, injecteur };
}

// null : pas de document Production turbines (on garde la liste du Passeport) ; sinon { roue, injecteur } (vides le temps du chargement).
export function useTurbRefs(pj, gamme, keep, prodDocProp) {
  const ctx = useContext(ProdDocCtx), prod = prodDocProp || ctx, M = useProdModel(!!prod);
  const kr = keep && keep.roue, ki = keep && keep.injecteur;
  return useMemo(() => {
    if (!prod) return null;
    if (!M) return turbRefsFrom(null, { roue: kr, injecteur: ki });
    const cfg = M.pjCfg(getPjMeta(pj, { pj, gamme }), gamme);
    return turbRefsFrom(cfg ? M.stockTiles(prod, cfg.g) : null, { roue: kr, injecteur: ki });
  }, [prod, M, pj, gamme, kr, ki]);
}

// v665 : trous de l'injecteur choisi, d'après le stock de Production turbines
export function useInjHoles(ref, prodDocProp) {
  const ctx = useContext(ProdDocCtx), prod = prodDocProp || ctx;
  return useMemo(() => holesInfo(prod, ref), [prod, ref]);
}
