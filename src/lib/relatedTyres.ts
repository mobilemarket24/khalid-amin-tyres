import { getBrandsByCategory } from "./brands";
import { getProductDetailPaths } from "./productDetailPaths";
import { getSizeDirectory } from "./sizeDirectory";
import { createTyreLinks } from "../utils/tyreLinks";
import { wheels24 } from "../data/wheels24";

async function loadLinks() {
  const [directory, paths, brands] = await Promise.all([
    getSizeDirectory(), getProductDetailPaths(), getBrandsByCategory("tyre"),
  ]);
  const dates = new Map(paths.map(({ props: { product } }) =>
    [product.slug, Date.parse(product.created_at)] as const));
  return createTyreLinks(directory.visible, dates, new Set(brands.map(b => b.slug)), wheels24);
}

let links: ReturnType<typeof loadLinks> | undefined;
export async function getRelatedTyres(path: string, exclude: string[]) {
  const resolve = await (links ??= loadLinks());
  return resolve(path, exclude);
}
