import { catalogueHref } from "./catalogueState.mjs";
import type { BranchKey } from "../data/business";
import { cities, setPrice } from "./tyreStock.ts";
import type { TyreMatch } from "../lib/tyreSizes";
import { normalizeTyreSize } from "./tyreResultsRoute.ts";
import { sizePath } from "./sizePages.ts";

export const MAX_COMPARE = 3;

export function isCatalogueTyreAvailable(product: TyreMatch): boolean {
  return cities.some(branch => !!product.stock[branch]);
}

// Always resolve slugs against the latest visible records for a single size.
// A bookmarked comparison cannot resurrect unavailable products or old prices.
export function candidates(products: readonly TyreMatch[]) {
  const unique = new Map<string, TyreMatch>();
  for (const p of products) {
    if (p.slug && isCatalogueTyreAvailable(p)) unique.set(p.slug, p);
  }
  return [...unique.values()].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
}

export function initialSelection(choices: TyreMatch[], param: string | null): TyreMatch[] {
  if (!param || choices.length < 2) return [];
  if (param === "all") return choices.length <= MAX_COMPARE ? choices.slice() : [];
  const bySlug = new Map(choices.map(item => [item.slug, item]));
  const picked: TyreMatch[] = [];
  for (const slug of new Set(param.split(","))) {
    const p = bySlug.get(slug);
    if (p) picked.push(p);
    if (picked.length === MAX_COMPARE) break;
  }
  return picked;
}

// Start at the featured item when there are too many options to show together.
export function compareUrl(ar: boolean, size: string, count: number, slug: string) {
  const key = normalizeTyreSize(size);
  if (count < 2 || !key) return "";
  return catalogueHref(sizePath(ar, key), count <= MAX_COMPARE ? { compare:"all" } : { pick:slug });
}

export function compareGroups(matches: Record<string, TyreMatch[]>) {
  const groups = new Map<string, { size: string; count: number }>();
  for (const [size, matchesForSize] of Object.entries(matches)) {
    const list = candidates(matchesForSize).filter(item=>!item.kit);
    if (list.length > 1) {
      for (const item of list) groups.set(item.slug, { size, count: list.length });
    }
  }
  return groups;
}

// Calculate totals in fils, as in the website order flow. A missing or private
// price is never zero, never the cheapest, and never included in a difference.
export function comparisonPrices(items: readonly TyreMatch[], scope: BranchKey | "all" = "all") {
  const units = items.map(item => {
    const price = Math.round(Number(item.price) * 100);
    return item.priceVisible && Number.isSafeInteger(price) && price > 0 ? price : null;
  });
  const known = units.filter((n): n is number => n !== null);
  const low = Math.min(...known);
  const hasSpread = known.some(n => n !== low);
  // Never quote a saving for four when the shopper cannot compare full
  // sets at a single branch. Unit-price comparisons remain useful.
  const sharedBranch = cities.some(city => (scope === "all" || city === scope)
    && items.every((item, i) => units[i] === null || item.stock[city] === "set"));
  return units.map((unit, i) => ({
    unit: unit === null ? null : unit / 100,
    total: unit === null ? null : setPrice(items[i].stock, unit / 100, scope),
    difference: !sharedBranch || unit === null || known.length < 2 ? null : (unit - low) * 4 / 100,
    lowest: hasSpread && unit === low,
  }));
}
