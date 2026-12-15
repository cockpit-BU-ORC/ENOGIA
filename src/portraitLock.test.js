import { turnOf, holdPortrait } from "./portraitLock";
const mm = coarse => { window.matchMedia = () => ({ matches: coarse }); };
test("turnOf : rien sur ordinateur, l'angle inverse au téléphone couché", () => {
  mm(false); window.orientation = 90; expect(turnOf()).toBe(0);
  mm(true); window.orientation = 90; expect(turnOf()).toBe(-90);
  window.orientation = -90; expect(turnOf()).toBe(90);
  window.orientation = 0; expect(turnOf()).toBe(0);
  delete window.orientation;
});
test("holdPortrait : sans écran tactile, rien n'est demandé", async () => {
  mm(false); const h = holdPortrait(); expect(await h.locked).toBe(false); h.release();
});
