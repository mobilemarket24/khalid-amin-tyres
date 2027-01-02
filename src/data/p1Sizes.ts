import type { SizeGroup } from "../utils/sizePages.ts";
import { amountLabel } from "../utils/tyreSearchCopy.ts";

// The English buying notes describe specific, currently displayed variants.
// Fall back to the standard size page when a comparison no longer applies.
export function englishSizeGuide({ size, items, indexable }: SizeGroup, versions?: SizeGroup["items"]) {
  if (!indexable || items.length < 2) return;
  const find = (brand: string, model: RegExp, rating: string) =>
    items.find(p => !p.kit && p.each && p.brandSlug === brand && model.test(p.model || "") && p.rating === rating);

  switch (size) {
    case "195/65R15": {
      const otani = find("otani", /\bEK1000\b/i, "91H");
      const yokohama = find("yokohama", /\bES32\b/i, "95V");
      if (!otani || !yokohama) return;
      const dubai = items.find(p => !p.kit && p.each && p.stock.dubai === "set" && p.set);
      const quote = dubai?.each && dubai.set && dubai.brandName && dubai.model
        ? `In Dubai, the ${dubai.brandName} ${dubai.model} costs ${amountLabel(dubai.each, false)} per tyre or ${amountLabel(dubai.set, false)} for four.`
        : "Select a branch to check the price for one tyre or four.";
      return {
        title: "195/65R15 Tyre Prices in Dubai & Sharjah | 91H vs 95V",
        description: `${quote} Compare 195/65R15 ratings and check fitting in Al Quoz or Sharjah.`,
        link: "Check set prices by branch",
        heading: "How do I find the 195/65R15 price for four?",
        note: "Choose Dubai or Sharjah in the branch filter, then check the Set of 4 price on the model you want. If you see “Check first”, ask the branch to confirm four matching tyres. Check whether your car requires 91H or 95V before comparing totals.",
        picks: [otani, yokohama],
      };
    }
    case "215/55R17": {
      const e70b = find("yokohama", /\bE70B\b/i, "94V");
      const kc = find("otani", /\bKC1000\b/i, "98W");
      const eco = find("zeetex", /\bHP6000 Eco\b/i, "98W");
      if (!e70b || !kc?.xl || !eco?.xl) return;
      return {
        title: "215/55R17 Tyre Prices | 94V vs 98W XL in Dubai & Sharjah",
        description: "Compare 215/55R17 tyre prices in Dubai and Sharjah. Check 94V and 98W XL options, then select a branch to see prices for one, two or four tyres.",
        link: "Compare 94V and 98W XL",
        heading: "215/55R17 94V or 98W XL?",
        note: "The Yokohama E70B is rated 94V. The Otani KC1000 and Zeetex HP6000 Eco are rated 98W XL. Match the load index, speed rating and any XL requirement in your handbook. For a set of four, compare the total for four tyres of the same model and rating.",
        picks: [e70b, kc, eco],
      };
    }
    case "265/60R18": {
      const h = find("bfgoodrich", /Advantage Touring/i, "110H");
      const v = find("goodyear", /Assurance Maxguard SUV/i, "110V");
      if (!h || !v) return;
      return {
        title: "265/60R18 Tyre Prices in Dubai & Sharjah | 110H vs 110V",
        description: "Compare 265/60R18 SUV tyres rated 110H and 110V. Check the model, production year and price for the same quantity with fitting in Dubai or Sharjah.",
        link: "Check 110H and 110V ratings",
        heading: "How do I compare 265/60R18 quotes?",
        note: "The BFGoodrich and Goodyear tyres below share load index 110. H and V are different speed ratings. Check the letter in your handbook. For comparable quotes, send your preferred branch the model, rating, production year and quantity. Ask for the fitted total and earliest available slot.",
        picks: [h, v],
      };
    }
    case "275/60R20": {
      // brandComparison already checks the D684 slugs, production years and branch visibility.
      if (versions?.length !== 2 || !versions.every(p => p.rating === "115H" && /\bD684\b/i.test(p.model || ""))) return;
      return {
        title: "275/60R20 Tyre Prices in Dubai & Sharjah | D684 2025 vs 2026",
        description: "Compare 275/60R20 tyre prices in Dubai and Sharjah. Check the 2025 and 2026 Bridgestone Dueler H/T D684 115H listings for the same quantity.",
        link: "Compare D684 production years",
        heading: "Bridgestone Dueler H/T D684 from 2025 or 2026?",
        note: "Both listings are for the 275/60R20 115H. The year refers to tyre production. Select one branch and compare the same quantity for each year. If you want four from the same year, ask the branch to confirm the date code on each tyre before booking.",
        picks: versions,
      };
    }
    case "285/70R17": {
      const ko3 = find("bfgoodrich", /\bKO3\b/i, "126/123S");
      const cooper = find("cooper", /AT3 XLT/i, "121/118S");
      const g015 = find("yokohama", /\bG015\b/i, "117T");
      if (ko3?.marking !== "LT285/70R17" || cooper?.marking !== "LT285/70R17" || g015?.marking !== size) return;
      return {
        title: "285/70R17 Tyre Prices | LT Options in Dubai & Sharjah",
        description: "Compare the BFGoodrich KO3 LT285/70R17 126/123S, Cooper AT3 XLT 121/118S and Yokohama G015 117T. Check the full sidewall code before ordering.",
        link: "Compare LT markings",
        heading: "What does LT mean on a 285/70R17 tyre?",
        note: "LT means Light Truck. The BFGoodrich KO3 carries LT285/70R17 126/123S and the Cooper carries LT285/70R17 121/118S. The Yokohama G015 is listed as 285/70R17 117T. Send the branch a photo of the full marking and your vehicle label to confirm the required specification.",
        picks: [ko3, cooper, g015],
      };
    }
  }
}
