import { mcpUser, ficheView, toolsFor, callTool, dw } from "./mcpCockpit";

// données fictives (jamais de vraies données dans le dépôt)
const DATA = {
  rows: [
    { pj: "PJ901-1", gamme: "180 LT", arrivee: "2026-11-02", tests: "2026-12-01", depart: "2026-12-20", etat: "TESTS" },
    { pj: "PJ902", gamme: "40 LT", arrivee: "2026-10-01", tests: "2026-11-01", depart: "2026-11-20", etat: "SHIPPED" },
    { pj: "PJ903", gamme: "100 LT", arrivee: "2026-12-01", tests: "2027-01-10", depart: "2027-02-01", etat: "MONTAGE" },
  ],
  initial: [{ pj: "PJ901-1", depart: "2026-12-10" }, { pj: "PJ903", depart: "2027-01-20" }],
  base: { PJ901: { nomProjet: "Sucrerie Centre", pays: "France", chefProjet: "Lou Martin" }, PJ902: { nomProjet: "Papeterie Nord", pays: "Belgique", chefProjet: "Sam Roy" }, PJ903: { nomProjet: "Verrerie Sud", pays: "Italie", chefProjet: "Lou Martin" } },
  delays: { "PJ901-1": [{ type: "Fournisseur", days: 4, date: "2026-11-20" }] },
  comments: { "PJ901-1": [{ text: "Pompe reçue", author: "Lou Martin", date: "2026-12-05" }, { text: "privé", author: "X", date: "2026-12-09", private: true }] },
  appUrl: "https://exemple.test",
};
const PROFILES = { byEmail: { "lou_martin@enogia_com": { name: "Lou Martin", role: "cdp" }, "ali_test@enogia_com": { name: "Ali Test", role: "testeur" }, "old@enogia_com": { name: "Old", removed: true } } };
const ACCESS = { levels: { planning: { cdp: "r", testeur: "r", autre: "n" }, projets: { cdp: "r" }, finance: { cdp: "n" } } };
const T0 = "2026-12-11";
const u = email => mcpUser({ email, profiles: PROFILES, access: ACCESS });

test("v826 : droits relus comme les règles Firestore", () => {
  expect(u("gabriel.vincent@enogia.com")).toMatchObject({ owner: true, admin: true, cash: true });
  expect(u("lou.martin@enogia.com")).toMatchObject({ role: "cdp", admin: false, cash: false, known: true });
  expect(toolsFor(u("lou.martin@enogia.com")).map(t => t.name)).toEqual(["chercher_pj", "fiche_pj", "departs", "retards"]);
  expect(toolsFor(u("inconnu@enogia.com"))).toEqual([]); // compte inconnu
  expect(toolsFor(u("old@enogia.com"))).toEqual([]); // compte retiré
  expect(callTool("fiche_pj", { pj: "PJ901-1" }, DATA, u("inconnu@enogia.com"), T0).isError).toBe(true);
});

test("v826 : la fiche suit ficheAccess (liste pour un testeur, complète pour un CdP)", () => {
  const lou = callTool("fiche_pj", { pj: "pj901-1" }, DATA, u("lou.martin@enogia.com"), T0).text;
  expect(lou).toContain("PJ901-1 — Sucrerie Centre");
  expect(lou).toContain("Départ : 20 déc.");
  expect(lou).toContain("décalage +10 j");
  expect(lou).toContain("reste 6 j à expliquer");
  expect(lou).toContain("Pompe reçue");
  expect(lou).not.toContain("privé");
  const ali = callTool("fiche_pj", { pj: "PJ901-1" }, DATA, u("ali.test@enogia.com"), T0).text;
  expect(ali).toContain("Départ : 20 déc.");
  expect(ali).not.toContain("Chef de projet");
  expect(ali).not.toContain("Pompe reçue");
  expect(ficheView({ role: "atelier", name: "" }, {})).toBe("atl");
});

test("v826 : recherche, départs, retards", () => {
  const me = u("lou.martin@enogia.com");
  expect(callTool("chercher_pj", { texte: "italie" }, DATA, me, T0).text).toContain("PJ903 · Verrerie Sud");
  expect(callTool("chercher_pj", { texte: "papeterie" }, DATA, me, T0).text).toContain("Aucun PJ"); // expédiée exclue
  expect(callTool("chercher_pj", { texte: "papeterie", expedies: true }, DATA, me, T0).text).toContain("PJ902");
  const dep = callTool("departs", { du: "2026-11-01", au: "2026-12-31" }, DATA, me, T0).text;
  expect(dep).toContain("2 (dont 1 déjà expédiée)");
  const ret = callTool("retards", {}, DATA, me, T0).text;
  expect(ret).toContain("PJ903"); expect(ret).toContain("(+12 j)"); expect(ret.indexOf("PJ903")).toBeLessThan(ret.indexOf("PJ901-1"));
  expect(callTool("retards", { a_expliquer: true }, DATA, me, T0).text).toContain("reste 6 j");
  expect(dw("2027-02-01", T0)).toBe("1 févr. 2027");
});
