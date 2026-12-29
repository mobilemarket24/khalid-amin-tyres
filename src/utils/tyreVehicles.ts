import { documents, vehicleFitments } from "../data/vehicleFitments.ts";
import { uaeSizeReferences } from "../data/uaeSizeReferences.ts";
import { otherSizeReferences } from "../data/otherSizeReferences.ts";
import { normalizeTyreSize } from "./tyreResultsRoute.ts";

type Reference = {
  en: string; ar: string; size: string; trim: string; source: string;
  year?: string; axle?: "front" | "rear"; spec?: string;
};
const modelAr: Record<string, string> = {
  "Nissan Patrol": "نيسان باترول", "Toyota Camry": "تويوتا كامري",
  "Toyota Land Cruiser": "تويوتا لاند كروزر", "Tesla Model 3": "تسلا موديل 3",
  "Tesla Model Y": "تسلا موديل Y",
};

// A manufacturer's dimension applies to a particular grade and axle. It never
// proves compatibility between a vehicle and a particular tyre in our stock.
const references: Reference[] = [...uaeSizeReferences, ...otherSizeReferences];
for (const v of vehicleFitments) {
  const en = v.make + " " + v.model;
  const base = { en, ar: modelAr[en] || en, trim: v.trim, source: documents[v.source] };
  references.push({...base, size:v.front, axle:v.rear ? "front" : undefined, spec:v.frontSpec});
  if (v.rear) references.push({...base, size:v.rear, axle:"rear", spec:v.rearSpec});
}

export function vehicleExamples(size: string, ar: boolean) {
  const examples = new Map<string, { name:string; version:string; source:string; spec?:string }>();
  for (const row of references) {
    if (row.size !== size || examples.has(row.en)) continue;
    const axle = row.axle === "front" ? (ar ? "أمامي" : "front")
      : row.axle === "rear" ? (ar ? "خلفي" : "rear") : "";
    const version = [row.year, row.trim, axle, row.spec].filter(Boolean).join(" · ");
    examples.set(row.en, { name: ar ? row.ar : row.en, version, source:row.source, spec:row.spec });
  }
  return [...examples.values()];
}

// Optional model names supplied in the existing admin form are enquiry prompts,
// not approvals. Ignore legacy boilerplate, contact info and free-form prose.
const make = /^(?:Alfa Romeo|Aston Martin|Audi|Bentley|BMW|BYD|Cadillac|Chevrolet|Chery|Changan|Dodge|Ferrari|Ford|Geely|GMC|Honda|Hyundai|Infiniti|Isuzu|Jaguar|Jeep|Jetour|Kia|Lamborghini|Land Rover|Lexus|Lincoln|Mazda|Maserati|McLaren|Mercedes(?:-Benz|-AMG)?|Mini|Mitsubishi|Nissan|Porsche|Range Rover|Renault|Rolls-Royce|Subaru|Suzuki|Tesla|Toyota|Volkswagen|Volvo|تويوتا|نيسان|هوندا|لكزس|مرسيدس|كيا|هيونداي|تسلا) [\p{L}\d][\p{L}\d.+-]*(?: [\p{L}\d.+-]+){0,3}$/iu;
function catalogueModel(values: unknown, ar:boolean) {
  if (!Array.isArray(values)) return "";
  for (const v of values) {
    if (typeof v !== "string") continue;
    const name = v.trim().replace(/\s+/g," ");
    if (name.length > 42 || !make.test(name) || /(?:AED|price|sale|whatsapp|https|www\.|\d{6})/i.test(name)) continue;
    if (!ar && /[\u0600-\u06ff]/.test(name)) continue;
    return ar && Object.hasOwn(modelAr,name) ? modelAr[name] : name;
  }
  return "";
}

export interface VehicleInput {
  size?: string; title?: string; model?: string; cars?: unknown;
  reviewed?: "urus" | "defender" | "gls"; kit?: boolean;
}

// ROX publishes dimensions for these wheels. This is not manufacturer approval
// for any particular tyre, load rating or speed rating.
export function roxWheelReferences(ar:boolean) {
  return [
    { name:ar ? "روكس 01" : "ROX 01", version:ar ? "جنوط 21 بوصة" : "21-inch wheels",
      source:"https://rox-uae.com/compare-rox01/"+(ar ? "?lang=ar" : "") },
    { name:ar ? "روكس أداماس" : "ROX ADAMAS", version:ar ? "جنوط 21 بوصة" : "21-inch wheels",
      source:"https://www.roxmotor.com/"+(ar ? "ar" : "en")+"/adamas/configuration/" },
  ];
}

export function isScorpionMsElect(p: VehicleInput) {
  return !p.kit && p.size === "275/45R21" && p.model === "Scorpion MS ELECT" &&
    p.title === "Pirelli Scorpion MS ELECT 275/45R21 110Y XL";
}

export function vehicleCheck(p:VehicleInput, ar:boolean) {
  const t = (en:string,arabic:string) => ar ? arabic : en;
  if (p.reviewed === "urus") return {
    name:t("Lamborghini Urus","لامبورغيني أوروس"),
    note:t("Check both 23″ axle sizes and the L marking. Excludes Urus SE.",
      "راجع مقاسي المحورين لجنط 23 إنش وعلامة L. لا يناسب أوروس SE."),
  };
  if (p.reviewed === "defender") return {
    name:t("Land Rover Defender","لاند روفر ديفندر"),
    note:t("Verify the HL, 115W XL and LR markings on your vehicle.",
      "تحقّق من علامات HL و115W XL وLR على سيارتك."),
  };
  if (p.reviewed === "gls") return {
    name:t("Mercedes-Benz GLS","مرسيدس GLS"),
    note:t("Check both axle sizes and the MO marking before ordering.",
      "تحقّق من مقاس كل محور وعلامة MO قبل الطلب."),
  };
  if (p.kit) return;
  if (isScorpionMsElect(p)) return {
    name: t("ROX 01 or ROX ADAMAS","روكس 01 أو روكس أداماس"),
    note: t("ROX lists 275/45R21 for selected 21-inch wheels. Check both axles and the 110Y XL rating on your door label. This tyre will not fit a 20-inch wheel.",
      "تذكر روكس مقاس 275/45R21 لبعض الفئات بجنوط 21 بوصة. طابق مقاسي المحورين والرمز 110Y XL مع ملصق الباب. هذا الإطار لا يركب على جنط 20 بوصة."),
    roxReferences: roxWheelReferences(ar),
  };
  const explicit = catalogueModel(p.cars, ar);
  const note = t("Confirm the trim, axle and ratings on your door label before ordering.",
    "طابق الفئة والمحور ومؤشرات الحمولة والسرعة مع ملصق السيارة قبل الطلب.");
  if (explicit) return { name:explicit, note };

  const size = normalizeTyreSize(p.size);
  const full = [p.title,p.model,p.size].join(" ");
  // Do not associate a vehicle by dimensions when a specialist construction
  // or a different manufacturer's approval is present on this variant.
  if (!size || /^(?:LT|ST|HL)|(?:LT|C)$/i.test(p.size?.trim() || "") ||
      /(?:\b(?:MO(?:E|\d)?|AM\d*|AO\d*|RO\d|N[A-Z]?\d|T[0-9]|LR|JLR|K\d|F\d{1,2}|L\d?|BMW|Porsche|Mercedes|Urus|Audi|AMG|Run\s*Flat|RFT|ZP)\b|\*|★)/i.test(full)) return;
  const row = vehicleExamples(size, ar).find(r => !r.spec || (r.spec === "XL" && /\bXL\b/i.test(full)));
  if (!row) return;
  return {name:row.name, note, version:row.version, source:row.source};
}
