import type { SizeGroup } from "../utils/sizePages";

type Example = {
  model: string;
  size: string;
  rating: string;
  year?: number;
  runFlat?: boolean;
};
type Guide = {
  title: string;
  description: string;
  jump: string;
  question: string;
  answer: string;
  examples: [Example, Example];
};

// Editorial examples describe a specification. The published catalogue supplies
// the actual URL, including when a historical slug differs from the model name.
const guides: Record<string, Guide> = {
  bridgestone: {
    title: "Bridgestone Tyre Prices in Dubai & Sharjah | Dueler D684",
    description: "Compare Dubai and Sharjah prices for Bridgestone Dueler H/T D684 in 275/60R20 115H. Check the 2025 and 2026 totals for one tyre or a set of four.",
    jump: "Check the D684 production year",
    question: "What changes between the 2025 and 2026 Bridgestone Dueler D684 listings?",
    answer: "Both show the same H/T pattern, size and 115H rating. The year tells you when the tyre was made. For a set of four, compare the totals for the same quantity and ask the branch to confirm the date code on each tyre.",
    examples: [
      {model: "Dueler H/T D684", size: "275/60R20", rating: "115H", year: 2025},
      {model: "Dueler H/T D684", size: "275/60R20", rating: "115H", year: 2026},
    ],
  },
  dunlop: {
    title: "Dunlop Tyres in Dubai & Sharjah | Grandtrek Prices",
    description: "Check Dunlop Grandtrek prices in Dubai and Sharjah for AT25 in 265/60R18 or PT3A in 275/50R21. Match the code on your tyre before booking fitting.",
    jump: "Check Grandtrek AT25 and PT3A sizes",
    question: "Which Dunlop Grandtrek matches my SUV?",
    answer: "Look for the pattern code after Grandtrek on the sidewall. The AT25 below fits an 18-inch wheel and the PT3A fits a 21-inch wheel. Match the full size and load and speed ratings to your door label before requesting a replacement.",
    examples: [
      {model: "Grandtrek AT25", size: "265/60R18", rating: "110H"},
      {model: "Grandtrek PT3A", size: "275/50R21", rating: "113V"},
    ],
  },
  michelin: {
    title: "Michelin Tyres in Dubai & Sharjah | Primacy & Pilot Sport",
    description: "Compare Michelin tyre prices in Dubai and Sharjah by size. Find Primacy 5 or check which Pilot Sport 4 S carries the Run Flat marking before you book.",
    jump: "Find your Primacy or Pilot Sport model",
    question: "How do I match a Michelin Primacy or Pilot Sport replacement?",
    answer: "For Primacy, include the number after the name. The Primacy 5 below is a 17-inch tyre. For Pilot Sport 4 S, check the sidewall for a Run Flat marking as well as the size. If the front and rear sizes differ, send a photo of each and ask for a price per axle.",
    examples: [
      {model: "Primacy 5", size: "225/45R17", rating: "91V"},
      {model: "Pilot Sport 4 S", size: "255/30R19", rating: "91Y", runFlat: true},
    ],
  },
  roadstone: {
    title: "Roadstone Tyres in Dubai | Al Quoz 1 Prices & Fitting",
    description: "Find Roadstone N Blue Eco 205/55R16 and N5000 Plus 205/65R16 prices in Dubai. Ask the Al Quoz 1 team for a fitted quote for one tyre or four.",
    jump: "Check your 16-inch Roadstone size",
    question: "Which Roadstone size should I ask for in Al Quoz 1?",
    answer: "Both examples are 205 mm wide and fit a 16-inch wheel. The 55 and 65 profiles give them different sidewall heights. Send the Dubai team a photo of your door label and the number of tyres you need so they can quote the correct size and confirm a fitting time.",
    examples: [
      {model: "N Blue Eco", size: "205/55R16", rating: "91V"},
      {model: "N5000 Plus", size: "205/65R16", rating: "95H"},
    ],
  },
  yokohama: {
    title: "Yokohama Tyres in Sharjah | 215/55R17 & 235/55R19",
    description: "See Yokohama tyre prices in Dubai and Sharjah for E70B 215/55R17 94V and ADVAN V61 235/55R19 105V. Choose a branch to confirm fitting.",
    jump: "Check Yokohama E70B and ADVAN V61 sizes",
    question: "How do I get a Yokohama tyre quote in Sharjah?",
    answer: "Send the Industrial Area 4 team the model and full sidewall code. The E70B below carries 94V and the ADVAN V61 carries 105V. If you need a full set, confirm that the branch has four of the same model and size before you visit.",
    examples: [
      {model: "E70B", size: "215/55R17", rating: "94V"},
      {model: "ADVAN V61", size: "235/55R19", rating: "105V"},
    ],
  },
};

export function brandBuyingGuide(slug: string, groups: SizeGroup[]) {
  const guide = guides[slug];
  if (!guide) return null;
  // Both branch filters can follow these links. If a match disappears, revert
  // the copy and metadata together to the standard catalogue at the next build.
  const links = guide.examples.flatMap(example => {
    const group = groups.find(g => g.indexable && g.size === example.size);
    const item = group?.items.find(p => p.brandSlug === slug && !p.kit && p.each &&
      p.stock.dubai && p.stock.sharjah && p.model === example.model && p.rating === example.rating &&
      (!example.year || p.year === example.year) &&
      (!example.runFlat || p.runFlat || /run[ -]?flat/i.test(p.title)));
    if (!item) return [];
    const label = [item.model, item.marking, item.rating, item.xl && "XL",
      example.runFlat && "Run Flat", example.year].filter(Boolean).join(" ");
    return [{label, href: "/products/" + encodeURIComponent(item.slug) + "/"}];
  });
  return links.length === guide.examples.length ? {...guide, links} : null;
}
