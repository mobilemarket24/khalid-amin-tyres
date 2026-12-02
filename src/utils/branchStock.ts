type StockStatus = "in_stock" | "limited" | "order_only" | "out_of_stock" | "unknown";

export interface BranchStockRow {
  availability_status?: string | null;
  quantity?: number | string | null;
}

export interface BranchStock {
  status: StockStatus;
  quantity: number | null;
}

export function getBranchStock(row?: BranchStockRow | null): BranchStock {
  const raw = row?.quantity;
  const n = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  const quantity = typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : null;
  const status = row?.availability_status;
  // A positive count can outlive a branch marking the item unavailable or order-only.
  if (status === "order_only" || status === "out_of_stock") {
    return { status, quantity: quantity === 0 ? 0 : null };
  }
  if (quantity === 0) return { status: "out_of_stock", quantity };
  return { status: status === "in_stock" || status === "limited" ? status : "unknown", quantity };
}

const stockTones: Record<StockStatus, string> = {
  in_stock: "bg-green-100 text-green-700",
  limited: "bg-amber-100 text-amber-700",
  order_only: "bg-blue-100 text-blue-700",
  out_of_stock: "bg-red-100 text-red-700",
  unknown: "bg-slate-100 text-slate-600",
};

export function branchStockTone(stock: BranchStock): string {
  return stockTones[stock.status];
}

export function branchStockLabel(stock: BranchStock, ar: boolean, soldInFours = true): string {
  const { status, quantity } = stock;
  let text: string;
  switch (status) {
    case "out_of_stock":
      text = ar ? "غير متوفر" : "Out of stock";
      return quantity === 0 ? text + (ar ? " · الكمية 0" : " · 0 available") : text;
    case "order_only":
      text = ar ? "حسب الطلب" : "Order only";
      return quantity === 0 ? text + (ar ? " · الكمية في الفرع 0" : " · 0 on hand") : text;
    case "unknown":
      text = ar ? "أكّد التوفر والكمية مع الفرع" : "Confirm stock and quantity with branch";
      return quantity === null ? text : (ar ? `الكمية المسجّلة: ${quantity} · ` : `Recorded quantity: ${quantity} · `) + text;
    case "in_stock":
    case "limited":
      text = status === "limited" ? (ar ? "كمية محدودة" : "Limited stock") : (ar ? "متوفر" : "In stock");
      if (quantity === null) return text + (ar ? " · أكّد الكمية مع الفرع" : " · confirm quantity with branch");
      text = status === "limited"
        ? (ar ? `كمية محدودة: ${quantity}` : `Limited stock: ${quantity} available`)
        : (ar ? `الكمية المتوفرة: ${quantity}` : `${quantity} in stock`);
      if (!soldInFours) return text;
      return text + (quantity >= 4
        ? (ar ? " · يتوفر طقم من 4" : " · set of 4 available")
        : (ar ? " · أقل من 4" : " · fewer than 4"));
  }
}

// The schema.org offer is for one unit, so a confirmed stock status can be
// reported even when the number needed for a complete set is unknown.
export function offerStockAvailability(branches: BranchStock[]) {
  if (branches.some((s) => s.status === "in_stock" && (s.quantity === null || s.quantity >= 4))) return "InStock";
  if (branches.some((s) => s.status === "in_stock" || s.status === "limited")) return "LimitedAvailability";
  if (branches.length && branches.every((s) => s.status === "out_of_stock")) return "OutOfStock";
  return undefined;
}
