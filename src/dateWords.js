// v772 (audit Projets) : une date s'écrit en mots — « 29 déc. », l'année seulement si ce n'est pas l'année en cours.
export function dateWords(iso, empty = "—") {
  if (!iso) return empty;
  const s = String(iso), d = new Date(s.length === 10 ? s + "T12:00:00" : s);
  if (isNaN(d)) return empty;
  const o = { day: "numeric", month: "short" };
  if (d.getFullYear() !== new Date().getFullYear()) o.year = "numeric";
  return d.toLocaleDateString("fr-FR", o);
}
