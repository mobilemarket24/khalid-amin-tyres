import { branchTyrePackage } from "./branchTyrePackage.ts";
import { isScorpionLR } from "./scorpionZeroLR.ts";
import { arabicBrandNames } from "../data/brandArabic.ts";
import { axleSet, axleMark, axleInfo, isUrusSet, matchedKit, setContents } from "../data/staggeredTyres.ts";
import { tyreMarks } from "./sizeSpecs.ts";
import { tyreStock, type StockSource, type TyreStock } from "./tyreStock.ts";
import { vehicleCheck, type VehicleInput } from "./tyreVehicles.ts";

type Product = StockSource & {
  slug:string; title:string; model?:string|null; brands?:{slug?:string;name?:string}|null;
  size_display?:string|null; manufacture_year?:number|string|null; tire_year?:number|string|null;
  load_index?:string|number|null; tire_load_index?:string|number|null;
  speed_rating?:string|null; tire_speed_rating?:string|null; run_flat?:boolean|null;
  price?:string|number|null; price_aed?:string|number|null; price_visible?:boolean|null;
  suitable_cars?:unknown;
};

export function places(stock:TyreStock, ar:boolean) {
  const confirmed = (v:TyreStock["dubai"]) => v === "set" || v === "limited";
  const exact = confirmed(stock.dubai) || confirmed(stock.sharjah);
  const dubai = exact ? confirmed(stock.dubai) : !!stock.dubai;
  const sharjah = exact ? confirmed(stock.sharjah) : !!stock.sharjah;
  const city = dubai && sharjah ? (ar ? "دبي والشارقة" : "Dubai and Sharjah")
    : dubai ? (ar ? "دبي" : "Dubai") : sharjah ? (ar ? "الشارقة" : "Sharjah") : "";
  return { city, exact };
}

export function amountLabel(price:number, ar:boolean) {
  const value = price.toLocaleString("en-AE", {maximumFractionDigits:2});
  return ar ? value+" درهم" : "AED "+value;
}

const compact = (s:string) => s.trim().replace(/\s+/g," ");
const parts = (...words:unknown[]) => words.filter(Boolean).join(" ");
function tyreName(p:Product, ar:boolean, size:string) {
  const slug = p.brands?.slug;
  const en = p.brands?.name?.trim() || "";
  const brand = ar && slug && Object.hasOwn(arabicBrandNames,slug) ? arabicBrandNames[slug] : en;
  const raw = compact(p.title || "").replace(/(?:AED\s*[0-9,.]+|[0-9,.]+\s*(?:درهم|د\.إ))/gi, "").trim();
  const model = compact(p.model || "");
  const load = p.load_index || p.tire_load_index;
  const speed = p.speed_rating || p.tire_speed_rating;
  const rating = load && speed ? (speed==="(Y)" ? "("+load+"Y)" : String(load)+speed) : "";
  // The model may already include its brand, approval, or size. Keep the
  // actual sidewall size (e.g. HL, LT, ZR), not the simplified URL key.
  let pattern = model || raw;
  if (en && pattern.toLowerCase().startsWith(en.toLowerCase()+" ")) pattern = pattern.slice(en.length).trim();
  const has = (word:string) => !!word && pattern.toLowerCase().includes(word.toLowerCase());
  const flags = [...tyreMarks(raw,pattern)];
  for (const flag of ["ContiSilent","FR","PNCS","ELECT"]) {
    if (raw.split(" ").includes(flag) && !has(flag)) flags.push(flag);
  }
  return parts(brand,pattern,!has(size) && size,!has(rating) && rating,
    /\bXL\b/i.test(raw) && !has("XL") && !/\bXL\b/i.test(size) && "XL",
    p.run_flat && !/run[- ]?flat|RFT/i.test(pattern) && "Run Flat", ...flags);
}

// The same string feeds HTML metadata, social previews and Product JSON-LD.
// Stock, price and unit come from the current public offer at each build.
export function tyreSearchCopy(p:Product, ar:boolean, verified?:VehicleInput["reviewed"], dimension = "") {
  const t = (en:string,arabic:string) => ar ? arabic : en;
  const kit = axleSet(p.slug);
  const size = p.size_display?.trim() || dimension;
  const year = String(p.manufacture_year || p.tire_year || "");
  const validYear = /^(?:19|20)\d{2}$/.test(year) ? year : "";
  const matched = matchedKit(kit?.slug);
  const name = matched ? t(matched.name,matched.nameAr) : kit ? (isUrusSet(kit.slug) ? t("Pirelli P ZERO PZ4 L Urus","بيريللي P ZERO PZ4 L أوروس")
    : t("Yokohama BluEarth-GT AE51","يوكوهاما BluEarth-GT AE51")) : tyreName(p,ar,size);
  const base = kit && !matched ? parts(name, kit.axles.map(a=>a.size).join(" + ")) : name;
  const identity = base + (validYear && !base.includes(validYear) ? " · "+validYear : "");
  const value = Number(p.price ?? p.price_aed);
  const price = p.price_visible !== false && Number.isFinite(value) && value > 0 ? amountLabel(value,ar) : "";
  const {city,exact} = places(tyreStock(p),ar);
  const vehicle = vehicleCheck({ size, title:p.title, model:p.model || "", cars:p.suitable_cars,
    reviewed:verified, kit:!!kit }, ar);
  const unit = kit ? t("per set of 4","للطقم من 4 إطارات") : t("per tyre","للإطار الواحد");
  const where = city && exact ? t(" in "," في ")+city : "";
  const offer = price ? price+" "+unit+where+"."
    : t("Request a price","اطلب السعر")+(city ? t(" in "," في ")+city : "")+".";
  const checkStock = price && !exact ? (city
    ? t("Confirm stock in ","تأكّد من التوفر في ")+city+"." : t("Ask about availability.","استفسر عن التوفر.")) : "";
  if (isScorpionLR(p)) {
    const short = t("Pirelli Scorpion Zero AS", "بيريللي سكوربيون زيرو");
    const title = parts(short, size, "111Y XL LR PNCS", validYear, "|", price || t("UAE","الإمارات"));
    const description = parts(t("Pirelli Scorpion Zero All Season", "بيريللي سكوربيون زيرو لجميع الفصول"),
      size, "111Y XL LR PNCS", "·", validYear+".", offer, checkStock,
      t("Check the Land Rover marking before ordering.", "طابق علامة لاند روفر قبل الطلب."));
    return { title, description, vehicle, offer, checkStock, identity, name };
  }
  if (matched) {
    const rim = matched.axles[0].size.split("R")[1];
    const suffix = t(rim+"″ Tyre Set of 4", "طقم 4 إطارات "+rim+" إنش");
    const title = parts(identity, "|", !ar && identity.length + suffix.length + 3 > 68 ? rim+"″ Set of 4" : suffix);
    const variant = matched.family === "gls" ? " ContiSilent FR" : "";
    const rear = matched.family === "porsche" ? " C1" : "";
    const description = parts(identity+variant+".", setContents(matched, ar)+rear+".", offer, checkStock);
    return {title, description, vehicle, offer, checkStock, identity, name};
  }
  const oe = tyreMarks(p.title || "").find(tag => /^(?:MO1|MOE|MO|(?:Porsche )?N[A-Z]?\d|AO|LR|T[01]|BMW \*)$/i.test(tag));
  const check = verified === "urus" ? t("Lamborghini Urus 23″, excluding Urus SE.","لامبورغيني أوروس 23 إنش باستثناء أوروس SE.")
    : vehicle && "roxReferences" in vehicle ? t("Check ROX 01 or ROX ADAMAS 21-inch fitment.",
      "طابق مقاس جنوط 21 بوصة لروكس 01 أو أداماس.")
    : vehicle ? t("Check your "+vehicle.name+" trim and axle before ordering.",
      "طابق الفئة والمحور لسيارتك "+vehicle.name+" قبل الطلب.")
    : kit ? t("Check both axle sizes.","راجع مقاسي المحورين.")
    : oe ? t("Check the "+oe+" marking and axle size.","طابق علامة "+oe+" ومقاس المحور مع مواصفات سيارتك.")
    : t("Check ratings and fitting options.","راجع مؤشرات الحمولة والسرعة وخيارات التركيب.");
  const axle = axleInfo(p.slug);
  const full = kit ? name+" · "+kit.axles.map(a=>"2 × "+axleMark(a)).join(" + ") :
    axle ? parts(name, axle.side === "front" ? t("front","أمامي") : t("rear","خلفي")) : name;
  const item = parts(full, validYear && !full.includes(validYear) &&
    t("("+validYear+" production)","(إنتاج "+validYear+")"));
  const terms = price && branchTyrePackage(p, ar);
  const description = terms ? parts(identity+".",offer,checkStock,terms) : parts(item+".",offer,checkStock,check);
  const suffix = kit ? t("Set of 4","طقم 4") : price || t("Tyre price","سعر الإطار");
  const context = city && exact ? city.replace(" and "," & ") : "";
  const localTitle = parts(identity, "|", suffix, context && "·", context);
  // Preserve the full variant, year, amount and single-branch context.
  // A long dual-city suffix can be omitted here: both cities remain in the description.
  const dualCity = city === "Dubai and Sharjah" || city === "دبي والشارقة";
  const title = context && localTitle.length <= (dualCity ? 60 : 68) ? localTitle : identity+" | "+suffix;
  return { title, description, vehicle, offer, checkStock, identity, name };
}
