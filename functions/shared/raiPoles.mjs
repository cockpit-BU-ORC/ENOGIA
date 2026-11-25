// Copie générée par scripts/sync-functions.js depuis src/ — ne pas modifier ici.
// v440 : pôles d'une action de RAI, à part de rai.js (lourd) pour Personnes et rôles
// v540 (demandé : « les pôles disponibles sont OP, PROD, PERF INDUS, PRODUIT, ACHATS, SAV/MES, TUI, DIRECTION, EPC, AUTRE ») : mêmes pôles pour les
// personnes et les actions de RAI ; un ancien pôle (« Perf. industrielle »…) est lu sous son nouveau nom (POLE_ALIAS)
export const RAI_POLES = ["OP", "PROD", "PERF INDUS", "PRODUIT", "ACHATS", "SAV/MES", "TUI", "DIRECTION", "EPC", "AUTRE"];
export const POLE_ALIAS = { "Perf. industrielle": "PERF INDUS", SCCM: "OP", CS: "OP", QHSE: "AUTRE", RPI: "AUTRE" };
export const poleName = p => POLE_ALIAS[p] || p || "";
