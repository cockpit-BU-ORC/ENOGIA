// v435 (audit, lot 5) : contexte de la fiche d'un PJ, sorti de RowDetail.js pour que la fiche (40 Ko) se charge à la demande.
import { createContext } from "react";

// Données de contexte fournies par App (tests, turbines) pour les pastilles, sans les faire passer par chaque vue.
export const PjDialogCtx = createContext({ testsDoc: null, turbineDoc: null });
