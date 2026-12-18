import { sizePath } from "./sizePages.ts";

export function tyreResultsPath(ar: boolean): string {
  return ar ? "/ar/tyre-results/" : "/tyre-results/";
}

// Normalize dimensions only. Keep the original tyre specification on each product.
export function normalizeTyreSize(value: string | null | undefined): string {
  const size = (value ?? "").trim().toUpperCase()
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0));
  // Accept e.g. HL 275/45 R22, LT285/70R17, 285/35 ZR22, 285/35/22 and 285 35 22.
  // A fractional rim (e.g. 22.5) must never be truncated to another size.
  const match = size.match(/^(?:HL|LT|ST|P)?\s*([1-9]\d{2})(?:\s*[/\-]\s*|\s+)([1-9]\d{1,2})(?:\s*(?:Z?R|[/\-])\s*|\s+)([1-9]\d)(?:LT|C)?$/);
  return match ? `${match[1]}/${match[2]}R${match[3]}` : "";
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

// Only route to pages that the directory actually lists for this build.
// Brand filters and bookmarked side-by-side comparisons use the full catalogue.
export function sizeSearchUrl(ar: boolean, value: string, pages: ReadonlySet<string>, brand?: string | null) {
  const size = normalizeTyreSize(value);
  return size && !brand && pages.has(size) ? sizePath(ar, size) : tyreResultsUrl(ar, size, brand);
}
