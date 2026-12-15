import type { SizeGroup } from "./sizePages";

// Nominal geometry from the size marking. Actual casing dimensions vary by model.
export function geometry(size: string) {
  const [width, ratio, rim] = size.split(/[R/]/).map(Number);
  const height = width * ratio / 100;
  const bead = rim * 25.4;
  const diameter = Math.round((height * 2 + bead) * 10) / 10;
  return { width, ratio, rim, height, diameter, bead };
}

// Continental Tyre Basics, load index reference, and EU tyre label speed categories.
// Do not interpret a dual-service rating as a single load or turn (Y) into Y.
const kilograms = [
  475,487,500,515,530,545,560,580,600,615,630,650,670,690,710,730,750,775,
  800,825,850,875,900,925,950,975,1000,1030,1060,1090,1120,1150,1180,1215,
  1250,1285,1320,1360,1400,1450,1500,1550,1600
] as const;
const speeds = new Map([["S",180], ["T",190], ["H",210], ["V",240], ["W",270], ["Y",300]]);

export function serviceRating(load?: number|string, speed?: string) {
  const index = String(load ?? "");
  return {
    kg: /^\d{2,3}$/.test(index) ? kilograms[Number(index)-82] : undefined,
    kph: speed === "(Y)" ? "300+" : speeds.get(speed ?? ""),
  };
}

export function tyreMarks(title:string, model = "") {
  const codes = title.match(/\b(?:BMW \*|(?:Porsche )?N[A-Z]?\d|MOE|MO1|MO|T[01]|LR|AO|JLR|Acoustic|Seal Inside)(?![a-zA-Z0-9])/gi) || [];
  return [...new Set(codes)].filter(code => !model.toLowerCase().includes(code.toLowerCase()));
}

type Listing = SizeGroup["items"][number];
export function sizePrices(list: Listing[], ar: boolean) {
  const t = (en:string, arabic:string) => ar ? arabic : en;
  const cash = (value:number) => value.toLocaleString("en-AE", {maximumFractionDigits:2});
  const priced = list.filter(p=>p.each !== null);
  const first = priced[0];
  if (!first) return "";
  const set = priced.find(p=>p.set !== null);
  const item = (p:Listing) => [p.brandName,p.model,p.rating].filter(Boolean).join(" ");
  const perTyre = t(item(first)+" is AED "+cash(first.each!)+" per tyre.", "سعر الإطار الواحد من "+item(first)+" هو "+cash(first.each!)+" درهم.");
  if(!set) return perTyre+" "+t(
    "Ask the branch to check the quantity before planning a visit for a pair or a full set.",
    "اطلب من الفرع تأكيد الكمية قبل زيارته لشراء إطارين أو طقم كامل.");
  const where = set.stock.dubai === "set" && set.stock.sharjah === "set"
    ? t("in Dubai and Sharjah","في دبي والشارقة")
    : set.stock.dubai === "set" ? t("in Dubai","في دبي") : t("in Sharjah","في الشارقة");
  if (set !== first) return perTyre+" "+t(
    "For four, the lowest confirmed set is "+item(set)+" at AED "+cash(set.set!)+" "+where+".",
    "لأربعة إطارات، أقل سعر لطقم مؤكد هو "+item(set)+" بمبلغ "+cash(set.set!)+" درهم "+where+".");
  const cost = t("Four cost AED "+cash(set.set!)+" "+where+".","سعر الأربعة "+cash(set.set!)+" درهم "+where+".");
  return perTyre+" "+cost;
}
