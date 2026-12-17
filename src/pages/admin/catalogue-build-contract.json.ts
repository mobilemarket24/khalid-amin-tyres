// Build-only expectation list. The postbuild check consumes this file and
// removes it from dist before deployment. The admin prefix is sitemap-excluded.
import type { APIRoute } from "astro";
import { getProductDetailPaths } from "../../lib/productDetailPaths";
import { getSizeDirectory } from "../../lib/sizeDirectory";
import { sizePath } from "../../utils/sizePages";
import { branchDiscoverySizes } from "../../utils/branchDiscoverySizes.mjs";

export const GET: APIRoute = async () => {
  const [products, sizes] = await Promise.all([getProductDetailPaths(),getSizeDirectory()]);
  const paths: Record<string,boolean> = {};
  const links: Record<string,string[]> = {};
  for (const ar of [false, true]) {
    const prefix = ar ? "/ar" : "";
    for (const {params:{slug}} of products) paths[prefix+"/products/"+slug+"/"] = true;
    for (const {size,indexable} of sizes.entries) paths[sizePath(ar,size)] = indexable;
    for (const branch of ["dubai","sharjah"] as const) {
      links[prefix+"/tyres-"+branch+"/"] = branchDiscoverySizes(sizes.visible,branch)
        .map((size:string) => sizePath(ar,size));
    }
  }
  return Response.json({paths,links});
};
