import type { BranchKey } from "../data/business";

export type BranchOffer = {
  base: number;
  deal: number;
  factor: 1 | 4;
  branches: BranchKey[];
  start: number;
  end: number;
  services: string[];
  oil: number;
};

const labels = new Map([
  ["نصب", ["fitting", "التركيب"]],
  ["بالانس", ["balancing", "الترصيص"]],
  ["والف", ["valves", "البلف"]],
]);

// A catalogue page can predate the active campaign. Do not display a
// conflicting price while the new static product page is still building.
export function eligibleOffer(o: BranchOffer, now: number, regular: number, set: boolean) {
  const fils = (price: number) => Math.round(price * 100);
  return !!o && Number.isFinite(now) && Number.isFinite(o.start) && Number.isFinite(o.end)
    && o.start <= now && now < o.end && o.end <= 8.64e15
    && (o.factor === 1 || (!set && o.factor === 4))
    && Number.isFinite(o.base) && Number.isFinite(o.deal) && o.deal > 0 && o.deal < o.base
    && fils(o.base) === fils(regular) * o.factor
    && Array.isArray(o.branches) && o.branches.length > 0
    && o.branches.every(b => b === "sharjah" || b === "dubai")
    && Array.isArray(o.services) && o.services.every(key => labels.has(key))
    && Number.isFinite(o.oil) && o.oil >= 0 && o.oil <= 100;
}

export function offerCopy(o: BranchOffer, ar: boolean, rim: boolean, set: boolean) {
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const money = (v: number) => {
    const text = v.toLocaleString("en-AE", {maximumFractionDigits: 2});
    return t("AED " + text, text + " درهم");
  };
  const four = set || o.factor === 4;
  const quantity = rim
    ? (four ? t("4 rims", "٤ جنوط") : t("1 rim", "جنط واحد"))
    : (four ? t("4 tyres", "٤ إطارات") : t("1 tyre", "إطار واحد"));
  const services = o.services.map(key => labels.get(key)![ar ? 1 : 0]).join(t(", ", "، "));
  const perks = [
    services && t("Free " + services, services + " مجاناً"),
    o.oil > 0 && t(`${o.oil}% off the full oil change with this fitting`, `خصم ${o.oil}% على كامل قيمة تغيير الزيت عند التركيب`),
  ].filter(Boolean).join(" · ");
  const date = new Intl.DateTimeFormat(ar ? "ar-AE" : "en-GB", {
    timeZone: "Asia/Dubai", month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", numberingSystem: "latn",
  });
  return {
    base: money(o.base), deal: money(o.deal), quantity, perks,
    dates: `${date.format(o.start)} – ${date.format(o.end)}` + t(" (Dubai time)", " (بتوقيت دبي)"),
  };
}

export function offerTime(ms: number, ar: boolean) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(seconds / 86400);
  const prefix = !days ? "" : ar
    ? (days === 2 ? "يومان" : days + (days >= 3 && days <= 10 ? " أيام" : " يوم"))
    : days + (days === 1 ? " day" : " days");
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, "0")).join(":");
  return [prefix, "\u2066" + clock + "\u2069"].filter(Boolean).join(" ");
}

