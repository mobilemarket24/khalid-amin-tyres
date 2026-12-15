import { getProductDetailPaths } from "./productDetailPaths";
import { getTyreSizeIndex } from "./tyreSizes";
import { reviewedSizes, sizeGroup } from "../utils/sizePages";

async function loadDirectory() {
  const [index, paths] = await Promise.all([getTyreSizeIndex(),getProductDetailPaths()]);
  const data = new Map(paths.map(({props:{product:p}}) => [p.slug, p] as const));
  const published = new Set(reviewedSizes);
  const sizes = Object.keys(index.matches).sort();
  const entries = [...new Set([...reviewedSizes, ...sizes])]
    .map(size => sizeGroup(size, index.matches[size] || [], data))
    .filter(g => g.items.length || published.has(g.size));
  const visible = entries.filter(g => g.items.length).sort((a,b)=>a.rim-b.rim || a.size.localeCompare(b.size));
  const byProduct = new Map(visible.flatMap(g => g.items.map(p => [p.slug, g.size] as const)));
  return { entries, visible, sizes, byProduct };
}
let cache: ReturnType<typeof loadDirectory> | undefined;
export function getSizeDirectory() {
  return cache ??= loadDirectory();
}
export async function sizePagePaths() {
  const {entries} = await getSizeDirectory();
  return entries.map(group => ({params:{size:group.size.toLowerCase().replace("/","-")},props:{group}}));
}
