import type { BranchKey } from "../data/business";
import { branchStock, type StockSource } from "./tyreStock.ts";

export function wheelStock(p:StockSource, city:BranchKey, ar:boolean) {
  const row=p.product_branch_availability?.find(r=>r.branch_id===city);
  const state=branchStock(p,city);
  const count=Number(row?.quantity);
  const known=state && state!=="check";
  const out=row?.availability_status==="out_of_stock" ||
    (row?.quantity!=null && count===0 && ["in_stock","limited"].includes(row.availability_status));
  const label=known ? (ar?"المتوفر "+count:count+" in stock")
    : out ? (ar?"غير متوفر":"Sold out")
    : row?.availability_status==="order_only" ? (ar?"حسب الطلب":"By order")
    : ar?"تحقّق من الفرع":"Check stock";
  return {label,confirmed:Boolean(known),full:state==="set"};
}

// Use the catalogue unit, never the already calculated total on a set card.
export function fourRimTotal(p: StockSource & {
  product_type?: string; price_visible?: boolean; price?: number|string|null; price_aed?: number|string|null;
}, branch: BranchKey) {
  const row = p.product_branch_availability?.find(a => a.branch_id === branch);
  const raw = p.price ?? p.price_aed;
  if (p.product_type !== "rim" || p.price_visible !== true || row?.availability_status !== "in_stock"
    || !Number.isSafeInteger(row.quantity) || Number(row.quantity) < 4
    || !/^\d+(?:\.\d{1,2})?$/.test(String(raw))) return null;
  const total = Math.round(Number(raw) * 100) * 4;
  return Number.isSafeInteger(total) && total > 0 ? total / 100 : null;
}
