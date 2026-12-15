const highlights = {
  "silver-1063-17x8-5-6x139-7-et0": { name: "Silver 17-Inch · 1063", finish: "silver" },
  "titania-5643-pm2-nut-17x8-5-6x135-et0": { name: "5643 PM2-NUT", finish: "gunmetal" },
  "titania-5643-xtreme-17x9-6x135-et0": { name: "5643 Xtreme", finish: "two" },
  "method-1056-silver-17x8-5-5x127-et0": { name: "Silver 17-Inch", finish: "silver" },
  "7seven-1742-17x9-5x127-et0-matte-black": { name: "1742 Matte Black", finish: "black" },
  "titania-tba-pm2-17x9-5-5x127-et-38": { name: "TBA PM2", finish: "silver" },
  "titania-ff2131-u4b-17x9-5x127-et-12": { name: "FF2131 U4B", finish: "two" },
} as const;
export const rimHighlights = Object.keys(highlights);
export function rimHighlight(slug: string) {
  return highlights[slug as keyof typeof highlights];
}

type RimSource = {
  slug: string;
  product_type: string;
  status?: string;
  brands?: {name?: string | null} | null;
  size_display?: string | null;
  rim_diameter?: number | string | null;
  product_images?: {image_url?: string | null; is_primary?: boolean}[] | null;
  product_branch_availability?: {branch_id: string; availability_status: string}[] | null;
};

// The admin form can supply only the display label, e.g. "20x9 5x112".
// Never interpret tyre codes, PCD alone or ambiguous measurements as diameters.
function rimDiameter(p:RimSource) {
  const explicit = String(p.rim_diameter ?? "").trim();
  if (explicit) return explicit;
  const display = (p.size_display ?? "").trim()
    .replace(/[۰-۹]/g, d=>String(d.charCodeAt(0)-1776))
    .replace(/[٠-٩]/g, d=>String(d.charCodeAt(0)-1632))
    .replace(/٫/g,".");
  const match = /^(\d{2}(?:\.5)?)(?:\s*(?:["″”]|-?inch(?:es)?|in|إنش|انش|اینچ))?(.*)$/i.exec(display);
  if (!match) return "";
  const rest = match[2].trim();
  if (rest && !/^[x×]\s*\d{1,2}(?:\.\d+)?(?:JJ?)?(?:$|[\s"″”,;|/])/i.test(rest)) return "";
  return match[1];
}

// Both the menu and catalogue count a finish once, even if it is sold in both stores.
export function listedRims<T extends RimSource>(products: T[]) {
  return products.flatMap(p => {
    if (p.product_type !== "rim" || (p.status && p.status !== "active")) return [];
    const tags = [...new Set((p.product_branch_availability ?? [])
      .filter(r => ["dubai","sharjah"].includes(r.branch_id) &&
        ["in_stock","limited","order_only"].includes(r.availability_status))
      .map(r => r.branch_id))];
    if (!tags.length) return [];
    const images = (p.product_images ?? []).filter(i => i.image_url && !i.image_url.includes("/on-car/"));
    const pic = images.find(i => i.is_primary)?.image_url || images[0]?.image_url;
    return [{p, tags, pic, maker: p.brands?.name?.trim() || "", diameter: rimDiameter(p)}];
  });
}

type Size = { value:string; count:number; photo?:string; collection:boolean };
const compare = (a:string,b:string) => a.localeCompare(b,"en",{numeric:true});
const preferredPhotos = new Set(["titania-5643-pm2-nut-17x8-5-6x135-et0","24-inch-wheel-3651-black-machine-face"]);

export function rimNavigation(products:RimSource[], collectionSlugs:ReadonlySet<string>) {
  const rows = listedRims(products);
  const makers = new Map<string,number>();
  const sizes = new Map<string,Size>();
  for (const {p,maker,diameter,pic} of rows) {
    if (maker) makers.set(maker, (makers.get(maker) ?? 0) + 1);
    if (!diameter) continue;
    const size: Size = sizes.get(diameter) ?? {value:diameter, count:0, collection:diameter==="24"};
    size.count++;
    // A new 24-inch range must remain discoverable outside the curated gallery.
    if (!collectionSlugs.has(p.slug)) size.collection=false;
    if (pic && (!size.photo || preferredPhotos.has(p.slug))) size.photo=pic;
    sizes.set(diameter,size);
  }
  const brands = [...makers].map(([name,count])=>({name,count})).sort((a,b)=>compare(a.name,b.name));
  // Keep the two requested style collections on the first screen when listed.
  const priority = (name:string) => Number(name === "Cadillac" || name === "GMC");
  const featured = new Set([...brands]
    .sort((a,b)=>priority(b.name)-priority(a.name) || b.count-a.count)
    .slice(0,3).map(b=>b.name));
  return {
    total: rows.length,
    brands: brands.map(b=>({...b, featured:featured.has(b.name)})),
    sizes: [...sizes.values()].sort((a,b)=>compare(a.value,b.value)),
  };
}
