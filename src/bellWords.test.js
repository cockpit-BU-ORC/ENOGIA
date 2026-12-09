import { spanWords, whenNotif } from "./components/InboxPage";
import { actionsLate } from "./bellFeed";

test("une période de tests s'écrit en mots", () => {
  expect(spanWords("2026-11-24", "2026-11-28")).toBe("24 → 28 nov.");
  expect(spanWords("2026-11-30", "2026-12-04")).toBe("30 nov. → 4 déc.");
  expect(spanWords("2026-11-24", "")).toBe("24 nov.");
});

test("l'heure d'une notification : minutes, heures, puis le jour", () => {
  const now = new Date(2026, 11, 9, 15, 0).getTime();
  expect(whenNotif(new Date(2026, 11, 9, 14, 0).toISOString(), now)).toBe("il y a 1 h");
  expect(whenNotif(new Date(2026, 11, 9, 14, 45).toISOString(), now)).toBe("il y a 15 min");
  expect(whenNotif(new Date(2026, 11, 8, 9, 0).toISOString(), now)).toBe("hier");
});

test("la pastille de la cloche n'est rouge que pour une demande en retard", () => {
  expect(actionsLate([{ id: "sn", n: 1 }], {})).toBe(false);
  expect(actionsLate([{ id: "sn", n: 1 }, { id: "po", n: 3, late: true }], {})).toBe(true);
});
