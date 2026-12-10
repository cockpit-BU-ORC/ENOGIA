// v795 : montants de Finance au centime (saisie « 1234,56 » gardée, affichage sans centimes pour un montant rond)
import { eur, cents } from "./cashBoardUi";
const sp = s => s.replace(/[  ]/g, " ");
test("montant rond : pas de centimes", () => { expect(sp(eur(125000))).toBe("125 000 €"); });
test("montant avec centimes : deux chiffres", () => { expect(sp(eur(1234.5))).toBe("1 234,50 €"); expect(sp(eur("1234.567"))).toBe("1 234,57 €"); });
test("vide reste vide", () => { expect(eur(null)).toBe(""); expect(eur("")).toBe(""); });
test("arrondi au centime", () => { expect(cents(0.1 + 0.2)).toBe(0.3); });
