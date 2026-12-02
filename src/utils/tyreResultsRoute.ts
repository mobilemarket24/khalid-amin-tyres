export function tyreResultsPath(ar: boolean): string {
  return ar ? "/ar/tyre-results/" : "/tyre-results/";
}

export function normalizeTyreSize(value: string | null): string {
  const size = (value || "").trim().toUpperCase();
  return /^\d{3}\/\d{2}R\d{2}$/.test(size) ? size : "";
}

export function tyreResultsUrl(ar: boolean, value: string): string {
  const size = normalizeTyreSize(value);
  return size ? `${tyreResultsPath(ar)}?size=${encodeURIComponent(size)}` : "";
}
