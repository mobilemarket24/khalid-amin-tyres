import type { BranchKey } from "../data/business";
import type { TyreMatch } from "../lib/tyreSizes";

type Stock = {branch_id:string; availability_status:string; quantity:number | null};
type Entry = {slug:string; product_branch_availability?:Stock[] | null};

// Reuse the size index that also powers search, including legacy size_display records.
// Only prices visible to the public are eligible. An unknown stock count is an enquiry.
export function patrolOptions(tyres: readonly TyreMatch[], products: readonly Entry[], branch: BranchKey) {
  const stock = new Map(products.map(p => [
    p.slug, p.product_branch_availability?.find(a => a.branch_id === branch),
  ]));
  return tyres.flatMap(item => {
    const row = stock.get(item.slug);
    if (!row || !["in_stock", "limited"].includes(row.availability_status)) return [];
    const qty = row.quantity == null ? null : Number(row.quantity);
    if (qty !== null && (!Number.isInteger(qty) || qty <= 0)) return [];
    const price = Number(item.price);
    const each = item.priceVisible && Number.isFinite(price) && price > 0 ? price : null;
    const set = each !== null && qty !== null && qty >= 4 ? Math.round(each * 400) / 100 : null;
    return [{...item, each, set, verify: qty == null || qty < 4 || row.availability_status === "limited"}];
  }).sort((a,b) => Number(a.verify) - Number(b.verify) ||
    (b.year ?? 0) - (a.year ?? 0) || (a.each ?? Infinity) - (b.each ?? Infinity) || a.slug.localeCompare(b.slug));
}
