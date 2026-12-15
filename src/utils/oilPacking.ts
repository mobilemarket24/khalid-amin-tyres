// Quantities use integer mL, so rounding never adds a bottle at a pack boundary.
export function estimateBottles(
  raw: string,
  priceAED: number,
  litresPerPack: number,
) {
  const val = raw
    .trim()
    .replace(/[٠-٩۰-۹]/g, (char) => String(char.charCodeAt(0) & 15))
    .replace(/[,٫]/g, ".");
  if (!/^\d{1,2}(?:\.\d{1,3})?$/.test(val)) return null;
  const ml = Math.round(Number(val) * 1000);
  if (ml <= 0 || ml > 30000 || !Number.isFinite(priceAED) || priceAED <= 0)
    return null;
  if (litresPerPack !== 1 && litresPerPack !== 4) return null;
  const capacity = litresPerPack * 1000;
  const count = Math.ceil(ml / capacity);
  return {
    litres: ml / 1000,
    count,
    spare: (count * capacity - ml) / 1000,
    amount: count * priceAED,
  };
}
