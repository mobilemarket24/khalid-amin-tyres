// Raw AED per stored unit. The catalogue handles four-rim display prices.
// Staggered tyre kits already use the complete set as their stored unit.
type ProductPrice = { price: number | null; price_aed: number | null };

export function storedPrice(product: ProductPrice): number | null {
  return product.price ?? product.price_aed ?? null;
}

export function productPriceFields(input: string, original?: ProductPrice) {
  const value = input.trim();
  const amount = value === "" ? null : Number(value);
  if (amount !== null && (!Number.isFinite(amount) || amount < 0 ||
      amount > 99999999.99 || Math.round(amount * 100) / 100 !== amount)) {
    throw new Error("Enter an AED amount with up to two decimal places.");
  }
  // Omit unchanged prices from non-price edits. An explicit clear resets both.
  if (original && amount === storedPrice(original)) return {};
  return { price: amount, price_aed: amount };
}
