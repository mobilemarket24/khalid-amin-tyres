// محتوای یکتا برای صفحات برند.
// هر برندی که اینجا تعریف شود، به‌جای متن قالبی، متن و متای اختصاصی می‌گیرد.
// برندهای تعریف‌نشده همان رفتار قبلی (قالبی) را دارند و بخش محتوا رندر نمی‌شود.

export interface BrandHighlight {
  title: string;
  text: string;
}

export interface BrandContent {
  metaTitle: string;
  metaDescription: string;
  heroSubtitle: string;
  intro: string[];
  highlights: BrandHighlight[];
  sectionTitle: string;
}

export const BRAND_CONTENT: Record<string, BrandContent> = {
  zetum: {
    metaTitle: "Zetum Tyres in Dubai & Sharjah | Prices by Size",
    metaDescription:
      "Compare Zetum KH25, KL21, KL51, KU26 and KU39 tyres by size. Check the price per tyre and ask about fitting in Al Quoz or Sharjah Industrial Area 4.",
    heroSubtitle: "Find your Zetum pattern by size and compare prices at the Dubai and Sharjah branches.",
    sectionTitle: "Which Zetum pattern matches your tyre size?",
    intro: [
      "Start with the full size on your vehicle’s tyre placard. If it lists different sizes for the front and rear, send both sizes and the quantity for each axle to Al Quoz or Sharjah Industrial Area 4 for a quote.",
    ],
    highlights: [
      {
        title: "17-inch wheels",
        text: "Look for KH25 in 215/55R17, KL21 in 225/65R17 and KL51 in 265/65R17.",
      },
      {
        title: "18-inch wheels",
        text: "For 235/45R18, open the KU26 listing. Check the load and speed codes on your tyre when asking for a matching replacement.",
      },
      {
        title: "20-inch wheels",
        text: "For 275/60R20, look for KL51. The two KU39 listings cover 245/40ZR20 and 275/35ZR20. Each size has its own price.",
      },
    ],
  },

  davanti: {
    metaTitle: "Davanti Tyres in Dubai & Sharjah | Khalid Amin Tyres",
    metaDescription:
      "Davanti DX640 tyres in Dubai and Sharjah — UK-designed ultra-high-performance tyres in 16 to 22-inch sizes, with fitting and WhatsApp pricing at both branches.",
    heroSubtitle:
      "Davanti is the brand we stock in the widest range of sizes, from family saloons to 22-inch performance SUVs. Send us your size for today's price.",
    sectionTitle: "About Davanti tyres",
    intro: [
      "Davanti is a UK-based tyre brand that designs and develops its tyres in Great Britain. It launched in 2015, which makes it far younger than the household names — and that is a large part of why it is priced well below them. For drivers who want a genuine performance tyre on a performance car without paying premium-brand prices, Davanti has become one of the most practical choices on the market, and it is the brand we carry in the most sizes.",
      "The DX640 was one of the first two patterns Davanti released and has grown into its most popular tyre. It is an ultra-high-performance summer tyre for passenger cars and SUVs, using a silica-rich compound for grip on dry and wet roads. As a summer tyre it is built for warm conditions rather than cold-weather grip, which suits UAE roads well. We stock it from 16-inch saloon fitments up to 22-inch low-profile sizes, including SUV sizes such as 275/60R20 and 285/65R17 — so if a premium tyre in your exact size is out of stock or over budget, there is a good chance a DX640 is on the shelf.",
    ],
    highlights: [
      {
        title: "Performance for less",
        text: "An ultra-high-performance tyre at a fraction of the price of premium brands in the same size.",
      },
      {
        title: "Widest size range",
        text: "16 to 22-inch fitments covering saloons, sports cars and SUVs — the most sizes of any brand we carry.",
      },
      {
        title: "Summer compound",
        text: "Silica-rich tread compound designed for grip on warm, dry and wet roads.",
      },
    ],
  },

  cooper: {
    metaTitle: "Cooper Tyres in Dubai & Sharjah | Khalid Amin Tyres",
    metaDescription:
      "Cooper Discoverer AT3 all-terrain tyres in Dubai and Sharjah for 4x4s and pickups that mix highway and desert driving. Fitting at both branches.",
    heroSubtitle:
      "Cooper's Discoverer AT3 range is built for 4x4s and pickups that split their time between the highway and the sand. Send us your size for today's price.",
    sectionTitle: "About Cooper tyres",
    intro: [
      "Cooper is an American tyre maker whose history goes back to 1914 in Ohio, with its headquarters in Findlay, Ohio. Since 2021 it has been part of Goodyear. Cooper has always been strongest in tyres for SUVs, pickups and light trucks, and its Discoverer range is the line 4x4 owners know it for. In the UAE that makes it a natural fit for drivers who commute on the highway during the week and head out to the desert at the weekend.",
      "The Discoverer AT3 comes in three versions, and choosing the right one matters more than choosing the size. The AT3 4S is the most road-focused, aimed at cars and SUVs that rarely leave tarmac. The AT3 LT is the middle ground for pickups and 4x4s that see regular dirt tracks. The AT3 XLT is the most aggressive: scalloped shoulders and a more rugged sidewall give it extra grip in sand, mud and ruts, and its stronger construction carries more load for towing and heavy hauling. The trade-off is that it gives up a little on-road refinement and efficiency compared with the 4S. Tell us how you use your vehicle and we will recommend the version that suits it.",
    ],
    highlights: [
      {
        title: "Built for 4x4s",
        text: "SUV, pickup and light-truck tyres are Cooper's core business, not a side line.",
      },
      {
        title: "Highway to sand",
        text: "All-terrain tread for tarmac during the week and desert driving at the weekend.",
      },
      {
        title: "Three AT3 versions",
        text: "4S for mostly road use, LT as the all-rounder, XLT for heavy loads and tough off-road work.",
      },
    ],
  },

  yokohama: {
    metaTitle: "Yokohama Tyres in Dubai & Sharjah | Khalid Amin Tyres",
    metaDescription:
      "Yokohama tyres in Dubai and Sharjah — ADVAN performance, BluEarth everyday and GEOLANDAR 4x4 ranges, with fitting and WhatsApp pricing at both branches.",
    heroSubtitle:
      "From everyday saloons to performance SUVs and desert 4x4s, Yokohama covers it with three tyre families. Send us your size for today's price.",
    sectionTitle: "About Yokohama tyres",
    intro: [
      "Yokohama is a Japanese tyre maker founded in 1917, originally as a joint venture with the American company BFGoodrich. Rather than building its range around one flagship tyre, Yokohama organises its passenger tyres into three families, each designed around a different kind of driving. That makes it one of the few brands that can cover a household's commuter saloon, family SUV and weekend 4x4 without switching to a different maker for each.",
      "ADVAN is the performance family, tuned for sharp dry-road handling and stability at speed on sports cars, premium saloons and performance SUVs — the ADVAN V61 is an example. BluEarth is the everyday family, built around fuel efficiency, balanced wet grip and long wear; the BluEarth-Es ES32 is a sensible choice for a daily-driven saloon. GEOLANDAR is the SUV and 4x4 family, and the Geolandar A/T G015 is an all-terrain tyre that blends on-road comfort with off-road grip, suiting vehicles that cover highway kilometres during the week and sand or gravel tracks at the weekend. Tell us your car and how you drive it, and we will point you to the right family.",
    ],
    highlights: [
      {
        title: "Three tyre families",
        text: "ADVAN for performance, BluEarth for everyday efficiency, GEOLANDAR for SUVs and 4x4s.",
      },
      {
        title: "Japanese, since 1917",
        text: "More than a century of tyre making from one of Japan's established tyre manufacturers.",
      },
      {
        title: "One brand, every car",
        text: "Saloon, family SUV and weekend 4x4 can all run on Yokohama, each with the right pattern.",
      },
    ],
  },

  michelin: {
    metaTitle: "Michelin Tyres in Dubai & Sharjah | Khalid Amin Tyres",
    metaDescription:
      "Michelin tyres in Dubai and Sharjah — Primacy, Pilot Sport, Defender and CrossClimate ranges. Fitting, balancing and WhatsApp pricing at both branches.",
    heroSubtitle:
      "Michelin is the tyre most UAE drivers choose when they want tread life that lasts. Tell us your size and we will confirm stock and price from the nearest branch.",
    sectionTitle: "About Michelin tyres",
    intro: [
      "Michelin has built its reputation on tyres that stay safe late in their life rather than only when new. For UAE drivers that matters: long highway runs between the Emirates, high summer road temperatures and constant air-conditioning load all wear a tyre faster than city driving in a cooler climate. A Michelin casing is usually chosen by owners who keep a car for several years and want the cost per kilometre to work out lower, even if the price per tyre is higher at the start.",
      "The ranges we are asked for most are Primacy for quiet saloon comfort, Pilot Sport for performance cars and sports saloons, Defender and Latitude for SUVs doing mixed highway and light off-road use, and CrossClimate where a driver wants one tyre that copes with sudden rain. If you are unsure which range fits your car, send us the model year and the size written on your current sidewall and we will tell you what Michelin offers for it.",
    ],
    highlights: [
      {
        title: "Long tread life",
        text: "Chosen by drivers covering high annual mileage between Dubai, Sharjah and the Northern Emirates.",
      },
      {
        title: "Wet braking",
        text: "A strong option for the short, heavy rain spells the UAE gets in winter months.",
      },
      {
        title: "Full size range",
        text: "From 16-inch saloon fitments up to 22-inch SUV sizes, ordered in when not in branch stock.",
      },
    ],
  },

  bridgestone: {
    metaTitle: "Bridgestone Tyres in Dubai & Sharjah | Khalid Amin Tyres",
    metaDescription:
      "Bridgestone tyres in Dubai and Sharjah — Dueler, Turanza, Potenza and Ecopia. Popular Land Cruiser and Patrol sizes with fitting at both branches.",
    heroSubtitle:
      "Bridgestone is the factory-fitted tyre on many of the SUVs and saloons sold in the Gulf. Send us your size and we will confirm branch stock and today's price.",
    sectionTitle: "About Bridgestone tyres",
    intro: [
      "Bridgestone is often the tyre a car left the factory with, which is why so many owners in Dubai and Sharjah replace like for like. Keeping the original fitment means the ride, steering weight and noise level stay the way the manufacturer tuned them — something drivers of large SUVs notice immediately if they switch to an unfamiliar brand.",
      "The Dueler H/T range is the one we move most, because it suits the Land Cruiser, Patrol, Prado and similar 20-inch SUV fitments that dominate UAE roads. Alongside it we supply Turanza for comfort-focused saloons, Potenza where an owner wants sharper response, and Ecopia where fuel use matters. Production year is worth asking about on any tyre purchase, and we list it openly on every Bridgestone we stock.",
    ],
    highlights: [
      {
        title: "OE fitment",
        text: "Matches the original specification on many Japanese SUVs and saloons sold in the region.",
      },
      {
        title: "Dueler for SUVs",
        text: "Highway-terrain pattern built for stable, quiet running on long Emirates highway drives.",
      },
      {
        title: "Production year shown",
        text: "We publish the manufacturing year on each listing so you know exactly what you are buying.",
      },
    ],
  },

  pirelli: {
    metaTitle: "Pirelli Tyres in Dubai & Sharjah | Khalid Amin Tyres",
    metaDescription:
      "Pirelli tyres in Dubai and Sharjah — P Zero, Cinturato and Scorpion ranges for performance and luxury cars. Fitting and WhatsApp pricing at both branches.",
    heroSubtitle:
      "Pirelli is the fitment of choice on a large share of the performance and luxury cars driven in Dubai. Send us your size and we will confirm availability.",
    sectionTitle: "About Pirelli tyres",
    intro: [
      "Pirelli sits at the performance end of the market, and in Dubai that is exactly where a lot of the car park sits too. Many German and Italian performance models are homologated on Pirelli from new, sometimes with a manufacturer-specific marking on the sidewall. Fitting the marked version matters on these cars, because the compound and construction were tuned alongside that model's suspension and electronics.",
      "P Zero covers the sports and high-performance fitments, Cinturato handles premium saloons where rolling resistance and quietness come first, and Scorpion is the SUV line. Several Cinturato sizes are also offered with Seal Inside technology, which lets a tyre hold pressure after a small tread puncture — useful on roads where debris is common. Tell us the size and any letter marking on your current tyre and we will match it correctly.",
    ],
    highlights: [
      {
        title: "Performance fitments",
        text: "P Zero and Cinturato sizes for German, Italian and Japanese performance cars.",
      },
      {
        title: "Seal Inside options",
        text: "Selected sizes can seal small tread punctures and hold pressure until you reach us.",
      },
      {
        title: "Correct markings",
        text: "We check manufacturer sidewall markings so the replacement matches the original homologation.",
      },
    ],
  },

  dunlop: {
    metaTitle: "Dunlop Tyres in Dubai & Sharjah | Khalid Amin Tyres",
    metaDescription:
      "Dunlop tyres in Dubai and Sharjah — SP Sport and Grandtrek ranges for saloons, SUVs and 4x4s. Fitting, balancing and fast WhatsApp pricing.",
    heroSubtitle:
      "Dunlop gives sharp handling without a premium price tag, and the Grandtrek line is a long-standing favourite on UAE 4x4s. Send us your size for a quote.",
    sectionTitle: "About Dunlop tyres",
    intro: [
      "Dunlop tends to be the choice of drivers who want responsive steering and a firm, planted feel but do not want to pay the very top of the market. It is a practical middle ground, and in the UAE it is particularly well known through the Grandtrek range fitted to 4x4s used for both highway driving and weekend desert trips.",
      "For saloons and crossovers, SP Sport covers most common 16 to 19-inch sizes with a bias towards handling response. For larger SUVs and pickups, Grandtrek offers patterns aimed at mixed surfaces where a tyre has to stay composed on hot asphalt and still cope with sand and gravel. If you drive out of the city at weekends, tell us — it changes which pattern we recommend.",
    ],
    highlights: [
      {
        title: "Handling focus",
        text: "A firmer, more responsive feel than comfort-first tyres in the same price band.",
      },
      {
        title: "Grandtrek for 4x4",
        text: "Patterns suited to drivers mixing highway kilometres with weekend desert and gravel use.",
      },
      {
        title: "Value positioning",
        text: "A sensible step between budget tyres and the premium brands, with real brand backing.",
      },
    ],
  },

  continental: {
    metaTitle: "Continental Tyres in Dubai & Sharjah | Khalid Amin Tyres",
    metaDescription:
      "Continental tyres in Dubai and Sharjah — PremiumContact, SportContact and CrossContact ranges. German engineering with fitting at both branches.",
    heroSubtitle:
      "Continental is the tyre to ask for when braking distance is your priority. Send us your size and we will confirm stock at the Dubai or Sharjah branch.",
    sectionTitle: "About Continental tyres",
    intro: [
      "Continental's engineering reputation rests heavily on braking, and that is a sensible priority on UAE roads where traffic moves quickly and stops suddenly. Independent European tyre testing has consistently placed Continental near the top for stopping distance in both dry and wet conditions, which is why it is a common original fitment on German cars and why many owners here stay with it at replacement time.",
      "PremiumContact is the saloon and crossover line where comfort and braking are balanced, SportContact covers performance fitments, and CrossContact is built for SUVs. Compound choice matters a great deal in Gulf heat, so if your car came on a European-market tyre it is worth asking us whether the same size is offered in a specification better suited to sustained high ambient temperatures.",
    ],
    highlights: [
      {
        title: "Braking performance",
        text: "Consistently strong dry and wet stopping distances in independent European testing.",
      },
      {
        title: "German OE fitment",
        text: "A frequent factory fitment on German saloons, estates and SUVs sold in the region.",
      },
      {
        title: "Heat-suited specs",
        text: "We advise on the specification best matched to sustained Gulf summer temperatures.",
      },
    ],
  },
};

export function getBrandContent(slug: string): BrandContent | null {
  return BRAND_CONTENT[slug.toLowerCase()] ?? null;
}
