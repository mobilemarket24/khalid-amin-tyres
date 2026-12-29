import { createMenu } from "../components/workshop/prices/menu.mjs";
import { axleSet } from "./staggeredTyres.ts";
import { business, type BranchKey } from "./business.ts";
import { tyreStock, setPrice, type StockSource } from "../utils/tyreStock.ts";

export const markets = ["dubai", "sharjah"] as const;
export const localServices = ["tyres", "rims", "wheel-alignment", "wheel-balancing", "mobile-tyre-fitting"] as const;
export type LocalService = (typeof localServices)[number];
export const serviceNames = {
  tyres: ["Tyres & fitting","إطارات وتركيب"], rims:["Rims & alloy wheels","جنوط ورنقات"],
  "wheel-alignment":["Wheel alignment","ميزان أرضي وضبط زوايا"],
  "wheel-balancing":["Wheel balancing","ترصيص الإطارات"],
  "mobile-tyre-fitting":["Mobile tyre fitting","تركيب إطارات متنقل"]
} as const;
export function market(city:BranchKey, ar:boolean) {
  const t=(en:string,arabic:string)=>ar?arabic:en;
  const d=city==="dubai", shop=business.branches[city];
  const name=d?t("Dubai","دبي"):t("Sharjah","الشارقة");
  const area=d?t("Al Quoz 1","القوز الصناعية ١"):t("Industrial Area 4","الصناعية ٤");
  const prefix=ar?"/ar":"";
  const path=(service:LocalService)=>prefix+"/"+service+"-"+city+"/";
  const links=localServices.map(k=>({url:path(k),label:serviceNames[k][ar?1:0]}));
  const other=d?[
    {url:prefix+"/car-service-dubai/",label:t("Car service & repair","ميكانيكا وصيانة")},
    {url:prefix+"/car-service-dubai/oil-filter/",label:t("Oil & filter change","تغيير الزيت والفلتر")},
    {url:prefix+"/car-battery-dubai/",label:t("Car batteries","بطاريات السيارات")}
  ]:[];
  return {city,shop,name,area,path,links:[...links,...other],
    address:t(shop.address,d?"شارع المنارة، القوز الصناعية ١، دبي":"المنطقة الصناعية ٤، الشارقة"),
    hours:t(d?"Daily 9 AM – 2 AM":"Daily 8 AM – 11:30 PM",d?"يومياً من ٩ صباحاً حتى ٢ بعد منتصف الليل":"يومياً من ٨ صباحاً حتى ١١:٣٠ مساءً"),
    pin:d?t("Al Faris Al Malaki Tyres Trading LLC","الفارس الملكي لتجارة الإطارات"):t("Khalid Amin Tyres","خالد أمين للإطارات")
  };
}

type PageMeta = [string,string,string,string];
const dubaiStandard=createMenu().rates();
// Per vehicle, VAT included. Each standard adjustment total already covers the check.
export const sharjahAlignmentRates = { check: 39, sedan: 99, crossover: 119, suv: 129, recheckDays: 7 } as const;
export function alignmentFigures(ar: boolean) {
  const { check, sedan, crossover, suv, recheckDays } = sharjahAlignmentRates;
  const format = (n: number) => ar ? String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : String(n);
  return { check: format(check), sedan: format(sedan), crossover: format(crossover), suv: format(suv),
    sedanBalance: format(sedan - check), days: format(recheckDays) };
}
const shj = alignmentFigures(false);
const shjAr = alignmentFigures(true);
const localCopy:Record<string,PageMeta> = {
  "/wheel-alignment-sharjah/":[
    "Wheel Alignment in Sharjah | Check & Adjustment Prices",
    `Sharjah Industrial Area 4: AED ${shj.check} check for standard cars. Same-visit totals with adjustment and VAT: sedan AED ${shj.sedan}, crossover AED ${shj.crossover}, SUV AED ${shj.suv}.`,
    "ميزان أرضي في الشارقة | اطلب سعر ضبط الزوايا بالصناعية ٤",
    `فحص زوايا العجلات الأربع للسيارات العادية في الشارقة بـ${shjAr.check} درهم. الإجمالي مع الضبط والضريبة: صالون ${shjAr.sedan}، كروس أوفر ${shjAr.crossover}، وSUV ${shjAr.suv} درهم.`
  ],
  "/wheel-alignment-dubai/":[
    "Wheel Alignment in Dubai | Al Quoz 1 Prices & Adjustments",
    "Sedan wheel alignment in Al Quoz 1, Dubai is AED "+dubaiStandard.align+" including VAT. Compare readings before and after, or check the price with four-wheel balancing.",
    "أسعار الميزان الأرضي وضبط زوايا السيارة في دبي | القوز 1",
    "ضبط زوايا العجلات للصالون في القوز 1 بدبي بسعر "+dubaiStandard.align+" درهم شامل الضريبة. قارن القراءات قبل الضبط وبعده وشوف سعر الباقة مع ترصيص أربع عجلات."
  ],
  "/wheel-balancing-sharjah/":[
    "Wheel Balancing in Sharjah Industrial Area 4 | Get a Quote",
    "Ask our Sharjah Industrial Area 4 team for the balancing cost for one or four wheels. Mention rim size, where vibration is felt and when it started.",
    "ترصيص إطارات في الشارقة الصناعية ٤ | اطلب السعر",
    "اسأل فريق الصناعية ٤ بالشارقة عن تكلفة ترصيص عجلة وحدة أو أربع عجلات. اذكر مقاس الجنط ومتى ووين تحس بالرجّة."
  ],
  "/wheel-balancing-dubai/":[
    "Wheel Balancing in Dubai | One or Four Wheels in Al Quoz 1",
    "Wheel balancing in Dubai for standard 14–17 inch wheels costs AED "+dubaiStandard.unit+" each or AED "+dubaiStandard.set+" for four with VAT and weights. Check other sizes at Al Quoz 1.",
    "ترصيص إطارات في دبي | سعر عجلة وأربع عجلات في القوز 1",
    "ترصيص الإطارات في دبي للجنوط العادية من 14 إلى 17 إنش بسعر "+dubaiStandard.unit+" درهم للعجلة أو "+dubaiStandard.set+" درهم للأربع مع الضريبة والأوزان. شوف باقي المقاسات في القوز 1."
  ],
  "/tyres-dubai/":[
    "Tyre Shop in Al Quoz 1, Dubai | Compare Tyre Prices",
    "Compare prices for one tyre or four at our Al Manara Street shop in Al Quoz 1, Dubai. Get a fitted quote for different front and rear sizes before you visit.",
    "أسعار التواير في دبي | سعر الإطار والطقم في القوز",
    "قارن أسعار الإطارات حسب المقاس والموديل وسنة الإنتاج في القوز ١ بدبي. اعرف سعر الحبة والطقم أو اطلب تسعير كل زوج إذا اختلف مقاس الأمام والخلف."
  ],
  "/tyres-sharjah/":[
    "Tyre Shop in Sharjah Industrial Area 4 | Khalid Amin Tyres",
    "Compare prices for one tyre or four by size and production year. Check the fitted total on WhatsApp and get directions to our shop in Sharjah Industrial Area 4.",
    "محل إطارات في الشارقة الصناعية 4 | سعر الحبة والطقم",
    "قارن أسعار التواير حسب المقاس وسنة الإنتاج في فرع خالد أمين بالشارقة، الصناعية 4. اطلب على واتساب سعر الحبة أو طقم الأربعة مع التركيب والترصيص."
  ],
  "/rims-dubai/":[
    "Rims & Alloy Wheels in Dubai | Set Prices in Al Quoz 1",
    "Compare 17-inch and 24-inch alloy wheels in Dubai. Check the price for four rims and ask our Al Quoz 1 team to confirm fitment, tyres and installation costs.",
    "جنوط ورنقات سيارات في دبي | أسعار الأطقم في القوز",
    "قارن الرنقات حسب المقاس وتوزيع المسامير واللون في دبي. اطلب من فرع القوز ١ سعر أربعة جنوط مع تفصيل تكلفة التواير والتركيب والتأكد من ملاءمتها لسيارتك."
  ],
  "/rims-sharjah/":[
    "Alloy Wheels in Sharjah | 17 & 24 Inch Rim Prices",
    "Compare 17-inch and 24-inch rim sets in Sharjah Industrial Area 4. Check the bolt pattern and price for four wheels, then confirm fitment for your car.",
    "رنجات للبيع في الشارقة | أسعار جنوط 17 و24 إنش",
    "قارن صور الرنقات وأسعار طقم الأربعة في الشارقة، الصناعية 4. أرسل رقم التصميم وموديل سيارتك وسنة الصنع لنتأكد من المقاس والتوفر وتكلفة التركيب."
  ],
  "/mobile-tyre-fitting-dubai/":[
    "Mobile Tyre Fitting in Dubai | On-site Installation",
    "Request tyre fitting at your Dubai location from our Al Quoz team. Share your area, tyre size and parking access to confirm the mobile fee, stock and arrival time.",
    "تركيب إطارات متنقل في دبي | تبديل التواير في موقعك",
    "اطلب سيارة تركيب الإطارات من فرع القوز إلى موقعك في دبي. أرسل المنطقة والمقاس ومعلومات دخول الموقف لتأكيد التوفر ورسوم الزيارة وموعد الوصول."
  ],
  "/mobile-tyre-fitting-sharjah/":[
    "Mobile Tyre Fitting in Sharjah | Request a Visit",
    "Need tyres fitted at home or work in Sharjah? Send the tyre size, quantity and location to our Industrial Area 4 team for coverage, pricing and a time slot.",
    "تركيب إطارات متنقل في الشارقة | اطلب زيارة لموقعك",
    "تحتاج تبديل الإطارات في المنزل أو العمل بالشارقة؟ أرسل المقاس والعدد والموقع لفريق الصناعية ٤ لتأكيد التغطية والتكلفة وأقرب موعد للتركيب."
  ]
};
export function marketMeta(path:string,ar:boolean){
  if (path === "/" && !ar) return {
    title: "Khalid Amin Tyres | Buy Tyres & Rims in Dubai and Sharjah",
    description: "Compare tyre prices by size, browse alloy wheels and choose fitting at Al Quoz 1 in Dubai or Industrial Area 4 in Sharjah. Ask about mobile fitting near you."
  };
  const row=localCopy[path];
  return row ? {title:row[ar?2:0],description:row[ar?3:1]} : null;
}

// Keep the hero and the itemised quote linked to the same branch-specific request.
export const sharjahAlignmentRequest = {
  en: "Hi Sharjah Industrial Area 4 team. Make and model __, year __, symptoms __. Please confirm my vehicle category, the check fee and the VAT-inclusive total if I approve alignment on the same visit.",
  ar: "مرحبا فرع الشارقة الصناعية ٤. نوع السيارة والموديل __، سنة الصنع __، المشكلة __. أبغي أتأكد من فئة السيارة وسعر الفحص والإجمالي شامل الضريبة إذا وافقت على ضبط الزوايا في نفس الزيارة."
} as const;

export const sharjahBalancingRequest = {
  en: "Hi Sharjah team, please quote wheel balancing at Industrial Area 4. Car model: __. Rim size: __. Wheels to quote (one, four or unsure): __. When and where I feel vibration: __. Recent tyre change or repair: __. Please itemise VAT and any extra charges, and confirm whether fitting includes balancing.",
  ar: "مرحباً فرع الشارقة الصناعية ٤، أبغي عرض سعر للترصيص. موديل السيارة: __. مقاس الجنط: __. عدد العجلات (وحدة أو أربع أو مب متأكد): __. متى ووين أحس بالرجّة: __. آخر تبديل أو تصليح للتاير: __. ممكن توضحون الضريبة وأي رسوم إضافية وهل التركيب يشمل الترصيص؟",
};

type Listing=StockSource & {
  slug:string; title:string; product_type:string; model?:string|null; size_display?:string|null;
  price_visible?:boolean; price?:number|string|null; price_aed?:number|string|null;
  brands?:{slug:string;name:string}|null;
};
export function branchItems<T extends Listing>(items:T[],key:BranchKey){
  return items.filter(p=>p.product_type==="tyre" ? !!tyreStock(p)[key] :
    p.product_branch_availability?.some(r=>r.branch_id===key && ["in_stock","limited","order_only"].includes(r.availability_status)));
}
export function tyreRange(rows:Listing[]){
  const values=rows.flatMap(p=>{
    const fils=Math.round(Number(p.price??p.price_aed)*100);
    return !axleSet(p.slug) && p.product_type==="tyre" && p.price_visible!==false && Number.isSafeInteger(fils) && fils>0 ? [fils/100]:[];
  });
  return values.length ? {min:Math.min(...values),max:Math.max(...values)} : undefined;
}
// Only quote this example from the public listing used in the current build.
export function sharjahTyreExample(rows: Listing[]) {
  const p = rows.find(r => r.slug === "pirelli-cinturato-p7-225-40r19-93y-xl-2026");
  if (!p || p.product_type !== "tyre" || !p.title?.trim() || p.price_visible !== true) return null;
  const stock = p.product_branch_availability?.find(a => a.branch_id === "sharjah");
  if (stock?.availability_status !== "in_stock" || !Number.isSafeInteger(stock.quantity) || Number(stock.quantity) < 4) return null;
  const raw = p.price ?? p.price_aed;
  if (!/^\d+(?:\.\d{1,2})?$/.test(String(raw))) return null;
  const each = Number(raw);
  const four = setPrice(tyreStock(p), each, "sharjah");
  return four === null ? null : {slug:p.slug, title:p.title, each, four};
}

export function cash(n:number,ar:boolean){
  const v=n.toLocaleString("en-AE",{maximumFractionDigits:2});
  return ar?v+" د.إ":"AED "+v;
}
export function brandMeta(rows:Listing[],name:string,ar:boolean,tyre:boolean) {
  const t=(en:string,arabic:string)=>ar?arabic:en;
  const range=tyreRange(rows);
  const options=[...new Set(rows.map(p=>p.model?.trim()).filter(Boolean))].slice(0,2);
  const models=options.join(t(" and "," و")).length>38?options[0]:options.join(t(" and "," و"));
  const title=tyre?t(name+" Tyres in Dubai & Sharjah", "إطارات "+name+" في دبي والشارقة"):t(name+" Rims in Dubai & Sharjah","جنوط "+name+" في دبي والشارقة");
  const suffix=range ? t((range.min===range.max?" | ":" from ")+cash(range.min,false),(range.min===range.max?" | ":" من ")+cash(range.min,true)):t(" | Fitment & Prices"," | المقاسات والأسعار");
  const description=tyre ? t(
    "Check "+name+" tyres"+(models?" including "+models:"")+" in Al Quoz 1, Dubai and Sharjah Industrial Area 4. Compare sizes, prices and fitting.",
    "تصفّح مقاسات إطارات "+name+(models?" مثل "+models:"")+" في القوز ١ بدبي والصناعية ٤ بالشارقة. قارن الأسعار وأكّد التوفر والتركيب مع الفرع."
  ) : t(
    "Compare "+name+" wheel sizes in Al Quoz 1, Dubai and Sharjah Industrial Area 4. Check bolt pattern, offset and clearance with the branch before ordering.",
    "قارن مقاسات جنوط "+name+" في القوز ١ بدبي والصناعية ٤ بالشارقة. تأكّد من توزيع المسامير والأوفست والمساحة حول الفرامل مع الفرع قبل الطلب."
  );
  return {title:title+suffix,description};
}
