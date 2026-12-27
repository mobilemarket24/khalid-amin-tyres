import { brandTips } from "../data/brandTips.ts";
import { catalogueHref } from "./catalogueState.mjs";
import { sizePath, type SizeGroup } from "./sizePages.ts";

// Reuse the reviewed pairs, but only open a comparison when both listings
// are published at the same size and visible in either branch filter.
export function brandComparison(groups: SizeGroup[], slug: string, ar: boolean) {
  if (slug !== "michelin" && slug !== "bridgestone") return;
  const michelin = slug === "michelin";
  const size = michelin ? "255/30R19" : "275/60R20";
  const group = groups.find(g => g.indexable && g.size === size);
  const slugs = brandTips[slug]?.slugs;
  if (!group || slugs?.length !== 2) return;
  const [a,b] = slugs.map(key => group.items.find(p => p.slug===key && p.brandSlug===slug && !p.kit &&
    p.each && p.stock.sharjah && p.stock.dubai));
  if (!a || !b) return;
  if (michelin ? !/run[ -]?flat/i.test(b.title) && !b.runFlat : a.year!==2025 || b.year!==2026) return;
  const t=(en:string, arabic:string)=>ar?arabic:en;
  return {
    size, items:[a,b],
    href:catalogueHref(sizePath(ar,size), {compare:slugs.join(",")}),
    label:michelin ? t("Compare Pilot Sport 4 S versions including Run Flat","قارن إصدارات بايلوت سبورت 4 إس ومنها ران فلات")
      : t("Compare 2025 and 2026 Dueler H/T D684 prices","قارن أسعار ديولر H/T D684 من إنتاج 2025 و2026"),
    note:michelin ? t("One Pilot Sport 4 S listing specifies Run Flat. Check the sidewall marking before choosing a replacement.",
      "يحمل أحد إصدارات بايلوت سبورت 4 إس علامة ران فلات. طابق العلامة على جانب الإطار قبل اختيار البديل.")
      : t("For the Dueler H/T D684, compare the same quantity for each production year. Ask the branch to confirm the date codes on all four tyres.",
      "قارن سعر العدد نفسه من إطارات ديولر H/T D684 لكل سنة إنتاج. اطلب من الفرع تأكيد رموز تاريخ الإنتاج على الإطارات الأربعة."),
  };
}
