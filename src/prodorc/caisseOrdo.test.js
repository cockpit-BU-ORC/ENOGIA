import { gammeModel, ordoPjs, ordoOrder, movePrio, ordoCrates, longOf, pjCrateId } from "./caisseModel";

const IDS = ["eno180ltv3", "eno180mtv3", "eno100ltv3", "eno40ltv3"];
test("v630 : gamme de l'ordo → gamme de la checklist", () => {
  expect(gammeModel("180LTV3", IDS)).toBe("eno180ltv3");
  expect(gammeModel("180LT SW", IDS)).toBe("eno180ltv3");
  expect(gammeModel("180MTV3", IDS)).toBe("eno180mtv3");
  expect(gammeModel("20LT", IDS)).toBeNull();
});
const bom = { eno180ltv3: { ver: "A", lines: [["Visserie", "", "Vis M8x30", "E1", "", "", 4, ""]] }, eno100ltv3: { ver: "A", lines: [["Visserie", "", "Vis M8x30", "E1", "", "", 4, ""]] } };
const stock = [{ id: "a1", ref: "E1", designation: "Vis M8x30", qty: 6 }];
const rows = [{ pj: "PJ902", gamme: "100LTV3", arrivee: "2026-12-20", etat: "NOT ORDERED" }, { pj: "PJ901", gamme: "180LTV3", arrivee: "2026-12-08", etat: "MONTAGE" },
  { pj: "PJ903", gamme: "180LTV3", arrivee: "2027-06-01", etat: "NOT ORDERED" }, { pj: "PJ800", gamme: "180LTV3", arrivee: "2026-12-01", etat: "SHIPPED" }];
const today = "2026-12-01";
test("v630 : PJ de l'ordo dans l'ordre des arrivées (12 semaines, pas les expédiés)", () => {
  expect(ordoPjs({ rows, bom, today }).map(x => x.pj)).toEqual(["PJ901", "PJ902"]);
});
test("v630 : priorité à la main, nouveaux PJ insérés à leur place", () => {
  const list = ordoPjs({ rows, bom, today });
  expect(ordoOrder(list, {})).toEqual(["PJ901", "PJ902"]);
  expect(ordoOrder(list, { _ordo: { order: ["PJ902"] } })).toEqual(["PJ901", "PJ902"]);
  expect(movePrio(["PJ901", "PJ902"], "PJ902", -1)).toEqual(["PJ902", "PJ901"]);
});
test("v630 : prête à J-14, stock réservé dans l'ordre de priorité, caisse retirée", () => {
  let R = ordoCrates({ rows, bom, stock, cfg: {}, data: {}, today });
  expect(R.crates.map(c => [c.pj, c.due, c.state, c.miss.length])).toEqual([["PJ901", "2026-11-24", "late", 0], ["PJ902", "2026-12-06", "todo", 1]]);
  R = ordoCrates({ rows, bom, stock, cfg: { _ordo: { order: ["PJ902", "PJ901"] } }, data: {}, today });
  expect(R.crates.map(c => [c.pj, c.miss.length, c.manual])).toEqual([["PJ902", 0, true], ["PJ901", 1, true]]);
  const data = { [pjCrateId("PJ901")]: { pj: "PJ901", gamme: "eno180ltv3", ver: "A", checked: { 0: { at: "x" } } } };
  R = ordoCrates({ rows, bom, stock, cfg: { _ordo: { removed: ["PJ902"] } }, data, today });
  expect(R.crates.map(c => [c.pj, c.state])).toEqual([["PJ901", "ready"]]); expect(R.removed.map(x => x.pj)).toEqual(["PJ902"]);
});
test("v630 : appros longs (seuil en semaines), livraison après la date « prête pour le »", () => {
  const ap = { PJ901: [{ des: "Échangeur", lt: 70, statut: "livre", livraison: "2026-11-18" }, { des: "Variateur", lt: 84, statut: "attente", livraison: "2026-12-28" }, { des: "Vis", lt: 5 }] };
  const L = longOf(ap, "PJ901", 6, "2026-12-22");
  expect(L.map(a => [a.des, a.late])).toEqual([["Variateur", true], ["Échangeur", false]]);
});
