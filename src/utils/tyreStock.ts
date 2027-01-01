import { axleSet } from "../data/staggeredTyres.ts";
import type { BranchKey } from "../data/business";

export const cities = ["sharjah", "dubai"] as const;
type Row = { branch_id: string; availability_status: string; quantity?: number | null };
export type StockSource = { slug?: string; product_branch_availability?: Row[] | null };
export type TyreStock = Record<BranchKey, "set" | "limited" | "check" | null>;

export function branchStock(data: StockSource, branch: BranchKey): TyreStock[BranchKey] {
  const row = data.product_branch_availability?.find(a => a.branch_id === branch);
  if (!row || !["in_stock", "limited"].includes(row.availability_status)) return null;
  if (row.quantity == null) return "check";
  const qty = Number(row.quantity);
  if (!Number.isSafeInteger(qty) || qty < 1) return null;
  return axleSet(data.slug) || qty >= 4 ? "set" : "limited";
}

// Use the same public states on static pages and in the browser. The search
// index doesn't need to disclose exact inventory counts.
export function tyreStock(data: StockSource): TyreStock {
  return { sharjah: branchStock(data, "sharjah"), dubai: branchStock(data, "dubai") };
}

function setBranches(stock: TyreStock, scope: BranchKey | "all" = "all") {
  return cities.filter(city => (scope === "all" || city === scope) && stock[city] === "set");
}

export function setPrice(stock: TyreStock, unit: number, scope: BranchKey | "all" = "all") {
  const fils = Math.round(unit * 100);
  return Number.isSafeInteger(fils * 4) && fils > 0 && setBranches(stock, scope).length
    ? fils * 4 / 100 : null;
}

export function checkSet(ar: boolean) {
  return ar ? "تحقّق أولاً" : "Check first";
}

export function setLocation(stock: TyreStock, ar: boolean) {
  const branches = setBranches(stock);
  if (branches.length !== 1) return "";
  return branches[0] === "sharjah"
    ? (ar ? "الشارقة فقط" : "Sharjah only")
    : (ar ? "دبي فقط" : "Dubai only");
}

export function setSummary(stock: TyreStock, unit: number, ar: boolean, format: (n: number) => string, scope: BranchKey | "all" = "all") {
  const total = setPrice(stock, unit, scope);
  if (total === null) return checkSet(ar);
  return [format(total), scope === "all" && setLocation(stock, ar)].filter(Boolean).join(" · ");
}

export function stockLabel(state: TyreStock[BranchKey], ar: boolean, status?: string) {
  if (state === "set") return ar ? "٤ أو أكثر" : "4+ in stock";
  if (state === "limited") return ar ? "أقل من ٤" : "Under 4";
  if (state === "check") return ar ? "أكّد الكمية" : "Check quantity";
  if (status === "order_only") return ar ? "حسب الطلب" : "By order";
  if (status === "out_of_stock") return ar ? "غير متوفر" : "Out of stock";
  return ar ? "استفسر" : "Enquire";
}

// Some catalogue descriptions include a stock snapshot in otherwise useful copy.
// Only qualify the known positive claims, keeping negative statements intact.
export function branchStockCopy(text: string, bothConfirmed: boolean) {
  if (bothConfirmed) return text;
  return text
    .replace(/(^|[.!?]\s+)Available in Dubai and Sharjah\. (?=Contact the branch to confirm)/gm, "$1")
    .replace(/(^|[.!?]\s+)Available in Dubai and Sharjah\./gm, "$1Check availability with your branch.")
    .replace(/(^|[.،]\s+)متوفر في دبي والشارقة(?=[.،]|$)/gm, "$1تحقّق من التوفر مع الفرع");
}

export function stockTone(state: TyreStock[BranchKey], status?: string) {
  if (state === "set") return "bg-emerald-100 text-emerald-900";
  if (state) return "bg-amber-100 text-amber-900";
  if (status === "out_of_stock") return "bg-red-100 text-red-900";
  if (status === "order_only") return "bg-blue-100 text-blue-900";
  return "bg-slate-100 text-slate-800";
}
