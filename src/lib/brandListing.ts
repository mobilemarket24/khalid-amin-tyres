import { getProductDetailPaths } from "./productDetailPaths";
import { getBrandsByCategory } from "./brands";

type Category = "tyre" | "rim";

export async function brandPagePaths(category: Category) {
  const brands = await getBrandsByCategory(category);
  return brands.map((brand) => ({ params: { brand: brand.slug }, props: { brand } }));
}

export function productCardFields(filterBrand: boolean) {
  return `id, title, slug, product_type, status, featured, model, short_description,
    size_display, suitable_cars, price, price_visible, price_aed, manufacture_year, origin, vehicle_type, season, load_index,
    speed_rating, run_flat, warranty_text, sort_order,
    brands${filterBrand ? "!inner" : ""} (name, slug, logo_url),
    product_images (image_url, is_primary, sort_order),
    product_branch_availability (branch_id, availability_status, quantity)`;
}

// Use the same published product snapshot as the detail routes, so every card
// links to an actual generated page in each language.
export async function getBrandProducts(category: Category, slug: string) {
  if (!import.meta.env.PUBLIC_SUPABASE_URL || !import.meta.env.PUBLIC_SUPABASE_ANON_KEY) return null;
  const paths = await getProductDetailPaths();
  return paths.map(({ props }) => props.product)
    .filter((product) => product.product_type === category && product.brands?.slug === slug)
    .sort((left, right) =>
      (left.sort_order ?? Infinity) - (right.sort_order ?? Infinity)
      || left.slug.localeCompare(right.slug)
    );
}
