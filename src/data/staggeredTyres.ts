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

export type AxleSet = typeof ae51 | typeof urus;

export function axleMark(a: AxleSet["axles"][number]) {
  return a.speed === "(Y)" ? a.size.replace("R", "ZR") + " (" + a.load + "Y) XL"
                           : a.size + " " + a.load + a.speed + " XL";
}

// Sold individually, with a pair preselected for the matching axle.
const axleSingles2026 = [
  "pirelli-p-zero-pz4-hl275-35r23-108y-xl-bmw-star-2026",
  "pirelli-p-zero-pz4-hl315-30r23-111y-xl-bmw-star-2026",
  "pirelli-p-zero-pz4-285-35zr23-107y-xl-l-2026",
  "pirelli-p-zero-pz4-325-30zr23-109y-xl-l-2026",
];

export function suggestedUnits(slug?: string) {
  return axleSet(slug) ? "1" : slug && (urusSingles.includes(slug) || axleSingles2026.includes(slug)) ? "2" : undefined;
}

export function axleSet(slug?: string) {
  return slug === urus.slug ? urus : slug === ae51.slug ? ae51 : undefined;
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
