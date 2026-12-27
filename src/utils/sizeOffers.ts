import { arabicBrandNames } from "../data/brandArabic.ts";
import { isAxleSingle } from "../data/staggeredTyres.ts";
import type { SizeGroup } from "./sizePages.ts";
import { setLocation } from "./tyreStock.ts";
import { tyreMarks } from "./sizeSpecs.ts";

type Item = SizeGroup["items"][number];

function modelName(p: Item, ar: boolean) {
  const english = p.brandName?.trim() || "";
  const brand = ar && p.brandSlug && Object.hasOwn(arabicBrandNames,p.brandSlug)
    ? arabicBrandNames[p.brandSlug] : english;
  let model = p.model?.trim() || p.title?.trim() || "";
  if (english && model.toLowerCase().startsWith(english.toLowerCase() + " ")) {
    model = model.slice(english.length).trim();
  }
  const tags = [p.rating, p.xl && "XL", p.runFlat && "Run Flat", ...tyreMarks(p.title || "", model), p.year];
  return [brand,model,...tags.filter(tag => tag && !model.toLowerCase().includes(String(tag).toLowerCase()))]
    .filter(Boolean).join(" ");
}

// sizeGroup is already ordered by unit price. Use its published amounts and
// quantity checks, including the distinction between two axles and four alike.
export function startingOffers(items: SizeGroup["items"], ar: boolean) {
  const unit = items.find(p => p.each !== null);
  const set = items.find(p => p.set !== null);
  const pair = items.find(p => isAxleSingle(p.slug) && p.pair !== null);
  const different = !!unit && (!!set && set.slug !== unit.slug || !!pair && pair.slug !== unit.slug);
  return {
    unit, set, pair, different,
    unitLabel: different && unit ? modelName(unit, ar) : "",
    setLabel: different && set ? modelName(set, ar) : "",
    pairLabel: different && pair ? modelName(pair, ar) : "",
    setBranch: set ? setLocation(set.stock, ar) : "",
  };
}
