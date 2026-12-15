import { hasApprovedPair } from "./porscheTyres.ts";
import type { TyreMatch } from "../lib/tyreSizes";
import { setPrice, tyreStock, type StockSource } from "./tyreStock.ts";

// Stable public URLs for the reviewed first group. Stock changes refresh the
// listings, but must not create new SEO routes or break saved customer links.
export const reviewedSizes = [
  "175/65R14", "215/60R17", "225/40R19", "235/35R19", "235/40R18",
  "235/40R19", "235/45R17", "235/50R19", "245/35R20", "245/40R18",
  "245/45R18", "255/35R20", "255/45R20", "265/40R21", "265/45R20",
  "265/60R18", "265/70R16", "275/40R20", "275/50R21", "275/60R20",
  "285/35R22", "285/50R20", "285/65R17", "285/70R17", "295/35R21", "295/40R22", "305/30R20",
];

export function sizePath(ar: boolean, size = "") {
  const base = (ar ? "/ar" : "") + "/tyres/size/";
  return size ? base + size.replace("/", "-").toLowerCase() + "/" : base;
}

type RecordData = StockSource & {size_display?: string};

export function sizeGroup(size: string, matches: TyreMatch[], bySlug: Map<string,RecordData>) {
  const seen = new Set<string>();
  const items = matches.flatMap(p => {
    const data = bySlug.get(p.slug);
    if (!data || !p.slug || seen.has(p.slug)) return [];
    const stock = tyreStock(data);
    if (!stock.sharjah && !stock.dubai) return [];
    seen.add(p.slug);
    const fils = Math.round(Number(p.price) * 100);
    const each = p.priceVisible && Number.isSafeInteger(fils) && fils > 0 ? fils / 100 : null;
    const set = each !== null ? setPrice(stock, each) : null;
    const rating = p.load && p.speed === "(Y)" ? `(${p.load}Y)` : [p.load,p.speed].filter(Boolean).join("");
    return [{...p, stock, each, set, rating, marking: data.size_display || size}];
  }).sort((a,b) => (a.each ?? Infinity) - (b.each ?? Infinity)
    || (b.year ?? 0) - (a.year ?? 0) || a.slug.localeCompare(b.slug));
  const brands = [...new Set(items.map(p => p.brandSlug).filter(Boolean))];
  const priced = items.filter(p => p.each !== null);
  // This reviewed size includes a dedicated comparison of two distinct Porsche approvals.
  const approvedPair = hasApprovedPair(size, priced);
  const indexable = approvedPair || new Set(priced.map(p => p.brandSlug).filter(Boolean)).size >= 3;
  return {size, items, approvedPair, indexable, brandCount:brands.length,
    low:priced[0]?.each, high:priced.at(-1)?.each, rim:Number(size.split("R")[1])};
}
export type SizeGroup = ReturnType<typeof sizeGroup>;
