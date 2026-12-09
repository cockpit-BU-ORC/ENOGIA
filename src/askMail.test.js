import { newAskMails, askSubject, askText, askHtml, dayWords } from "./askMail";

const NOW = "2026-12-09T10:00:00.000Z";
const c = (to, extra = {}) => ({ author: "Sam Petit", text: "Caler le NOBO <lundi>", date: "2026-12-09T09:00:00.000Z", ask: { to, due: "2026-12-11", st: "", ...extra } });

test("une nouvelle demande envoie un mail à chaque adresse ENOGIA citée", () => {
  const m = newAskMails({ comments: {} }, { comments: { PJ411: [c(["thomas.d@enogia.com", "x@gmail.com"])] } }, { now: NOW });
  expect(m).toHaveLength(1);
  expect(m[0]).toMatchObject({ to: "thomas.d@enogia.com", pj: "PJ411", from: "Sam Petit", due: "2026-12-11", nudge: false });
});

test("rien de plus quand la demande existe déjà ; un destinataire ajouté reçoit son mail", () => {
  const b = { comments: { PJ411: [c(["a@enogia.com"])] } };
  expect(newAskMails(b, b, { now: NOW })).toHaveLength(0);
  const m = newAskMails(b, { comments: { PJ411: [c(["a@enogia.com", "b@enogia.com"])] } }, { now: NOW });
  expect(m.map(x => x.to)).toEqual(["b@enogia.com"]);
});

test("une relance renvoie le mail à tous ; une demande faite n'envoie rien", () => {
  const b = { comments: { PJ411: [c(["a@enogia.com"])] } };
  const m = newAskMails(b, { comments: { PJ411: [c(["a@enogia.com"], { nudge: NOW })] } }, { now: NOW });
  expect(m).toHaveLength(1); expect(m[0].nudge).toBe(true);
  expect(newAskMails({ comments: {} }, { comments: { PJ411: [c(["a@enogia.com"], { st: "fait" })] } }, { now: NOW })).toHaveLength(0);
});

test("une demande ancienne qui réapparaît (restauration, copie vers la bêta) n'envoie rien", () => {
  const old = { ...c(["a@enogia.com"]), date: "2026-11-01T09:00:00.000Z" };
  expect(newAskMails({ comments: {} }, { comments: { PJ411: [old] } }, { now: NOW })).toHaveLength(0);
});

test("une action de RAI nommée envoie un mail à la personne", () => {
  const a = { id: "a1", t: "Changer le joint", who: "Lou@enogia.com", due: "2026-12-12", at: NOW, bloq: true };
  const m = newAskMails({ rai: { PJ411: { actions: [] } } }, { rai: { PJ411: { actions: [a] } } }, { now: NOW });
  expect(m).toEqual([expect.objectContaining({ to: "lou@enogia.com", src: "rai", bloq: true })]);
});

test("le mail dit qui, quoi, pour quand, et échappe le texte", () => {
  const m = { to: "a@enogia.com", pj: "PJ411", text: "Caler <b>", from: "Sam Petit", due: "2026-12-11", src: "com", nudge: false };
  expect(askSubject(m)).toBe("Cockpit · PJ411 : Sam Petit vous demande quelque chose");
  expect(askText(m, { name: "Thomas Delaire", appUrl: "https://x", today: "2026-12-09" })).toContain("pour le vendredi 11 décembre");
  expect(askHtml(m, { name: "Thomas", appUrl: "https://x", today: "2026-12-09" })).toContain("Caler &lt;b&gt;");
  expect(dayWords("2027-01-04", "2026-12-09")).toBe("lundi 4 janvier 2027");
});

test("une action de RAI ancienne attribuée aujourd'hui envoie son mail (whoAt)", () => {
  const a = { id: "a2", t: "Photo plaque", at: "2026-10-01T09:00:00.000Z" };
  const m = newAskMails({ rai: { PJ411: { actions: [a] } } }, { rai: { PJ411: { actions: [{ ...a, who: "lou@enogia.com", whoAt: NOW }] } } }, { now: NOW });
  expect(m.map(x => x.to)).toEqual(["lou@enogia.com"]);
});
