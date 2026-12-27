// The same sale terms must be stated for this exact variant and price.
// Do not infer them from a model, a nearby size, a promotion or a branch.
type OfferSource = {
  product_type?: string;
  title?: string;
  size_display?: string;
  short_description?: string | null;
  description?: string | null;
  faq?: unknown;
};

export function hasStandardBranchTerms(item: OfferSource, visibleUnitPrice?: number) {
  if (item.product_type !== "tyre" || !item.title || !item.size_display ||
      !item.title.includes(item.size_display) || !visibleUnitPrice ||
      !Number.isFinite(visibleUnitPrice) || visibleUnitPrice <= 0) return false;

  const amount = visibleUnitPrice.toLocaleString("en-AE", { maximumFractionDigits: 2 });
  const terms = `AED ${amount} per tyre, including 5% VAT, standard in-store fitting and wheel balancing.`;
  const lines = (item.description || "").split(/\r?\n/);
  const summary = item.short_description || "";
  return lines[0] === item.title && lines.includes(terms) &&
    summary.includes(item.size_display) &&
    summary.endsWith(`. ${terms} Available in Dubai and Sharjah; confirm quantity and DOT with the branch.`) &&
    Array.isArray(item.faq) && item.faq.some(q => q?.answer === terms);
}
