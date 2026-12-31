import { arabicBrandNames } from "../data/brandArabic.ts";
import { patrolSizes } from "../data/patrol.ts";
import { examples, oeStock } from "../data/pirelliOE.ts";
import { cities } from "./tyreStock.ts";
import { sizePath, type SizeGroup } from "./sizePages.ts";
import { amountLabel } from "./tyreSearchCopy.ts";
import { tyreMarks } from "./sizeSpecs.ts";

type Tyre = SizeGroup["items"][number];
type City = typeof cities[number];
type Link = { href: string; label: string; detail?: string; price?: string };
type Section = { title: string; links: Link[]; note?: string };
// Ordered by rim diameter. Only link to models still eligible for the home catalogue.
const sizePicks = [
  "sailun-atrezzo-eco-205-50r17-93w-2026",
  "sailun-terramax-at-275-65r17-115s-2026",
  "zeetex-ht5000-max-255-70r18-113h-2026",
  "yokohama-geolandar-cv-g058-225-55r19-99v-2026",
  "kumho-ecsta-ps71-275-35r20-102y-2026",
  "yokohama-advan-sport-v107-275-35r20-102y-2026",
  "laufenn-s-fit-as-lh01-275-50r20-113w-2026",
];
// Today's crawl audit identified these size hubs. Keep previous product-link
// experiments intact; only link real indexable stock and published brands.
const priorityHubs = [
  ["225/60R16", "falken"],
  ["235/40R18", "davanti"],
  ["265/60R18", "goodyear"],
] as const;
const guide = "/tyres/pirelli/oe-markings/";
const featuredInGuide = new Set<string>([...oeStock, ...examples].map(row => row[4]));
const validSlug = (slug: string) => /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(slug);
const confirmed = (p: Tyre, city: City) => p.stock[city] === "set" || p.stock[city] === "limited";

// Each list is small. Keep different brands or sizes visible even after a bulk import.
function varied<T>(rows: T[], key: (row: T) => string, limit: number) {
  const seen = new Set<string>(), first: T[] = [], rest: T[] = [];
  for (const row of rows) {
    const value = key(row);
    (seen.has(value) ? rest : first).push(row);
    seen.add(value);
    if (first.length === limit) break;
  }
  return first.concat(rest).slice(0, limit);
}

// Build once from the same active, normalised inventory used by the size pages.
// A kit has two size records but only one product URL. Never compare it to singles.
export function createTyreLinks(groups: SizeGroup[], dates: Map<string, number>, brands: Set<string>) {
  const bySize = new Map<string, SizeGroup>();
  const bySlug = new Map<string, { item: Tyre; group: SizeGroup }>();
  const byModel = new Map<string, Tyre[]>();
  const modelKey = (p: Tyre) => p.brandSlug && p.model?.trim()
    ? p.brandSlug + "/" + p.model.trim().toLowerCase() : "";
  const fresh = (a: Tyre, b: Tyre) =>
    (dates.get(b.slug) || 0) - (dates.get(a.slug) || 0) || a.slug.localeCompare(b.slug);
  for (const group of groups) {
    if (group.indexable) bySize.set(sizePath(false, group.size), group);
    for (const item of group.items) {
      if (!validSlug(item.slug) || !cities.some(c => item.stock[c]) || bySlug.has(item.slug)) continue;
      bySlug.set(item.slug, { item, group });
      const key = modelKey(item);
      if (key && !item.kit) {
        if (!byModel.has(key)) byModel.set(key, []);
        byModel.get(key)!.push(item);
      }
    }
  }
  const recent = [...bySlug.values()].map(row => row.item)
    .filter(p => !p.kit && cities.some(c => confirmed(p, c))).sort(fresh);

  return (pathname: string, excludedSlugs: string[] = []): Section[] => {
    const ar = pathname.startsWith("/ar/");
    const root = ar ? "/ar" : "";
    const path = pathname.slice(root.length);
    const t = (en: string, arabic: string) => ar ? arabic : en;
    const cityName = (city: City) => city === "dubai" ? t("Dubai", "دبي") : t("Sharjah", "الشارقة");
    const brand = (p: Tyre) => (ar && p.brandSlug && Object.hasOwn(arabicBrandNames, p.brandSlug)
      ? arabicBrandNames[p.brandSlug] : p.brandName) || p.brandSlug || "";
    const excluded = new Set(excludedSlugs);
    const sections: Section[] = [];
    const add = (title: string, links: Link[], note?: string) => {
      if (links.length) sections.push({ title, links, note });
    };
    const card = (p: Tyre): Link => ({
      href: root + "/products/" + p.slug + "/",
      label: p.model ? [brand(p), p.model].filter(Boolean).join(" ") : p.title || p.marking,
      price: p.each ? amountLabel(p.each,ar) + t(" per tyre"," للإطار") : undefined,
      detail: [p.marking, p.load && p.speed && p.rating, p.xl && "XL", p.runFlat && "Run Flat",
        ...tyreMarks(p.title || "", p.model)]
        .filter(Boolean).join(" ") + (p.year ? " · " + p.year : ""),
    });
    const slug = path.match(/^\/products\/([^/]+)\/$/)?.[1];
    const current = slug && bySlug.get(slug);
    if (current) {
      const { item, group } = current;
      excluded.add(item.slug);
      const shared = (p: Tyre) => cities.some(c => item.stock[c] && p.stock[c]);
      const eligible = (p: Tyre) => !p.kit && bySlug.has(p.slug) && !excluded.has(p.slug) && shared(p);
      const peers = item.kit ? [] : group.items.filter(eligible);
      if (peers.length) {
        // These are comparisons. Matching dimensions alone never establish fitment.
        const score = (p: Tyre) => Number(!!item.load && !!item.speed && p.rating === item.rating) * 8
          + Number(!!p.runFlat === !!item.runFlat) * 4 + Number(!!p.xl === !!item.xl) * 2
          + Number(cities.some(c => item.stock[c] && confirmed(p, c)));
        const ranked = peers.sort((a,b) => score(b) - score(a) || fresh(a,b));
        add(t("Compare tyres in ", "قارن إطارات بمقاس ") + group.size, ranked.slice(0, 4).map(card),
          t("Check the load, speed and approval markings against your vehicle’s requirements.",
            "تحقّق من الحمولة والسرعة ورموز الاعتماد المطلوبة لسيارتك."));
      } else if (!item.kit) {
        const others = (byModel.get(modelKey(item)) || []).filter(p =>
          eligible(p) && bySlug.get(p.slug)!.group !== group).sort(fresh);
        add(t("Other sizes of this model", "مقاسات أخرى من الطراز نفسه"),
          varied(others, p => bySlug.get(p.slug)!.group.size, 3).map(card),
          t("Choose only a size approved for your vehicle.", "اختر فقط مقاساً معتمداً لسيارتك."));
      }
      const links: Link[] = [];
      if (item.brandSlug === "pirelli") links.push({ href: root + guide,
        label: t("Read Pirelli approval codes", "دليل رموز اعتماد بيريللي") });
      for (const city of cities.filter(c => item.stock[c])) {
        if (!item.kit && patrolSizes.some(size => size === group.size)) {
          links.push({ href: root + "/tyres-" + city + "/nissan-patrol/",
            label: t("Check Nissan Patrol sizes in ", "راجع مقاسات نيسان باترول في ") + cityName(city) });
        }
        links.push({ href: root + "/mobile-tyre-fitting-" + city + "/",
          label: t("Mobile tyre fitting in ", "تركيب الإطارات المتنقل في ") + cityName(city) });
      }
      add(t("Fitting and guides", "التركيب والأدلة"), links);
      return sections;
    }

    const group = bySize.get(path);
    if (group) {
      const names = new Map<string, Link>();
      for (const p of group.items) {
        if (!p.brandSlug || !brands.has(p.brandSlug) || !validSlug(p.brandSlug)) continue;
        names.set(p.brandSlug, { href: root + "/tyres/" + p.brandSlug + "/",
          label: t(brand(p) + " tyres", "إطارات " + brand(p)) });
      }
      add(t("Explore brands offering ", "تصفّح ماركات مقاس ") + group.size, [...names.values()]);
      return sections;
    }
    const branch = cities.find(c => path === "/tyres-" + c + "/");
    if (path === "/" || branch || path === guide) {
      const choices = recent.filter(p => !excluded.has(p.slug) && (!branch || confirmed(p, branch)) &&
        (path !== guide || (p.brandSlug === "pirelli" && !featuredInGuide.has(p.slug))));
      const heading = path === guide ? t("More Pirelli tyres", "المزيد من إطارات بيريللي")
        : branch ? t("Recently listed in ", "إطارات أضيفت مؤخراً في ") + cityName(branch)
        : t("New to our tyre catalogue", "أحدث الإطارات في الكتالوج");
      const featured = varied(choices, p => branch || path === guide
        ? bySlug.get(p.slug)!.group.size : p.brandSlug || p.slug, 6);
      add(heading, featured.map(card));
      if (path === "/") {
        const candidates = new Map(choices.map(p => [p.slug, p]));
        for (const p of featured) candidates.delete(p.slug);
        const picks = sizePicks.flatMap(slug => {
          const item = candidates.get(slug);
          if (!item) return [];
          const size = bySlug.get(slug)!.group.size;
          const name = [brand(item), item.model].filter(Boolean).join(" ");
          return [{ href: root + "/products/" + slug + "/", label: [size, name].filter(Boolean).join(" · ") }];
        });
        add(t("Selected tyres by size", "إطارات مختارة حسب المقاس"), picks,
          t("Match the size, load index and speed rating to your vehicle’s requirements.",
            "تحقّق من أن المقاس ومؤشر الحمولة ورمز السرعة تناسب متطلّبات سيارتك."));
        const hubs = new Map<string, Link>();
        for (const [size, slug] of priorityHubs) {
          const group = bySize.get(sizePath(false,size));
          if (!group || !group.items.some(p => !p.kit && cities.some(c => confirmed(p,c)))) continue;
          const href = sizePath(ar,size);
          hubs.set(href,{href,label:size});
          const item = group.items.find(p => p.brandSlug === slug && !p.kit && cities.some(c=>confirmed(p,c)));
          if (item && brands.has(slug)) {
            const href = root + "/tyres/" + slug + "/";
            hubs.set(href,{href,label:t(brand(item)+" tyres","إطارات "+brand(item))});
          }
        }
        add(t("Browse tyre sizes and brands", "تصفّح مقاسات وماركات الإطارات"), [...hubs.values()]);
      }
      return sections;
    }

    const service = path.match(/^\/(?:mobile-tyre-fitting|wheel-alignment|wheel-balancing|rims)-(dubai|sharjah)\/$/);
    const city = service?.[1] as City | undefined;
    if (city || path === "/rims/24-inch/") {
      const sizes = [...bySize.values()].filter(g => city || g.rim === 24)
        .map(g => ({ group: g, count: g.items.filter(p => !p.kit && (city
          ? confirmed(p, city) : cities.some(c => confirmed(p, c)))).length }))
        .filter(row => row.count).sort((a,b) => b.count - a.count || a.group.size.localeCompare(b.group.size));
      add(city ? t("Shop by tyre size in ", "تسوّق حسب مقاس الإطار في ") + cityName(city)
        : t("Explore 24-inch tyre sizes", "تصفّح مقاسات إطارات 24 إنش"),
        varied(sizes, row => String(row.group.rim), 6).map(({group:g}) => ({
          href: sizePath(ar, g.size), label: g.size,
        })));
    }
    return sections;
  };
}
