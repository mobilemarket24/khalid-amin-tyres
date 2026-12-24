import { isAxleSingle, matchedKit } from "../data/staggeredTyres.ts";
import { hasApprovedPair } from "./porscheTyres.ts";
import type { TyreMatch } from "../lib/tyreSizes";
import { setPrice, tyreStock, type StockSource } from "./tyreStock.ts";

// Keep published URLs usable for returning customers when stock changes.
// The directory also picks up new sizes from the active catalogue at build time.
export const reviewedSizes = [
  "175/65R14", "175/70R14", "185/65R14", "185/70R14", "185/55R15", "185/60R15",
  "185/65R15", "195/60R15", "195/65R15", "205/55R16", "205/60R16", "205/65R16",
  "215/60R16", "215/65R16", "215/70R16", "225/55R16", "225/60R16", "235/60R16",
  "235/70R16", "265/70R16", "265/75R16", "275/70R16", "205/45R17", "205/50R17",
  "205/55R17", "215/45R17", "215/50R17", "215/55R17", "215/60R17", "225/45R17",
  "225/50R17", "225/55R17", "225/60R17", "235/45R17", "235/55R17", "235/65R17",
  "245/40R17", "245/65R17", "245/70R17", "265/65R17", "265/70R17", "275/65R17",
  "285/65R17", "285/70R17", "215/40R18", "215/55R18", "225/40R18", "225/55R18",
  "225/60R18", "235/40R18", "235/45R18", "235/50R18", "235/55R18", "235/60R18",
  "245/40R18", "245/45R18", "255/40R18", "255/55R18", "255/60R18", "255/70R18",
  "265/35R18", "265/60R18", "275/35R18", "275/65R18", "285/60R18", "225/35R19",
  "225/40R19", "225/45R19", "225/55R19", "235/35R19", "235/40R19", "235/50R19",
  "235/55R19", "245/45R19", "255/30R19", "255/45R19", "255/50R19", "255/55R19",
  "265/40R19", "265/50R19", "275/30R19", "275/35R19", "275/40R19", "295/35R19",
  "235/30R20", "235/35R20", "245/35R20", "245/40R20", "245/45R20", "255/35R20",
  "255/40R20", "255/45R20", "265/40R20", "265/45R20", "265/50R20", "275/30R20",
  "275/35R20", "275/40R20", "275/45R20", "275/50R20", "275/55R20", "275/60R20",
  "285/35R20", "285/40R20", "285/50R20", "295/35R20", "305/30R20", "315/35R20",
  "345/30R20", "245/35R21", "265/35R21", "265/40R21", "275/35R21", "275/45R21",
  "275/50R21", "295/35R21", "295/40R21", "325/30R21", "345/25R21", "265/35R22",
  "275/35R22", "275/45R22", "285/35R22", "285/45R22", "295/40R22", "315/30R22", "315/35R22",
  "275/35R23", "285/35R23", "285/40R23", "315/30R23", "325/30R23", "325/35R23", "295/35R24",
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
    const stock = p.kit ? p.stock : tyreStock(data);
    if (!stock.sharjah && !stock.dubai) return [];
    seen.add(p.slug);
    const fils = Math.round(Number(p.price) * 100);
    const each = !p.kit && p.priceVisible && Number.isSafeInteger(fils) && fils > 0 ? fils / 100 : null;
    // A stock of four axle tyres does not constitute a front/rear kit.
    const set = each !== null && !isAxleSingle(p.slug) ? setPrice(stock, each) : null;
    const rating = p.load && p.speed === "(Y)" ? `(${p.load}Y)` : [p.load,p.speed].filter(Boolean).join("");
    const pairAt = (city: "dubai" | "sharjah") => !p.kit && (stock[city] === "set" ||
      (stock[city] === "limited" && (data.product_branch_availability?.find(row => row.branch_id === city)?.quantity ?? 0) >= 2));
    const pairStock = {dubai: pairAt("dubai"), sharjah: pairAt("sharjah")};
    const pair = each !== null && (pairStock.dubai || pairStock.sharjah) ? fils * 2 / 100 : null;
    return [{...p, price:each, stock, each, pair, pairStock, set, rating, marking: p.kit ? size : data.size_display || size}];
  }).sort((a,b) => (a.each ?? Infinity) - (b.each ?? Infinity)
    || (b.year ?? 0) - (a.year ?? 0) || a.slug.localeCompare(b.slug));
  const brands = [...new Set(items.map(p => p.brandSlug).filter(Boolean))];
  const priced = items.filter(p => p.each !== null);
  // This reviewed size includes a dedicated comparison of two distinct Porsche approvals.
  const approvedPair = hasApprovedPair(size, priced);
  // A single offer can support a useful guide when customers can match the
  // service description and see a real unit price. Never index empty inventory.
  const detailed = priced.some(p => p.brandSlug && p.brandName && p.model && p.title && p.load && p.speed);
  const indexable = items.some(p=>p.kit?.total) || detailed || approvedPair || new Set(priced.map(p => p.brandSlug).filter(Boolean)).size >= 3;
  return {size, items, approvedPair, indexable, brandCount:brands.length,
    low:priced[0]?.each, high:priced.at(-1)?.each, rim:Number(size.split("R")[1])};
}
export type SizeGroup = ReturnType<typeof sizeGroup>;

// The two 315/30R22 rear options share a year and rating, but use different fronts.
export function kitLabel(slug: string, ar: boolean) {
  const kit = matchedKit(slug);
  if (!kit) return "";
  const vehicle=kit.family==="bmw" ? "BMW" : kit.family==="porsche"
    ? ar ? "بورشه" : "Porsche" : ar ? "مرسيدس GLS" : "Mercedes GLS";
  return vehicle+" "+kit.mark;
}

// A staggered kit is a single catalogue unit. Keep it separate from pairs
// even if four individual tyres happen to cost the same as the kit.
export function branchSizeQuotes(items: SizeGroup["items"], city: "dubai" | "sharjah", mode: "axle" | "all") {
  const quotes: {item: SizeGroup["items"][number]; qty: 1 | 2 | 4; total: number; check?: boolean}[] = [];
  for (const item of items) {
    if (item.kit) {
      if (item.stock[city]==="set" && item.kit.total) {
        quotes.unshift({item,qty:1,total:item.kit.total});
      } else if (item.stock[city]==="check" && item.kit.total && matchedKit(item.slug)) {
        quotes.push({item,qty:1,total:item.kit.total,check:true});
      }
    } else if (mode==="axle" || isAxleSingle(item.slug)) {
      if (item.pairStock[city] && item.pair) quotes.push({item,qty:2,total:item.pair});
    } else if (item.stock[city]==="set" && item.set) {
      quotes.push({item,qty:4,total:item.set});
    }
  }
  return quotes;
}
