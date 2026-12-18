// Reference for Continental article 03587060000. Other sizes and service
// descriptions can have different load limits, labels and rim widths.
const variant = {
  slug: "continental-sportcontact-6-295-35zr24-110y-xl-fr-2026",
  part: "0358706",
  gtin13: "4019238007763",
  label: "481428",
  grip: "A",
  fuel: "D",
  noise: 75,
  noiseClass: "B",
  source: "https://eprel.ec.europa.eu/fiches/tyres/Fiche_481428_EN.pdf",
  guide: "https://continentaltire.com/tires/sportcontact-6/specs",
} as const;

export function sportContact6(slug: string, size: string, load: unknown, speed: unknown) {
  if (slug === variant.slug && size === "295/35ZR24" && String(load) === "110" && speed === "(Y)") {
    return variant;
  }
}
