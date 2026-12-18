// Keep the preload and <picture> in sync. The 220px mobile frame is at
// object-position 50% 54%. Both crops use y=(1800-height)*.54 on the 1440px
// original: 1440×1100 at y=378 (scaled to 720×550), 1440×600 at y=648.
// The original WebPs cover narrower screens, desktop and non-AVIF clients.
export const mobileHeroSources = [
  { media: "(min-width: 288px) and (max-width: 540px)", src: "/images/home-dune-mobile.avif" },
  { media: "(min-width: 541px) and (max-width: 730px)", src: "/images/home-dune-wide-mobile.avif" },
] as const;
