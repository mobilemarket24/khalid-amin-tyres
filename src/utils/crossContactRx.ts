// EPREL 646819 and Continental OE reference 03594860000 are specific to
// the 115W high-load LR tyre. Never assign them to an ordinary 112W XL.
const version = {
  slug: "continental-crosscontact-rx-hl-275-45r22-115w-xl-lr-2026",
  part: "0359486",
  gtin13: "4019238065053",
  label: "646819",
  grip: "C",
  fuel: "A",
  noise: 73,
  noiseClass: "B",
  source: "https://eprel.ec.europa.eu/fiches/tyres/Fiche_646819_EN.pdf",
  oeGuide: "https://www.continental-tires.com/content/dam/conti-tires-cms/continental/market-content/ca/download-pdfs/product-guide/Continental%20Tire%202025-TireGuide_DIGITAL.pdf.coredownload.pdf#page=66",
} as const;

export function crossContactRx(slug: string, size: string, load: unknown, speed: unknown) {
  if (slug === version.slug && size === "275/45R22" && String(load) === "115" && speed === "W") return version;
}
