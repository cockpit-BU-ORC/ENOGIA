import { digestPeople, weekOf, digestFor, digestSubject, digestText, digestHtml } from "./digest";

const today = "2026-11-20";
const comments = { PJ901: [{ author: "Sam <b>", text: "Confirmer la date & l'heure", date: "2026-11-15", mentions: ["alex@enogia.com"], ask: { to: ["alex@enogia.com"], due: "2026-11-18" } },
  { author: "Sam", text: "Fait", date: "2026-11-10", ask: { to: ["alex@enogia.com"], due: "2026-11-12", st: "fait" } }] };
const rai = { PJ902: { actions: [{ id: "a1", t: "Plaque CE absente", bloq: true, pole: "PROD", done: "", due: "2026-11-25" }] } };
const rows = [{ pj: "PJ903", gamme: "20LT", etat: "TESTS", tests: "2026-11-23", depart: "2026-12-20" }, { pj: "PJ904", gamme: "180LT", etat: "PACKAGING", tests: "2026-11-01", depart: "2026-11-27T00:00:00Z" },
  { pj: "PJ905", etat: "SHIPPED", depart: "2026-11-21" }, { pj: "PJ906", etat: "SLOT_LIBRE", depart: "2026-11-21" }];

test("personnes : adresses @enogia.com non retirées", () => {
  expect(digestPeople({ byEmail: { a: { email: "Alex@enogia.com", name: "Alex Moreau", pole: "PROD" }, b: { email: "x@gmail.com" }, c: { email: "old@enogia.com", removed: true } } })).toEqual([{ email: "alex@enogia.com", name: "Alex Moreau", pole: "PROD" }]);
});

test("semaine de l'atelier : tests et départs sous 7 jours, sans les machines expédiées ni les créneaux libres", () => {
  expect(weekOf(rows, today)).toEqual({ tests: [{ pj: "PJ903", gamme: "20LT", date: "2026-11-23" }], departs: [{ pj: "PJ904", gamme: "180LT", date: "2026-11-27" }] });
});

test("résumé d'une personne : demandes ouvertes, retards en tête, action de RAI de son pôle", () => {
  const d = digestFor({ email: "alex@enogia.com", name: "Alex Moreau", pole: "PROD" }, { comments, rai, rows, today });
  expect(d.dem.map(q => [q.pj, q.late, q.src])).toEqual([["PJ901", 2, "com"], ["PJ902", 0, "rai"]]);
  expect(d.late).toBe(1);
  expect(digestSubject(d)).toBe("Cockpit : 2 demandes vous attendent, dont 1 en retard");
  const t = digestText(d, { appUrl: "https://exemple.fr" });
  expect(t).toContain("Bonjour Alex,");
  expect(t).toContain("- PJ901 : Confirmer la date & l'heure (Sam <b> · pour le 18/11, 2 j de retard)");
  expect(t).toContain("- PJ902 : Plaque CE absente (RAI, bloquante · pour le 25/11)");
  expect(t).toContain("Départs sous 7 jours : PJ904 le 27/11");
  const h = digestHtml(d, { appUrl: "https://exemple.fr" });
  expect(h).toContain("Confirmer la date &amp; l&#39;heure");
  expect(h).toContain("Sam &lt;b&gt;");
  expect(h).not.toContain("Sam <b>");
  expect(h).toContain("https://exemple.fr/?p=demandes");
});

test("personne sans demande : rien à envoyer", () => {
  const d = digestFor({ email: "noa@enogia.com", name: "", pole: "" }, { comments, rai, rows, today });
  expect(d.dem).toEqual([]);
  expect(digestText(d, { appUrl: "u" })).toContain("Aucune demande ne vous attend.");
});
