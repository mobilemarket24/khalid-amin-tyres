import { oils as baseline, ranges, type DubaiOil } from '../data/dubaiOils.ts';

export type StockState = 'confirm' | 'in_stock' | 'out_of_stock';
export type PublishedOil = DubaiOil & { stockState?: StockState };
export type OilDraft = Omit<PublishedOil, 'slug' | 'stockState'> & { quantity: number | null };
export const oilTable = 'dubai_oil_catalog';
export const oilFields = 'slug,draft,published,updated_at';
export const imageAllowed = /^(?:\/images\/oils\/[\w-]+\.(?:webp|jpe?g|png)|https:\/\/hzkcofnklmwbhcbybstu\.supabase\.co\/storage\/v1\/object\/public\/[\w./%-]+\.(?:webp|jpe?g|png))$/i;
export const gradeAllowed = /^\d{1,2}W-\d{2}$/;
export function oilSlug(family: string, grade: string, variant: string, litres: number) {
  return ['Castrol', family, grade, variant, litres + 'l'].filter(Boolean).join('-')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
export function publication({quantity, ...draft}: OilDraft, slug: string): PublishedOil {
  return {...draft,slug,stockState: quantity == null ? 'confirm' : quantity > 0 ? 'in_stock' : 'out_of_stock'};
}
export function readOilSnapshot(rows: unknown): PublishedOil[] {
  if (!Array.isArray(rows)) throw new Error('Invalid Dubai oil catalogue response');
  return rows.map(row => {
    const o = row?.published;
    if (!o || o.slug !== row.slug || !/^[a-z0-9-]{1,100}$/.test(o.slug)
      || !Object.hasOwn(ranges, o.family) || ![1, 4].includes(o.litres) || !gradeAllowed.test(o.grade)
      || !imageAllowed.test(o.image) || typeof o.priceAED !== 'number' || !Number.isFinite(o.priceAED) || o.priceAED <= 0
      || !Array.isArray(o.note) || o.note.length !== 2 || !o.note.every((s: unknown) => typeof s === 'string')
      || !Array.isArray(o.standards) || !o.standards.every((s: unknown) => typeof s === 'string')
      || typeof o.name !== 'string' || !/^https:\/\/www\.castrol\.com\//.test(o.source)
      || typeof o.variant !== 'string' || !['confirm','in_stock','out_of_stock'].includes(o.stockState)) {
      throw new Error('Invalid public Dubai oil product: ' + row?.slug);
    }
    return o;
  });
}
async function load(): Promise<PublishedOil[]> {
  const mode = import.meta.env.OIL_CATALOG_DATABASE_ENABLED ?? process.env.OIL_CATALOG_DATABASE_ENABLED;
  if (mode !== 'true') return baseline;
  const root = import.meta.env.PUBLIC_SUPABASE_URL;
  const apikey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!root || !apikey) throw new Error('Dubai oil catalogue database environment is incomplete');
  const url = new URL('/rest/v1/' + oilTable, root);
  url.search = 'select=slug,published&published=not.is.null&order=sort_order.asc,slug.asc';
  // Page explicitly instead of silently dropping products at the API row limit.
  const rows: unknown[] = [];
  for (let offset = 0; ; offset += 250) {
    url.searchParams.set('limit', '250'); url.searchParams.set('offset', String(offset));
    const response = await fetch(url, {headers:{apikey}, signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error('Dubai oil catalogue could not be loaded (' + response.status + ')');
    const batch = await response.json();
    if (!Array.isArray(batch)) throw new Error('Invalid Dubai oil catalogue response');
    rows.push(...batch);
    if (batch.length < 250) return readOilSnapshot(rows);
  }
}
let snapshot: Promise<PublishedOil[]> | undefined;
export function loadDubaiOils() {
  return snapshot ??= load();
}
