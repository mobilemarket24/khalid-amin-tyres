import { catalogueHref, readCatalogueUrl } from "./catalogueState.mjs";
// Only carry public catalogue choices. The receiving form rechecks availability.
export function translatedOrder(
  href: string, branch: string, units: number, reviewing: boolean,
) {
  const target = readCatalogueUrl(href);
  target.search = "";
  if (branch === "dubai" || branch === "sharjah") target.searchParams.set("branch", branch);
  if (Number.isSafeInteger(units) && units > 0) target.searchParams.set("units", String(units));
  if (target.hash !== "#on-car") target.hash = reviewing ? "order" : "";
  return catalogueHref(target);
}
