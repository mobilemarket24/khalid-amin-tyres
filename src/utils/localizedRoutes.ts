// English public paths are unprefixed. Only these route families have an Arabic counterpart.
const workshopPath = /^\/car-service-dubai\/(?:(?:[a-z-]+|oil-filter\/(?:castrol-[a-z0-9-]+|grade\/\d{1,2}w-\d{2}|vehicle\/[a-z-]+))\/)?$/;
const catalogPath = /^\/(?:products|tyres|rims)\/[^/]+\/$/;
const sizePath = /^\/tyres\/size\/(?:\d{3}-\d{2,3}r\d{2}\/)?$/;
const patrolPath = /^\/tyres-(?:dubai|sharjah)\/nissan-patrol\/$/;
const localServicePath = /^\/(?:tyres|rims|wheel-alignment|wheel-balancing)-(?:dubai|sharjah)\/$/;
const companyPath = /^\/(?:about|contact|privacy)\/$/;

export function getLocalizedRoutes(pathname: string) {
  const normalized = pathname.endsWith("/") ? pathname : pathname + "/";
  const isAr = normalized.startsWith("/ar/");
  const en = isAr ? normalized.slice(3) : normalized;
  if (en !== "/" && en !== "/tyres/pirelli/oe-markings/" && en !== "/rims/" && en !== "/tyre-results/" && en !== "/car-battery-dubai/" && en !== "/mobile-tyre-fitting-sharjah/" && en !== "/mobile-tyre-fitting-dubai/" && !sizePath.test(en) && !patrolPath.test(en) && !workshopPath.test(en) && !catalogPath.test(en) && !localServicePath.test(en) && !companyPath.test(en)) return null;
  return { en, ar: "/ar" + en, current: normalized, isAr };
}

export function localizePath(path: string, isAr: boolean): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const suffixAt = path.search(/[?#]/);
  const pathname = suffixAt < 0 ? path : path.slice(0, suffixAt);
  const pair = getLocalizedRoutes(pathname);
  if (!pair) return path;
  return (isAr ? pair.ar : pair.en) + (suffixAt < 0 ? "" : path.slice(suffixAt));
}
