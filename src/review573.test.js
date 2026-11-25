// v573 : correctifs de la revue de code (tranche 2) vérifiables sans écran
import { demandesFor } from "./demandes";
import { signRolesOf, launchState, SIGN_ROLES, LEGACY_SIGN_ROLES } from "./launchFab";

test("v573 : une action de RAI d'un ancien pôle arrive au pôle renommé (SCCM → OP)", () => {
  const rai = { PJ901: { actions: [{ id: "a1", t: "Fournir le dossier", pole: "SCCM", due: "2026-12-01", by: "Sam" }] } };
  const me = demandesFor({ comments: {}, rai, me: "op@enogia.com", myName: "Op", pole: "OP" });
  expect(me.inbox.map(x => x.aid)).toEqual(["a1"]);
  const autre = demandesFor({ comments: {}, rai, me: "x@enogia.com", myName: "X", pole: "PROD" });
  expect(autre.inbox).toHaveLength(0);
});

test("v573 : une fiche lancée par les quatre anciens rôles affiche ces rôles", () => {
  const signs = Object.fromEntries(LEGACY_SIGN_ROLES.map(r => [r, { by: "A", at: "2026-10-01" }]));
  expect(signRolesOf({ signs })).toEqual(LEGACY_SIGN_ROLES);
  expect(launchState({ signs }).launched).toBe(true);
  expect(signRolesOf({ signs: { "Responsable projet": { by: "A", at: "x" } } })).toEqual(SIGN_ROLES);
});
