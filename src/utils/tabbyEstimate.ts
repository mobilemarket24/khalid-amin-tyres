// All amounts here are integer fils. This is a shop estimate for a link
// request. Only Tabby can offer a plan or approve a customer.
export type OrderBranch = {
  id: string;
  label: string;
  stock: number | null;
  whatsapp: string;
  tabby: boolean;
};

export function orderQuantities(stock: number | null, fourOnly: boolean) {
  const sizes = fourOnly ? [4, 8, 12, 16] : [1, 2, 4, 8, 12, 16];
  if (stock === null) return sizes;
  return sizes.filter((n) => Number.isSafeInteger(stock) && stock >= n);
}

export function defaultQuantity(choices: number[], requested?: string | null) {
  if (requested && choices.some((n) => String(n) === requested)) return Number(requested);
  return choices.includes(4) ? 4 : (choices[0] ?? 0);
}

export function orderQuote(unitFils: number, units: number, branch: OrderBranch, fourOnly: boolean) {
  const total = unitFils * units;
  if (
    !Number.isSafeInteger(unitFils) ||
    !Number.isSafeInteger(total) ||
    total < 1 ||
    !orderQuantities(branch.stock, fourOnly).includes(units)
  )
    return null;
  const check = branch.stock === null;
  const payments =
    branch.tabby && !check && total >= 4
      ? Array.from({ length: 4 }, (_, i) => Math.floor(total / 4) + (i < total % 4 ? 1 : 0))
      : null;
  return { total, check, payments };
}

export function aed(fils: number, ar: boolean) {
  const amount = (fils / 100).toLocaleString("en-US", {
    minimumFractionDigits: fils % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return ar ? amount + " درهم" : "AED " + amount;
}

export function paymentText(payments: number[], ar: boolean) {
  const part = aed(payments[0], ar);
  const equal = payments.every((value) => value === payments[0]);
  if (!equal) return ar ? "٤ دفعات متفاوتة بفارق فلس" : "4 payments differing by 1 fils";
  return ar ? "٤ دفعات بقيمة " + part + " لكل دفعة" : "4 payments of " + part;
}
