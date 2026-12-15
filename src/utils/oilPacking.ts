// Quantities use integer mL, so rounding never adds a bottle at a 4 L boundary.
export function estimateBottles(raw: string, priceAED: number) {
  const val = raw
    .trim()
    .replace(/[٠-٩۰-۹]/g, (char) => String(char.charCodeAt(0) & 15))
    .replace(/[,٫]/g, ".");
  if (!/^\d{1,2}(?:\.\d{1,3})?$/.test(val)) return null;
  const ml = Math.round(Number(val) * 1000);
  if (ml <= 0 || ml > 30000 || !Number.isFinite(priceAED) || priceAED <= 0)
    return null;
  const count = Math.ceil(ml / 4000);
  return {
    litres: ml / 1000,
    count,
    spare: (count * 4000 - ml) / 1000,
    amount: count * priceAED,
  };
}
