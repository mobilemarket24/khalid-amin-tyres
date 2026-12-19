// Build-only expectation list. The postbuild check consumes this file and
// removes it from dist before deployment. The admin prefix is sitemap-excluded.
import type { APIRoute } from "astro";
import { getProductDetailPaths } from "../../lib/productDetailPaths";
import { getSizeDirectory } from "../../lib/sizeDirectory";
import { axleSet } from "../../data/staggeredTyres";
import { sizePath } from "../../utils/sizePages";
import { branchDiscoverySizes } from "../../utils/branchDiscoverySizes.mjs";

export const GET: APIRoute = async () => {
  const [products, sizes] = await Promise.all([getProductDetailPaths(),getSizeDirectory()]);
  const paths: Record<string,boolean> = {};
  const links: Record<string,string[]> = {};
  const tyrePages: Record<string,string> = {};
  const listings: Record<string,string[]> = {};
  for (const ar of [false, true]) {
    const prefix = ar ? "/ar" : "";
    for (const {params:{slug},props:{product}} of products) {
      const path = prefix+"/products/"+slug+"/";
      paths[path] = true;
      if (product.product_type === "tyre") tyrePages[path] = axleSet(slug) ? "kit" : "single";
    }
    for (const {size,indexable} of sizes.entries) paths[sizePath(ar,size)] = indexable;
    // Check every stock item, including both axle sizes of a single kit.
    // Short recommendation lists must never be the only route to a new tyre.
    for (const {size, items} of sizes.visible) {
      for (const item of items) {
        const target = prefix + "/products/" + encodeURIComponent(item.slug) + "/";
        (listings[sizePath(ar, size)] ??= []).push(target);
        if (item.brandSlug) (listings[prefix + "/tyres/" + item.brandSlug + "/"] ??= []).push(target);
      }
    }
    for (const branch of ["dubai","sharjah"] as const) {
      links[prefix+"/tyres-"+branch+"/"] = branchDiscoverySizes(sizes.visible,branch)
        .map((size:string) => sizePath(ar,size));
    }
  }
  return Response.json({paths,links,listings,tyrePages});
};
