// Only these exact 2026 variants have the confirmed VAT and rubber-valve terms.
// Prices and branch quantities always come from the catalogue.
const approved = new Map([
  ["zeetex-hp6000-eco-215-55zr17-98w-xl-2026", "Zeetex HP6000 Eco 215/55ZR17 98W XL"],
  ["otani-kc1000-215-55zr17-98w-xl-2026", "Otani KC1000 215/55ZR17 98W XL"],
  ["zeetex-hp6000-eco-245-45zr19-102w-xl-2026", "Zeetex HP6000 Eco 245/45ZR19 102W XL"],
]);

type Listing = {slug?: string; title?: string; manufacture_year?: number | string | null; year?: number | string | null};

export function branchTyrePackage(item: Listing, ar: boolean): string | undefined {
  if (!item.slug || !item.title || Number(item.manufacture_year ?? item.year) !== 2026 ||
      approved.get(item.slug) !== item.title) return;
  return ar
    ? "السعر شامل ضريبة القيمة المضافة 5٪. التركيب والترصيص وبلف مطاطي جديد لكل إطار مجاناً في الفرعين."
    : "5% VAT included. Free fitting, wheel balancing and a new rubber valve per tyre at both branches.";
}
