// v543 (demandé : « un widget pour les achats pour leur dire qu'ils doivent faire livrer des ORC à l'atelier en fonction de l'ordo, avec un
// bouton pris en compte ») : machines pas encore à l'atelier dont l'arrivée au planning tombe dans les 6 semaines (ou est dépassée).
// « Pris en compte » est gardé dans planning/achats.livAtelier[pj] = { date, at, by } ; si la date d'arrivée change ensuite, la ligne
// redemande une prise en compte (date changée).
export const AT_ATELIER = ["MONTAGE", "ELEC", "TESTS", "PACKAGING", "SHIPPED", "SLOT_LIBRE"];
export const LIV_WEEKS = 6;
const iso = d => String(d || "").slice(0, 10);
const days = (a, b) => Math.round((new Date(a + "T12:00:00") - new Date(b + "T12:00:00")) / 864e5);
// v545 (« dès que la machine est arrivée par rapport à l'ordo, enlever la ligne ») : une arrivée passée sort de la liste
export function livAtelierList(rows, acks, today) {
  return (rows || []).filter(r => r && r.pj && iso(r.arrivee) && !AT_ATELIER.includes(r.etat) && days(iso(r.arrivee), today) >= 0 && days(iso(r.arrivee), today) <= LIV_WEEKS * 7)
    .map(r => { const a = (acks || {})[r.pj], d = iso(r.arrivee); return { r, d, inDays: days(d, today), ack: a && a.date === d ? a : null, changed: a && a.date !== d ? a.date : null }; })
    .sort((x, y) => (!!x.ack - !!y.ack) || x.d.localeCompare(y.d));
}
