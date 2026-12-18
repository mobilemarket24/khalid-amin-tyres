// The nominal dimensions also exist as article 0312966 with a different label.
// Only apply the ratings from the photographed 0314497 to this specific listing.
const variant = {
  slug: "continental-sportcontact-7-285-40zr23-111y-xl-fr-2026",
  sku: "KAT-CT-0314497-26",
  part: "0314497",
  gtin13: "4019238282603",
  label: "1578083",
  grip: "A",
  fuel: "C",
  noise: 75,
  noiseClass: "B",
  source: "https://eprel.ec.europa.eu/fiches/tyres/Fiche_1578083_EN.pdf",
} as const;

export function sportContact7(slug: string, size: string, load: unknown, speed: unknown) {
  if (slug === variant.slug && size === "285/40ZR23" && String(load) === "111" && speed === "(Y)") {
    return variant;
  }
}
