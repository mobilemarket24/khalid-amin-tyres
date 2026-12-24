import { axleMark, axleSet, setTotal, type AxleSet } from "../data/staggeredTyres.ts";
import { tyreStock, type TyreStock } from "../utils/tyreStock.ts";
import { compareGroups, pairAvailability } from "../utils/tyreComparison.ts";
import { TYRE_SIZE_REFERENCE } from "../data/tyreSizeReference.ts";
import { normalizeTyreSize } from "../utils/tyreResultsRoute.ts";
import { getProductDetailPaths } from "./productDetailPaths.ts";

export interface TyreMatch {
  slug: string;
  title: string;
  model?: string;
  xl?: boolean;
  price: number | null;
  priceVisible: boolean;
  // Independent of the unit price. Both sizes point to the same sellable set.
  kit?: AxleSet & { total: number | null };
  image: string;
  imageAlt?: string;
  year?: number;
  brandName?: string;
  brandSlug?: string;
  brandLogo?: string;
  origin?: string;
  vehicle?: string;
  season?: string;
  load?: string | number;
  speed?: string;
  runFlat?: boolean;
  warranty?: string;
  stock: TyreStock;
  pairStock?: ReturnType<typeof pairAvailability>;
  availability: Record<string, string>; // branch_id -> status
}

export interface TyreSizeIndex {
  widths: number[];
  // width -> height -> rims[]
  tree: Record<string, Record<string, number[]>>;
  // "215/55R17" -> matching products
  matches: Record<string, TyreMatch[]>;
}

type Product = Awaited<ReturnType<typeof getProductDetailPaths>>[number]["props"]["product"];

function productSize(product: Product): string {
  // The admin can save a display size without the three optional numeric fields.
  const display = String(product.size_display ?? "").trim()
    .replace(/\s+(?:\(?\d{2,3}(?:\/\d{2,3})?[A-Z]\)?\s*)?(?:XL|RF|RFT)?$/i, "");
  const { tire_width: width, tire_profile: profile, tire_rim_diameter: rim } = product;
  return normalizeTyreSize(display) || normalizeTyreSize(`${width}/${profile}R${rim}`);
}

export function buildTyreSizeIndex(products: readonly Product[]): TyreSizeIndex {
  // Start with enquiry sizes, then add exact catalogue combinations. Do not
  // mutate the reference or generate a cross-product of unrelated dimensions.
  const tree: TyreSizeIndex["tree"] = structuredClone(TYRE_SIZE_REFERENCE);
  const matches: TyreSizeIndex["matches"] = {};
  for (const p of products) {
    if (p.product_type !== "tyre" || p.status !== "active" || !p.slug) continue;
    const set = axleSet(p.slug);
    const insert = (key:string, axle?:AxleSet["axles"][number]) => {
      if (!key) {
        console.warn(`[tyre-search] Unrecognized size for ${p.slug}`);
        return;
      }
      const [w, h, rim] = key.split(/[\/R]/);
      const rims = ((tree[w] ??= {})[h] ??= []);
      if (!rims.includes(Number(rim))) rims.push(Number(rim));

      const images = p.product_images || [];
      const primary = images.find((i: any) => i.is_primary) || images[0];

      const rawBrand = p.brands;
      const brand = Array.isArray(rawBrand) ? rawBrand[0] : rawBrand;
      const availability: Record<string, string> = {};
      for (const row of p.product_branch_availability || []) {
        availability[row.branch_id] = row.availability_status;
      }

      const stock = tyreStock(p);
      (matches[key] ??= []).push({
        slug: p.slug,
        title: p.title,
        model: p.model || undefined,
        xl: /\bXL\b/i.test(axle ? axleMark(axle) : [p.title, p.size_display].join(" ")) || undefined,
        ...(set ? {kit: {...set,total:setTotal(p)}} : {}),
        price: set || p.price_visible === false ? null : (p.price ?? p.price_aed) ?? null,
        priceVisible: !set && p.price_visible !== false,
        image: primary?.image_url || "",
        imageAlt: primary?.alt_text || "",
        brandName: brand?.name || undefined,
        brandSlug: brand?.slug || undefined,
        brandLogo: brand?.logo_url || undefined,
        origin: p.origin || undefined,
        vehicle: p.vehicle_type || undefined,
        season: p.season || undefined,
        load: axle?.load ?? p.load_index ?? undefined,
        speed: axle?.speed || p.speed_rating || undefined,
        runFlat: p.run_flat === true || undefined,
        // Axles can carry different warranties. Only advertise an explicit kit warranty.
        warranty: p.warranty_text || (!set && p.warranty_months ? `${p.warranty_months} months warranty` : undefined),
        year: /^(19|20)\d{2}$/.test(String(p.manufacture_year)) ? Number(p.manufacture_year) : undefined,
        stock,
        ...(!set && (stock.sharjah === "limited" || stock.dubai === "limited")
          ? {pairStock: pairAvailability(p)} : {}),
        availability,
      });
    };
    if (set) set.axles.forEach(a => insert(a.size, a));
    else insert(productSize(p));
  }

  for (const profiles of Object.values(tree)) {
    for (const rims of Object.values(profiles)) rims.sort((a, b) => a - b);
  }
  const widths = Object.keys(tree).map(Number).sort((a, b) => a - b);
  return { widths, tree, matches };
}

// Share one paginated snapshot with the product pages and brand listings.
// A failed catalogue fetch fails the build instead of publishing empty results.
let index: Promise<TyreSizeIndex> | undefined;
export function getTyreSizeIndex(): Promise<TyreSizeIndex> {
  return index ??= getProductDetailPaths().then(paths =>
    buildTyreSizeIndex(paths.map(({ props }) => props.product))
  );
}


// All card surfaces use the same availability rules and complete size groups,
// including brand pages that only render one product from a group.
let comparisonIndex: Promise<ReturnType<typeof compareGroups>> | undefined;
export function getComparisonGroups() {
  return comparisonIndex ??= getTyreSizeIndex().then(({ matches }) => compareGroups(matches));
}
