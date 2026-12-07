// v741 : blocs graphique, validation et schéma du livret de configuration
import { blockOf, chartPt, chartAdd, chartDel, chartMax, schAdd, schMove, schText, schDel, schLink, checkOf, SCH_W, cleanBook } from "./bookEdit";

test("graphique : points ajoutés, modifiés, retirés (jamais le dernier) et maximum lu", () => {
  let x = blockOf("chart"); expect(x.pts).toHaveLength(3);
  x = chartPt(x, 0, { v: "70" }); x = chartPt(x, 1, { v: "95,5" }); x = chartAdd(x);
  expect(x.pts).toHaveLength(4); expect(chartMax(x)).toBe(95.5);
  x = chartDel(chartDel(chartDel(x, 0), 0), 0); expect(x.pts).toHaveLength(1); expect(chartDel(x, 0).pts).toHaveLength(1);
});

test("schéma : ajout, déplacement borné, texte, flèche posée puis retirée, suppression avec ses flèches", () => {
  let x = blockOf("sch"); const r = schAdd(x, "tag"); x = r.x;
  expect(x.items.find(i => i.id === r.id)).toMatchObject({ k: "tag", text: "1" });
  x = schMove(x, r.id, 5000, -20); expect(x.items.find(i => i.id === r.id)).toMatchObject({ x: SCH_W, y: 0 });
  x = schText(x, "b1", "Évaporateur"); expect(x.items[0].text).toBe("Évaporateur");
  x = schLink(x, "b1", r.id); expect(x.links).toHaveLength(2);
  expect(schLink(x, r.id, "b1").links).toHaveLength(1); expect(schLink(x, "b1", "b1")).toBe(x);
  x = schDel(x, "b1"); expect(x.items.some(i => i.id === "b1")).toBe(false); expect(x.links).toHaveLength(0);
});

test("validation : lue dans l'étape et gardée à l'enregistrement", () => {
  const step = { id: "e1", title: "MD050N", blocks: [{ t: "p", text: "Brancher" }, { t: "check", label: "Tension", expect: "400 V" }] };
  expect(checkOf(step)).toMatchObject({ label: "Tension" }); expect(checkOf({ blocks: [] })).toBeNull();
  const b = cleanBook({ chapters: [{ id: "c1", title: "Hardware", steps: [step] }] });
  expect(b.chapters[0].steps[0].blocks.map(x => x.t)).toEqual(["p", "check"]);
});
