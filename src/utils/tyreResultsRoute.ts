export function tyreResultsPath(ar: boolean): string {
  return ar ? "/ar/tyre-results/" : "/tyre-results/";
}

export function normalizeTyreSize(value: string | null): string {
  const size = (value || "").trim().toUpperCase();
  return /^\d{3}\/\d{2}R\d{2}$/.test(size) ? size : "";
}

export function normalizeTyreBrand(value: string | null | undefined): string {
  const brand = (value || "").trim().toLowerCase();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(brand) ? brand : "";
}

export function tyreResultsUrl(ar: boolean, value: string, brand?: string | null): string {
  const size = normalizeTyreSize(value);
  if (!size) return "";
  const brandSlug = normalizeTyreBrand(brand);
  return `${tyreResultsPath(ar)}?size=${encodeURIComponent(size)}${brandSlug ? `&brand=${encodeURIComponent(brandSlug)}` : ""}`;
}
