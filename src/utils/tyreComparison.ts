import { catalogueHref } from "./catalogueState.mjs";
import type { BranchKey } from "../data/business";
import { checkSet, cities, setLocation, setPrice, type StockSource, type TyreStock } from "./tyreStock.ts";
import { isAxleSingle } from "../data/staggeredTyres.ts";
import type { TyreMatch } from "../lib/tyreSizes";
import { normalizeTyreSize } from "./tyreResultsRoute.ts";
import { sizePath } from "./sizePages.ts";

export const MAX_COMPARE = 3;

// Match the space reserved in the server-rendered list to the interactive bar.
export function comparisonControls(count: number, ar: boolean) {
  const showAll = count <= MAX_COMPARE;
  const label = (ar ? "قارن الكل" : "Compare all") + " (" + count + ")";
  const guide = showAll
    ? (ar ? "أو حدد الإطارات أدناه" : "Or select tyres below")
    : (ar ? "اختر إطارين أو ثلاثة للمقارنة." : "Select two or three tyres to compare.");
  return { showAll, label, guide };
}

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

// The public index needs to know when two or three tyres are available,
// without exposing the exact branch quantity or pooling different branches.
export function pairAvailability(p: StockSource) {
  const hasPair = (city: BranchKey) => p.product_branch_availability?.some(row =>
    row.branch_id === city && ["in_stock", "limited"].includes(row.availability_status)
    && Number.isSafeInteger(row.quantity) && Number(row.quantity) >= 2) ?? false;
  return {sharjah:hasPair("sharjah"), dubai:hasPair("dubai")};
}

type PairSource = Pick<TyreMatch, "stock" | "pairStock">;
export function totalStock(p: PairSource, pairs: boolean): TyreStock {
  if (!pairs || !p.pairStock) return p.stock;
  return {sharjah:p.pairStock.sharjah ? "set" : null, dubai:p.pairStock.dubai ? "set" : null};
}

function pairPrice(stock: TyreStock, fils: number, scope: BranchKey | "all") {
  return Number.isSafeInteger(fils * 2) && fils > 0 && cities.some(city =>
    (scope === "all" || city === scope) && stock[city] === "set") ? fils * 2 / 100 : null;
}

export function pairSummary(p: PairSource, unit: number, ar: boolean, format: (n: number) => string, scope: BranchKey | "all" = "all") {
  const stock = totalStock(p, true);
  const pair = pairPrice(stock, Math.round(unit * 100), scope);
  if (pair === null) return checkSet(ar);
  return [format(pair), scope === "all" && setLocation(stock, ar)].filter(Boolean).join(" · ");
}

// Keep every comparison column on the same quantity, including mixed selections.
export function comparePairs(items: readonly TyreMatch[]) {
  return items.some(p => isAxleSingle(p.slug));
}

// Calculate totals in fils, as in the website order flow. A missing or private
// price is never zero, never the cheapest, and never included in a difference.
export function comparisonPrices(items: readonly TyreMatch[], scope: BranchKey | "all" = "all") {
  const pairs = comparePairs(items);
  const stocks = items.map(item => totalStock(item, pairs));
  const units = items.map(item => {
    const price = Math.round(Number(item.price) * 100);
    return item.priceVisible && Number.isSafeInteger(price) && price > 0 ? price : null;
  });
  const known = units.filter((n): n is number => n !== null);
  const low = Math.min(...known);
  const hasSpread = known.some(n => n !== low);
  // Compare totals only when the chosen quantity is available at a shared branch.
  const sharedBranch = cities.some(city => (scope === "all" || city === scope)
    && stocks.every((stock, i) => units[i] === null || stock[city] === "set"));
  return units.map((unit, i) => ({
    unit: unit === null ? null : unit / 100,
    total: unit === null ? null : pairs ? pairPrice(stocks[i], unit, scope) : setPrice(stocks[i], unit / 100, scope),
    difference: !sharedBranch || unit === null || known.length < 2 ? null : (unit - low) * (pairs ? 2 : 4) / 100,
    lowest: hasSpread && unit === low,
  }));
}
