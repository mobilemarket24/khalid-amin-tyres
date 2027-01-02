import type { SizeGroup } from "./sizePages.ts";
import { cash } from "../data/localMarket.ts";
import { brandTips } from "../data/brandTips.ts";
import { brandSearchCopy } from "../data/brandSearchCopy.ts";

type Item = SizeGroup["items"][number];
export type DubaiPrice = {
  size: string;
  item: Item;
  each: number;
  four: number | null;
  alternatives: number;
};

// Only promote a matching size, model and total for four identical tyres.
// A lower single-tyre price may have insufficient stock for a full set.
export function dubaiBrandSets(rows: DubaiPrice[]) {
  const sets = new Map<string, DubaiPrice & { four: number }>();
  for (const row of rows) {
    const {item, four} = row;
    if (item.kit || !item.brandSlug || !item.model?.trim() || !item.priceVisible ||
        item.stock.dubai !== "set" || four == null || !Number.isFinite(four) || four <= 0) continue;
    const best = sets.get(item.brandSlug);
    if (!best || four < best.four ||
        (four === best.four && (item.year ?? 0) > (best.item.year ?? 0))) {
      sets.set(item.brandSlug, {...row, four});
    }
  }
  return sets;
}

// Keep product, size and branch pages on the same published catalogue.
// A price for four from the other shop is not a Dubai offer.
export function dubaiPrices(groups: SizeGroup[], brand?: string): DubaiPrice[] {
  return groups.flatMap(group => {
    const local = group.items.filter(p => p.stock.dubai && p.brandSlug && p.brandName);
    return local.flatMap(item => {
      if ((brand && item.brandSlug !== brand) || !item.priceVisible ||
        item.each == null || !Number.isFinite(item.each) || item.each <= 0) return [];
      const four = item.stock.dubai === "set" ? item.set : null;
      const alternatives = new Set(local.filter(p => p.brandSlug !== item.brandSlug).map(p => p.brandSlug)).size;
      return [{size: group.size, item, each: item.each, four, alternatives}];
    });
  });
}

// Show two different brands at each size, never substitute another size.
// The order of the examples is editorial, prices and stock are not.
const pairs = [
  ["215/55R17","zeetex","yokohama"],
  ["265/60R18","dunlop","goodyear"],
  ["235/40R19","bridgestone","pirelli"],
  ["255/35R20","michelin","pirelli"],
  ["275/60R20","arroyo","bridgestone"],
  ["275/50R21","kumho","continental"]
];
export function dubaiExamples(rows: DubaiPrice[], activeBrands: Set<string>) {
  return pairs.flatMap(([size, first, second]) => {
    const pool = rows.filter(r => r.size === size && r.four != null && activeBrands.has(r.item.brandSlug!));
    const a = pool.find(r => r.item.brandSlug === first) ?? pool[0];
    const b = pool.find(r => r.item.brandSlug === second && r.item.brandSlug !== a?.item.brandSlug)
      ?? pool.find(r => r.item.brandSlug !== a?.item.brandSlug);
    return a && b ? [a, b].sort((x,y) => x.each-y.each) : [];
  });
}

export function dubaiGuide(groups: SizeGroup[], slug: string, name: string, ar: boolean) {
  const rows = dubaiPrices(groups, slug);
  if (!rows.length) return null;
  const tip = brandTips[slug];
  const featured = tip?.slugs.map(s => rows.find(r => r.item.slug === s)) ?? [];
  const matches = featured.length > 0 && featured.every(Boolean);
  const examples = matches ? featured as DubaiPrice[] : [];
  const cheapest = rows.reduce((a,b) => a.each <= b.each ? a : b);
  // Keep the guide short. The complete filterable catalogue sits above it.
  const order = [...new Set([...examples, cheapest])];
  for (const row of rows) {
    if (order.length >= 4) break;
    if (row.four && !order.some(x => x.size === row.size)) order.push(row);
  }
  const min = cash(cheapest.each,ar);
  const model = cheapest.item.model?.trim();
  const product = (model && model.length <= 34 ? model+" " : "") + cheapest.item.marking;
  const price = (rows.every(r => r.each === cheapest.each) ? "" : ar ? "من " : "From ") + min;
  // Only name both shops next to a starting price available at both.
  const both = rows.some(r => r.each===cheapest.each && r.item.stock.sharjah);
  const city = ar ? (both ? "دبي والشارقة" : "دبي") : (both ? "Dubai & Sharjah" : "Dubai");
  const size = rows.length===1 ? cheapest.item.marking+" · " : "";
  const copy = brandSearchCopy(slug, ar);
  const subject = copy
    ? (ar ? "أسعار إطارات "+name+" في " : name+" Tyre Prices in ")
    : (ar ? "إطارات "+name+" في " : name+" Tyres in ");
  const title = subject+city+" | "+size+price;
  const unit = ar ? min+" للإطار" : min+" per tyre";
  const set = cheapest.four ? (ar ? " أو "+cash(cheapest.four,true)+" للطقم" : " or "+cash(cheapest.four,false)+" for four") : "";
  const more = ar ? "التركيب والترصيص مجاناً في القوز. أكّد الكمية قبل الزيارة." :
    "Free fitting and balancing in Al Quoz. Confirm quantity before visiting.";
  const detail = ar ? "إطارات "+name+" في دبي. "+product+" بسعر "+unit :
    name+" "+product+" in Dubai at "+unit;
  // Keep the same space reserved for the CTA, so changing copy never changes
  // which catalogue totals are shown in the description.
  const description = detail + (detail.length+set.length+more.length<=158 ? set : "") + ". " + (copy?.next ?? more);
  return {order, offer:dubaiBrandSets(rows).get(slug), tip:matches ? (ar ? tip.ar : tip.en) : "", meta:{title, description}};
}
