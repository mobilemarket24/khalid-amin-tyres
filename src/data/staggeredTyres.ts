// One stock and order unit represents the entire four-tyre set.
const ae51 = {
  slug: "yokohama-bluearth-gt-ae51-225-40r19-255-35r19-set-2026",
  axles: [
    { size: "225/40R19", load: "93", speed: "W" },
    { size: "255/35R19", load: "96", speed: "W" },
  ],
} as const;

export type AxleSet = typeof ae51;

export function axleSet(slug?: string) {
  return slug === ae51.slug ? ae51 : undefined;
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
