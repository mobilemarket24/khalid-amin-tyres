// One stock and order unit represents the entire four-tyre set.
const ae51 = {
  slug: "yokohama-bluearth-gt-ae51-225-40r19-255-35r19-set-2026",
  axles: [
    { size: "225/40R19", load: "93", speed: "W" },
    { size: "255/35R19", load: "96", speed: "W" },
  ],
} as const;

export const urus = {
  slug: "pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2025",
  axles: [
    { size: "285/35R23", load: "107", speed: "(Y)" },
    { size: "325/30R23", load: "109", speed: "(Y)" },
  ],
} as const;

export const urusSingles = [
  "pirelli-285-35r23-107y-pzero-pz4-l-2025",
  "pirelli-p-zero-pz4-l-325-30r23-109y-xl",
];

export const urus2026 = {
  ...urus, slug: "pirelli-p-zero-pz4-l-lamborghini-urus-23-inch-set-2026",
} as const;

export const urusSingles2026 = [
  "pirelli-p-zero-pz4-285-35zr23-107y-xl-l-2026",
  "pirelli-p-zero-pz4-325-30zr23-109y-xl-l-2026",
];

export type AxleSet = typeof ae51 | typeof urus | typeof urus2026;

export function axleMark(a: AxleSet["axles"][number]) {
  return a.speed === "(Y)" ? a.size.replace("R", "ZR") + " (" + a.load + "Y) XL"
                           : a.size + " " + a.load + a.speed + " XL";
}

// Each entry is scoped to specific catalogue SKUs. A size alone is not
// evidence of an axle position, vehicle fitment, or a sellable 2+2 set.
type AxleInfo = { family:string; year:number; side:"front"|"rear"; mate:string; kitSlug?:string };
const singles = new Map<string,AxleInfo>();
function register(family:string, year:number, [front,rear]:string[], kitSlug?:string) {
  singles.set(front, {family, year, side:"front", mate:rear, kitSlug});
  singles.set(rear, {family, year, side:"rear", mate:front, kitSlug});
}
register("urus", 2025, urusSingles, urus.slug);
register("urus", 2026, urusSingles2026, urus2026.slug);
register("bmw", 2025, [
  "pirelli-p-zero-pz4-275-35r22-104y-bmw-star-2025",
  "pirelli-p-zero-pz4-315-30r22-107y-bmw-star-2025",
]);
register("bmw", 2026, [
  "pirelli-p-zero-pz4-hl275-35r23-108y-xl-bmw-star-2026",
  "pirelli-p-zero-pz4-hl315-30r23-111y-xl-bmw-star-2026",
]);
register("gls", 2026, [
  "continental-ecocontact-6-q-285-40r23-107y-mo-contisilent-fr-2026",
  "continental-ecocontact-6-q-325-35r23-111y-mo-contisilent-fr-2026",
]);
register("porsche", 2025, [
  "pirelli-p-zero-285-35r22-106y-xl-porsche-n0-2025",
  "pirelli-p-zero-c1-315-30r22-107y-porsche-n0-2025",
]);

export function axleInfo(slug?:string) { return slug ? singles.get(slug) : undefined; }
export function isAxleSingle(slug?:string) { return !!axleInfo(slug); }
export function isUrusSet(slug?:string) { return slug === urus.slug || slug === urus2026.slug; }

export function suggestedUnits(slug?: string) {
  return axleSet(slug) ? "1" : isAxleSingle(slug) ? "2" : undefined;
}

export function axleSet(slug?: string) {
  return slug === urus.slug ? urus : slug === urus2026.slug ? urus2026 : slug === ae51.slug ? ae51 : undefined;
}

export function setTotal(product: {price?: unknown; price_aed?: unknown; price_visible?: boolean}) {
  const price = Number(product.price ?? product.price_aed);
  return product.price_visible !== false && Number.isFinite(price) && price > 0 ? price : null;
}

export function setStockLabel(ar: boolean) {
  return ar ? "طقم كامل متوفر" : "Full set in stock";
}

export function setContents(kit: AxleSet, ar: boolean) {
  const [front,rear] = kit.axles;
  return ar ? "أمام 2 × "+front.size+" · خلف 2 × "+rear.size
            : "Front 2 × "+front.size+" · Rear 2 × "+rear.size;
}
