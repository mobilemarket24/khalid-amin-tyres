import { createClient } from "@supabase/supabase-js";

// شمارش محصولات فعال در زمان build، برای تصمیم index/noindex صفحات فهرست.
// یک کوئری برای کل build (memoize در سطح ماژول).
//
// مهم: اگر کوئری شکست بخورد، null برمی‌گردد و صفحات باید «index» بمانند.
// وگرنه یک قطعی Supabase (مثل pause شدن پروژه) همه‌ی صفحات برند را از گوگل
// بیرون می‌اندازد.

export interface ProductCounts {
  tyreByBrand: Record<string, number>;
  rimTotal: number;
}

let promise: Promise<ProductCounts | null> | null = null;

async function load(): Promise<ProductCounts | null> {
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data, error } = await supabase
      .from("products")
      .select("product_type, brands ( slug )")
      .eq("status", "active");

    if (error || !data) return null;

    const counts: ProductCounts = { tyreByBrand: {}, rimTotal: 0 };

    for (const p of data as any[]) {
      if (p.product_type === "rim") counts.rimTotal += 1;
      if (p.product_type === "tyre" && p.brands?.slug) {
        const slug = String(p.brands.slug).toLowerCase();
        counts.tyreByBrand[slug] = (counts.tyreByBrand[slug] ?? 0) + 1;
      }
    }

    return counts;
  } catch {
    return null;
  }
}

export function getProductCounts(): Promise<ProductCounts | null> {
  if (!promise) promise = load();
  return promise;
}
