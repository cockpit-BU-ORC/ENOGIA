// v828 : adresses dont s'occupe le service worker d'une version du site (production /ENOGIA, bêta /ENOGIA/beta).
// La production et la bêta partagent le domaine : la production laisse passer tout ce qui est sous /beta.
export function swMine(path, base) {
  const b = String(base || "").replace(/\/$/, ""), p = String(path || "");
  if (b && p !== b && !p.startsWith(b + "/")) return false;
  if (!/\/beta$/.test(b) && (p === b + "/beta" || p.startsWith(b + "/beta/"))) return false;
  return true;
}
