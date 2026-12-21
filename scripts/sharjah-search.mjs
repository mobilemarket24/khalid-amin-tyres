// Local analysis only. Pipe a single reporting period via stdin. Never commit
// the export. Accept UAE Web rows aggregated by page, not daily/query rows.
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

const routes = new Set([
  "tyres-sharjah", "tyres-sharjah/nissan-patrol", "rims-sharjah",
  "wheel-balancing-sharjah", "wheel-alignment-sharjah", "mobile-tyre-fitting-sharjah",
]);
const ctr = (c, i) => i ? Number((100 * c / i).toFixed(2)) : null;

export function sharjahSearch(report) {
  if (!Array.isArray(report?.data) || report.total_rows !== report.data.length)
    throw new Error("Expected a complete page export with total_rows.");
  const pages = new Map();
  for (const row of report.data) {
    if (row.country !== "United Arab Emirates" || row.search_type !== "web") continue;
    if (["query", "device", "date"].some(key => key in row))
      throw new Error("Use one row per page for the whole period.");
    const url = new URL(row.page);
    if (url.origin !== "https://khalidamintyres.com" || url.search || url.hash ||
        url.username || url.password || !url.pathname.endsWith("/")) continue;
    const key = url.pathname.replace(/^\/(ar\/)?/, "").slice(0, -1);
    if (!routes.has(key)) continue;
    if (pages.has(url.pathname)) throw new Error("Duplicate page. Check grouping.");
    const { clicks, impressions, position } = row;
    if (![clicks, impressions].every(n => Number.isSafeInteger(n) && n >= 0) ||
        clicks > impressions || !Number.isFinite(position) || position < 1)
      throw new Error("Invalid search metrics.");
    pages.set(url.pathname, { path: url.pathname, clicks, impressions,
      ctrPercent: ctr(clicks, impressions), position: Number(position.toFixed(2)) });
  }
  const rows = [...pages.values()].sort((a,b) => b.impressions - a.impressions);
  const clicks = rows.reduce((sum,r) => sum + r.clicks, 0);
  const impressions = rows.reduce((sum,r) => sum + r.impressions, 0);
  const missing = [...routes].flatMap(key => ["/"+key+"/","/ar/"+key+"/"]).filter(p => !pages.has(p));
  // An absent row does not prove zero demand or a missing index entry.
  // Keep page impressions separate from site impressions and confirmed sales.
  return {
    pageTotals: { clicks, impressions, ctrPercent: ctr(clicks, impressions) },
    rows, missing,
    // A review queue, not a traffic forecast. Start with pages close to the
    // first two result pages that received impressions but no clicks.
    review: rows.filter(r => !r.clicks && r.impressions >= 30 && r.position <= 30).map(r => r.path),
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(sharjahSearch(JSON.parse(readFileSync(0,"utf8"))), null, 2));
}
