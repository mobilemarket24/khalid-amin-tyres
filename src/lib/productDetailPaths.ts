import { createClient } from "@supabase/supabase-js";

async function loadActiveProducts() {
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const paths = [];
  const batchSize = 500;
  let offset = 0;
  for (;;) {
    const { data, error, count } = await supabase.from("products").select(`
      *,
      brands ( name, slug, logo_url ),
      product_images ( image_url, alt_text, is_primary, sort_order ),
      product_branch_availability ( branch_id, availability_status, quantity )
    `, { count: "exact" }).eq("status", "active").order("id").range(offset, offset + batchSize - 1);
    if (error || count === null) {
      throw new Error(`Cannot generate product detail pages: ${error?.message ?? "missing product count"}`);
    }
    for (const product of data) {
      if (product.slug) paths.push({ params: { slug: product.slug }, props: { product } });
    }
    offset += data.length;
    if (offset >= count) return paths;
    if (!data.length) throw new Error("The active product catalog is incomplete.");
  }
}

let catalog: ReturnType<typeof loadActiveProducts> | undefined;
export async function getProductDetailPaths() {
  const paths = await (catalog ??= loadActiveProducts());
  // Astro annotates this array with a route-specific lookup map.
  return [...paths];
}
