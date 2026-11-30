// v614 : synthèse du lundi par chef de projet
import { cdpWeeklyReport, snapshotOf, chefOf, weekKey, cdpHtml, cdpText, cdpSubject } from "./cdpWeekly";

const T0 = "2026-11-30", PREV = "2026-11-23";
const ctx = () => ({
  today: T0,
  chefs: ["Emmy", "Clément"],
  base: { PJ901: { chefProjet: "Emmy BOURELLY", nomProjet: "Papeterie" }, PJ903: { chefProjet: "Clément MARTOUZET", nomProjet: "Biogaz" }, PJ950: { chefProjet: "Autre CHEF" } },
  sync: {}, over: { PJ905: { chefProjet: "Emmy Bourelly", nomProjet: "Fonderie",
    weeks: { "2026-48": { feux: { planning: "green" } }, "2026-49": { feux: { planning: "yellow" } } },
    actions: [{ id: "a", text: "Relancer le client", done: true, doneAt: "2026-11-26T10:00:00Z" }], mitigations: [{ id: "m", risk: "Banc 2 indisponible", createdAt: "2026-11-25" }] } },
  rows: [
    { pj: "PJ901", arrivee: "2026-10-01", tests: "2026-12-08", depart: "2026-12-19" },
    { pj: "PJ903-1", arrivee: "2026-11-01", tests: "2026-12-15", depart: "2027-01-05" },
    { pj: "PJ905", arrivee: "2026-09-01", tests: "2026-11-28", depart: "2026-12-10" },
    { pj: "PJ950", depart: "2026-12-01" },
  ],
  etat: { PJ901: "ELEC", PJ903: "MONTAGE", "PJ903-1": "MONTAGE", PJ905: "TESTS" },
  initial: [{ pj: "PJ901", depart: "2026-12-05" }],
  delays: { PJ901: [{ type: "Fournisseur", days: 5, note: "Échangeurs en retard", date: "2026-11-25T09:00:00Z" }] },
  comments: { PJ905: [{ author: "Camille", text: "Client présent le 03/12", date: "2026-11-27T08:00:00Z" }, { author: "X", text: "privé", date: "2026-11-27T09:00:00Z", private: true }] },
  livrables: [{ id: "l1", pj: "PJ903", nom: "Manuel", livre: true, livreAt: "2026-11-26" }],
  cashin: { rows: [
    { id: "c1", pj: "PJ905", jalon: "FAT 40 %", montant: 182000, factReelle: "2026-11-26", encPrevue: "2026-12-26", delai: 30 },
    { id: "c2", pj: "PJ903", jalon: "Appro", montant: 282000, factReelle: "2026-10-01", encReelle: "2026-11-24" },
    { id: "c3", pj: "PJ901", jalon: "Livraison", montant: 72000, factReelle: "2026-10-26", encPrevue: "2026-11-25", delai: 30 },
  ] },
});

test("clé de semaine et chef de projet (correction du site, puis base, préfixe)", () => {
  expect(weekKey(T0)).toBe("2026-49");
  const c = ctx();
  expect(chefOf("PJ905", c)).toBe("Emmy Bourelly");
  expect(chefOf("PJ903-1", c)).toBe("Clément MARTOUZET");
});

test("première synthèse : sans photo, pas de dates ; retards, commentaires, point, livrables et finance de la semaine", () => {
  const rep = cdpWeeklyReport(ctx());
  expect(rep.first).toBe(true);
  const emmy = rep.chefs[0], clem = rep.chefs[1];
  expect(emmy.n).toBe(2);
  expect(clem.n).toBe(1);
  const p901 = emmy.changed.find(p => p.pj === "PJ901");
  expect(p901.items.find(i => i.t === "Retard").text).toMatch(/\+5 j Fournisseur.*reste 9 j/);
  expect(p901.items.find(i => i.t === "Finance").text).toMatch(/retard de 5 j/);
  const p905 = emmy.changed.find(p => p.pj === "PJ905");
  expect(p905.items.find(i => i.t === "Commentaires").text).toMatch(/^1 nouveau/);
  expect(p905.items.find(i => i.t === "Point").text).toMatch(/Planning bon → vigilance.*1 action\(s\) close\(s\).*1 nouveau\(x\) risque/);
  expect(p905.items.find(i => i.t === "Finance").text).toMatch(/FAT 40 % facturé le 26\/11/);
  const p903 = clem.changed[0];
  expect(p903.items.find(i => i.t === "Finance").text).toMatch(/Appro payé le 24\/11/);
  expect(p903.items.find(i => i.t === "Point").text).toMatch(/« Manuel » livré/);
  expect(rep.nums).toEqual({ pushed: 0, delayDays: 5, fin: 2, newLate: 1 });
});

test("avec la photo du lundi précédent : dates et état comparés, départ repoussé compté", () => {
  const c = ctx(), snap = snapshotOf(c);
  snap.PJ901 = { ...snap.PJ901, depart: "2026-12-12", tests: "2026-12-01" };
  snap.PJ905 = { ...snap.PJ905, etat: "ELEC" };
  const rep = cdpWeeklyReport({ ...c, prev: { at: PREV + "T10:00:00Z", snap } });
  expect(rep.first).toBe(false);
  expect(rep.from).toBe(PREV);
  const p901 = rep.chefs[0].changed.find(p => p.pj === "PJ901");
  expect(p901.items[0].t).toBe("Dates");
  expect(p901.items[0].text).toBe("Tests 01/12 → 08/12 (+7 j) · Départ 12/12 → 19/12 (+7 j)");
  expect(rep.chefs[0].changed.find(p => p.pj === "PJ905").items.find(i => i.t === "État").text).toBe("Montage élec → Tests");
  expect(rep.nums.pushed).toBe(1);
});

test("mail : objet, HTML échappé, texte", () => {
  const c = ctx(); c.comments.PJ905[0].text = "<script>alert(1)</script>";
  const rep = cdpWeeklyReport(c);
  expect(cdpSubject(rep)).toBe("Synthèse du lundi S49 · Emmy : 2 projets sur 2 ont bougé · Clément : 1 projet sur 1 a bougé");
  const h = cdpHtml(rep, { appUrl: "https://exemple.test" });
  expect(h).not.toMatch(/<script>/);
  expect(h).toMatch(/Première synthèse/);
  expect(cdpText(rep)).toMatch(/Emmy : 2 projet\(s\) avec du changement sur 2/);
});
