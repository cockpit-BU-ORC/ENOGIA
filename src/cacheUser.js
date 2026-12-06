// v714 : règle du cache hors ligne, sans Firebase (testée) — vider le cache quand un autre compte que le dernier se connecte sur l'appareil
export const mustClearCache = (prevUid, uid) => !!(prevUid && uid && prevUid !== uid);
