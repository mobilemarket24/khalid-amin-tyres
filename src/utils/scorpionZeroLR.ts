// Preserve the published address. The approved variant uses the PNCS designation.
// https://www.pirelli.com/tyres/en-ww/car/catalogue/product/scorpion-zero-all-season/285_40-r23/111y-xl-land-rover-pncs
export const scorpionLRSlug = "pirelli-285-40r23-111y-scorpion-zero-lr-ncs-2026";

type Listing = {
  slug: string; title: string; size_display?: string | null;
  manufacture_year?: number | string | null; load_index?: number | string | null;
  speed_rating?: string | null;
};

export function isScorpionLR(p: Listing) {
  return p.slug === scorpionLRSlug && Number(p.manufacture_year) === 2026 &&
    p.size_display === "285/40R23" && String(p.load_index) === "111" &&
    p.speed_rating === "Y" && /\bScorpion Zero All Season\b/i.test(p.title) &&
    /\b111Y XL LR PNCS\b/.test(p.title);
}
