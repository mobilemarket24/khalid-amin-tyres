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
