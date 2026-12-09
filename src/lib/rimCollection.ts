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
