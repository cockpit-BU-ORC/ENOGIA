import { PHOTO_STEPS, photoProgress, photosOfShot, freePhotos, safeImgUrl, albumSteps } from "./photos";
import { raiHtml } from "./rai";

const L = [
  { id: "a", step: "tests", shot: "Machine au banc", url: "https://firebasestorage.googleapis.com/v0/b/x/o/a.jpg" },
  { id: "b", step: "tests", shot: "Machine au banc", url: "https://firebasestorage.googleapis.com/v0/b/x/o/b.jpg" },
  { id: "c", step: "tests", shot: "", url: "https://firebasestorage.googleapis.com/v0/b/x/o/c.jpg" },
];

test("v395 : avancement des photos attendues d'une étape (une photo libre ne compte pas)", () => {
  expect(photoProgress(L, "tests")).toEqual({ expected: PHOTO_STEPS.find(s => s.id === "tests").shots.length, done: 1, total: 3 });
  expect(photosOfShot(L, "tests", "Machine au banc").length).toBe(2);
  expect(freePhotos(L, "tests").map(p => p.id)).toEqual(["c"]);
});

test("v395 : seules les adresses Firebase Storage (ou locales de la galerie) entrent dans le PDF, légendes échappées", () => {
  expect(safeImgUrl("javascript:alert(1)")).toBe("");
  expect(safeImgUrl("https://evil.example/x.jpg")).toBe("");
  expect(safeImgUrl(L[0].url)).toBe(L[0].url);
  const h = raiHtml({ R: {}, pass: {}, info: { ref: "PJ900-741-RA001-A" }, photos: [...L, { id: "d", step: "rai", shot: "<img src=x onerror=alert(1)>", url: "javascript:alert(1)" }, { id: "e", step: "rai", shot: "<b>CE</b>", by: "x", url: L[0].url }] });
  expect(h).toMatch(/<h2>Photos<\/h2>/);
  expect(h).not.toMatch(/javascript:/);
  expect(h).not.toMatch(/<b>CE<\/b>/);
  expect(h).toMatch(/&lt;b&gt;CE&lt;\/b&gt;/);
});

test("v768 : l'album ne redemande rien de la RAI ; les anciens moments n'apparaissent que s'ils ont des photos", () => {
  const all = PHOTO_STEPS.flatMap(s => s.shots);
  ["Plaque CE", "Schéma électrique rangé", "Flexible de lub", "Traits de serrage", "Câbles de puissance", "Verrine et antenne 4G", "Plaque fluidique", "Propreté du skid", "Anneaux de levage", "Points de levage"].forEach(sh => expect(all).not.toContain(sh));
  expect(PHOTO_STEPS.every(s => s.when)).toBe(true);
  expect(albumSteps([]).map(s => s.id)).toEqual(["recep", "rai", "tests", "pack", "mes"]);
  expect(albumSteps([{ step: "elec", shot: "Armoire ouverte" }]).map(s => s.id)).toContain("elec");
  expect(photoProgress([{ step: "elec", shot: "Armoire ouverte" }], "elec")).toEqual({ expected: 0, done: 0, total: 1 });
});
