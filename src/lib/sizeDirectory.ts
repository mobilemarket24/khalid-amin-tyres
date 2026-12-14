import { getProductDetailPaths } from "./productDetailPaths";
import { getTyreSizeIndex } from "./tyreSizes";
import { reviewedSizes, sizeGroup } from "../utils/sizePages";

async function loadDirectory() {
  const [index, paths] = await Promise.all([getTyreSizeIndex(),getProductDetailPaths()]);
  const data = new Map(paths.map(({props:{product:p}}) => [p.slug, p] as const));
  const entries = reviewedSizes.map(size => sizeGroup(size,index.matches[size] || [],data));
  const visible = entries.filter(g => g.indexable).sort((a,b)=>a.rim-b.rim || a.size.localeCompare(b.size));
  return { entries, visible, sizes: Object.keys(index.matches).sort() };
}
let cache: ReturnType<typeof loadDirectory> | undefined;
export function getSizeDirectory() {
  return cache ??= loadDirectory();
}
export async function sizePagePaths() {
  const {entries} = await getSizeDirectory();
  return entries.map(group => ({params:{size:group.size.toLowerCase().replace("/","-")},props:{group}}));
}
