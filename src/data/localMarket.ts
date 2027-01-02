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
  "/":[
    "Khalid Amin Tyres | Tyre Shop & Rims in Dubai & Sharjah",
    "Compare tyre prices by size and browse alloy wheels. Choose our Al Quoz 1 shop in Dubai or Industrial Area 4 in Sharjah, or ask about mobile fitting.",
    "خالد أمين تايرز | إطارات وجنوط في دبي والشارقة",
    "ابحث عن التواير بالمقاس وقارن الأسعار وتصفّح الجنوط. اختر فرع القوز ١ في دبي أو الصناعية ٤ في الشارقة، أو اسأل عن تركيب الإطارات في موقعك."
  ],
  "/wheel-alignment-sharjah/":[
    "Wheel Alignment in Sharjah | Industrial Area 4 Prices",
    `Our Sharjah check costs AED ${shj.check} for standard cars. Same-visit totals with adjustment and VAT are AED ${shj.sedan} for sedans, ${shj.crossover} for crossovers and ${shj.suv} for SUVs.`,
    "ميزان أرضي في الشارقة | أسعار الفحص وضبط الزوايا",
    `فحص زوايا العجلات الأربع للسيارات العادية في الشارقة بـ${shjAr.check} درهم. مع الضبط في نفس الزيارة والضريبة، الإجمالي ${shjAr.sedan} للصالون و${shjAr.crossover} للكروس أوفر و${shjAr.suv} درهم لفئة SUV.`
  ],
  "/wheel-alignment-dubai/":[
    "Wheel Alignment in Dubai | Al Quoz 1 Workshop",
    "Sedan wheel alignment costs AED "+dubaiStandard.align+" including VAT in Al Quoz 1, Dubai. Compare readings before and after adjustment and ask about balancing.",
    "ميزان أرضي في دبي | ضبط زوايا العجلات في القوز ١",
    "سعر ضبط زوايا العجلات لسيارة الصالون في القوز ١ بدبي "+dubaiStandard.align+" درهم شامل الضريبة. قارن القراءات قبل الضبط وبعده واسأل عن تكلفة الترصيص."
  ],
  "/wheel-balancing-sharjah/":[
    "Wheel Balancing in Sharjah Industrial Area 4 | Get Prices",
    "Send your rim size to our Sharjah workshop for a quote on one or four wheels. Ask whether the total includes balancing weights and VAT.",
    "ترصيص الإطارات في الشارقة الصناعية ٤ | اطلب عرض سعر",
    "أرسل مقاس الجنط لفرع الشارقة واطلب سعر ترصيص عجلة وحدة أو أربع عجلات. اسأل عن الإجمالي مع أوزان الترصيص والضريبة."
  ],
  "/wheel-balancing-dubai/":[
    "Wheel Balancing in Dubai | Prices in Al Quoz 1",
    "For standard 14–17 inch wheels in Dubai, balancing costs AED "+dubaiStandard.unit+" each or AED "+dubaiStandard.set+" for four, including weights and VAT. Check other sizes with Al Quoz 1.",
    "أسعار ترصيص الإطارات في دبي | فرع القوز ١",
    "ترصيص الجنوط العادية من 14 إلى 17 إنش في دبي بـ"+dubaiStandard.unit+" درهم للعجلة أو "+dubaiStandard.set+" درهم للأربع، شامل الأوزان والضريبة. اسأل فرع القوز ١ عن المقاسات الأخرى."
  ],
  "/tyres-dubai/":[
    "Tyre Prices in Dubai by Size | Al Quoz 1 Tyre Shop",
    "Compare tyre models and prices by size at our Al Quoz 1 shop in Dubai. If front and rear sizes differ, ask for a fitted quote for both pairs.",
    "أسعار الإطارات في دبي حسب المقاس | محل القوز ١",
    "قارن سعر التاير وسعر طقم الأربعة في فرع القوز ١ بدبي. إذا اختلف مقاس الأمام والخلف، أرسل المقاسين على واتساب لمعرفة تكلفة الزوجين مع التركيب."
  ],
  "/tyres-sharjah/":[
    "Tyre Shop in Sharjah Industrial Area 4 | Prices by Size",
    "Find our tyre shop in Sharjah Industrial Area 4. Compare prices for one tyre or four by size and year, or ask for a fitted pair on WhatsApp.",
    "محل إطارات في الشارقة الصناعية ٤ | أسعار الحبة والطقم",
    "قارن أسعار التواير بالمقاس وسنة الإنتاج في محل خالد أمين في الشارقة الصناعية ٤. اطلب على واتساب سعر حبتين أو طقم كامل مع التركيب والترصيص."
  ],
  "/rims-dubai/":[
    "Alloy Wheels in Dubai | Rims & Tyres in Al Quoz 1",
    "Compare 17-inch and 24-inch alloy wheels at our Dubai shop in Al Quoz 1. Send the design code for a quote with rims, tyres and fitting priced separately.",
    "جنوط ألمنيوم في دبي | أسعار الرنقات والتواير في القوز",
    "تصفّح جنوط 17 و24 إنش في فرع القوز ١ بدبي. أرسل رقم التصميم وبيانات سيارتك لمعرفة سعر الجنوط الأربعة وتكلفة التواير والتركيب كلّ على حدة."
  ],
  "/rims-sharjah/":[
    "Alloy Wheels & Rims in Sharjah | Industrial Area 4",
    "Compare prices for sets of four 17-inch or 24-inch rims in Sharjah. Send your car’s model, year and trim to our Industrial Area 4 team to check fitment.",
    "رنجات وجنوط للبيع في الشارقة | الصناعية ٤",
    "شاهد صور جنوط 17 و24 إنش وأسعار طقم الأربعة في الشارقة. أرسل رقم التصميم وموديل السيارة وسنة الصنع والفئة لفرع الصناعية ٤ للتأكد من توافق الجنط."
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
