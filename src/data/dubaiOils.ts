// Selling prices are in AED per bottle collected in Dubai. Filter and labour are separate.
// Reference formulations are checked against the actual pack at the workshop.
export const oilRoot = "/car-service-dubai/oil-filter/";
export const ranges = {
  EDGE: { tint: "#9d712e42", blend: ["Fully synthetic", "تخليقي بالكامل"] },
  MAGNATEC: {
    tint: "#14745a4f",
    blend: ["Synthetic technology", "بتقنية التخليق"],
  },
  GTX: { tint: "#8393a038", blend: ["Mineral", "معدني"] },
};
function oil(
  family: keyof typeof ranges,
  grade: string,
  variant: string,
  priceAED: number,
  photo: string,
  standards: string[],
  en: string,
  ar: string,
  routeVariant = variant,
) {
  const slug = ["castrol", family, grade, routeVariant, "4l"]
    .filter(Boolean)
    .join("-")
    .toLowerCase()
    .replaceAll("/", "-");
  return {
    family,
    litres: 4 as const,
    grade,
    variant,
    priceAED,
    slug,
    name: ["Castrol", family, grade, variant].filter(Boolean).join(" "),
    image: "/images/oils/" + photo + "-4l.webp",
    standards,
    note: [en, ar],
    source:
      "https://www.castrol.com/en_ae/arabia/home/products/our-brands/automotive/" +
      family.toLowerCase() +
      ".html",
  };
}
// Separate catalogue entries. Approvals and formulations can differ between packs.
function single(
  grade: string,
  variant: "" | "SN" | "Professional",
  priceAED: number,
  en: string,
  ar: string,
) {
  const professional = variant === "Professional";
  const name = [
    "Castrol EDGE",
    professional ? "Professional" : "",
    grade,
    variant === "SN" ? "SN" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const slug = name.toLowerCase().replaceAll(" ", "-") + "-1l";
  return {
    family: "EDGE" as const,
    litres: 1 as const,
    grade,
    variant,
    priceAED,
    slug,
    name,
    image: "/images/oils/" + slug + ".webp",
    standards: ["SAE " + grade, ...(variant === "SN" ? ["API SN"] : [])],
    note: [en, ar],
    source:
      "https://www.castrol.com/en_ae/arabia/home/products/our-brands/automotive/edge.html",
  };
}

export function packLabel(litres: number, ar = false) {
  return ar ? (litres === 1 ? "١ لتر" : "٤ لترات") : litres + " L";
}
export function packName(o: { name: string; litres: number }) {
  return o.name + " · " + packLabel(o.litres);
}

export const oils = [
  oil(
    "EDGE",
    "5W-40",
    "A3/B4",
    550,
    "edge-5w-40-a3-b4",
    [
      "ACEA A3/B3, A3/B4",
      "API SN",
      "BMW Longlife-01",
      "MB-Approval 226.5, 229.3, 229.5",
      "Porsche A40",
      "Renault RN 0700, RN 0710",
      "VW 502 00, 505 00",
    ],
    "Looking for BMW Longlife-01 or Renault RN 0710? Share the exact approval in your handbook so we can check it on the 5W-40 A3/B4 pack.",
    "إذا كان دليلك يطلب BMW Longlife-01 أو Renault RN 0710، أرسل لنا رمز الاعتماد لنتحقق منه على عبوة 5W-40 A3/B4.",
  ),
  oil(
    "EDGE",
    "0W-40",
    "A3/B4",
    450,
    "edge-ow-40-a3-b4",
    [
      "ACEA A3/B3, A3/B4",
      "API SN",
      "MB-Approval 229.3, 229.5",
      "Porsche A40",
      "VW 502 00, 505 00",
    ],
    "Both EDGE 0W-40 and 5W-40 carry the A3/B4 designation. Check which winter grade and manufacturer approval your engine requires before choosing.",
    "يحمل كل من EDGE 0W-40 و5W-40 تصنيف A3/B4. راجع درجة اللزوجة عند التشغيل البارد واعتماد الشركة المطلوب لمحركك قبل الاختيار.",
  ),
  oil(
    "EDGE",
    "5W-20",
    "SL",
    550,
    "edge-5w-20",
    ["ACEA A1/B1", "API SL", "ILSAC GF-3"],
    "The regional reference for this EDGE 5W-20 lists ILSAC GF-3. If your manual specifies a different ILSAC category, send that code with your request.",
    "تذكر مواصفات EDGE 5W-20 الإقليمية تصنيف ILSAC GF-3. إذا كان دليل سيارتك يطلب فئة مختلفة، أرسل رمزها مع طلبك.",
    "", // Retain the published EDGE 5W-20 URL.
  ),
  oil(
    "EDGE",
    "10W-60",
    "SN",
    550,
    "edge-10w-60",
    ["ACEA A3/B4", "API SN"],
    "Confirm that your engine manual explicitly lists SAE 10W-60. Dubai’s summer temperatures alone are no reason to switch to this grade.",
    "تأكد من ورود درجة SAE 10W-60 في دليل المحرك. حرارة الصيف في دبي وحدها لا تكفي لاختيار هذه الدرجة.",
  ),
  single(
    "0W-40",
    "",
    150,
    "This price covers one litre of EDGE 0W-40. If your handbook requires ACEA A3/B4 or a specific manufacturer approval, ask our Dubai team to check the code on this bottle before collection.",
    "السعر للتر واحد من إيدج 0W-40. إذا كان دليل السيارة يشترط ACEA A3/B4 أو اعتماداً من الشركة، اطلب من فريق دبي مراجعة الرمز على هذه العبوة قبل الاستلام.",
  ),
  single(
    "5W-20",
    "",
    149,
    "For a top-up, share the back label of your current 5W-20. The API and ILSAC categories on this 1 L bottle need to match your vehicle requirements. Confirm them before choosing between EDGE and MAGNATEC.",
    "إذا احتجت لتزويد الزيت، أرسل صورة الملصق الخلفي لزيت 5W-20 المستخدم حالياً. تحقّق من مطابقة فئتي API وILSAC على عبوة اللتر لمتطلبات سيارتك قبل الاختيار بين إيدج وماغناتيك.",
  ),
  single(
    "5W-40",
    "SN",
    150,
    "This 1 L option is listed as EDGE 5W-40 SN. API SN describes a performance category. If your manual also requires a VW, BMW or Mercedes-Benz approval, send the full code for a separate label check.",
    "عبوة اللتر معروضة باسم إيدج 5W-40 SN. يشير API SN إلى فئة الأداء. إذا طلب الدليل اعتماداً محدداً من فولكس واجن أو بي إم دبليو أو مرسيدس، أرسل الرمز كاملاً للتحقق منه على العبوة.",
  ),
  single(
    "10W-60",
    "SN",
    150,
    "Choose the 1 L bottle when you need a smaller quantity of EDGE 10W-60 SN. Confirm the engine version and the full specification in the handbook before ordering, especially for a performance model.",
    "اختر عبوة اللتر إذا كنت تحتاج كمية صغيرة من إيدج 10W-60 SN. تحقّق من نسخة المحرك والمواصفة الكاملة في الدليل قبل الطلب، خصوصاً للفئات الرياضية.",
  ),
  single(
    "0W-30",
    "Professional",
    150,
    "EDGE Professional 0W-30 comes in different formulations. Share the complete product suffix or the manufacturer approval from your manual so our Al Quoz team can identify the right 1 L bottle.",
    "يتوفر إيدج بروفيشنال 0W-30 بتركيبات مختلفة. أرسل الأحرف التي تلي اسم المنتج أو رمز اعتماد الشركة في دليل السيارة ليتحقق فريق القوز من عبوة اللتر المناسبة.",
  ),
  oil(
    "MAGNATEC",
    "5W-30",
    "",
    290,
    "magnatec-hybrid-5w-30-front",
    ["API SP", "ILSAC GF-6"],
    "For this 5W-30, compare API SP and ILSAC GF-6 with your handbook. Include any separate manufacturer code when asking the workshop to check the pack.",
    "قارن تصنيفي API SP وILSAC GF-6 في هذا الزيت 5W-30 بدليل سيارتك. أرفق أي رمز إضافي تطلبه الشركة لنتحقق من العبوة.",
  ),
  oil(
    "MAGNATEC",
    "0W-20",
    "",
    375,
    "magnatec-hybrid-ow-20",
    ["API SP", "ILSAC GF-6"],
    "If your handbook specifies 0W-20, share the exact engine version, including whether it is a hybrid. The same model year can have several engines.",
    "إذا كان الدليل يطلب 0W-20، أخبرنا بنسخة المحرك وهل السيارة هجينة. قد تتوفر عدة محركات للموديل والسنة نفسيهما.",
  ),
  oil(
    "MAGNATEC",
    "5W-20",
    "",
    350,
    "magnatec-5w-20",
    ["API SN", "ILSAC GF-5"],
    "This MAGNATEC 5W-20 reference lists ILSAC GF-5. Compare it with the GF-3 reference on EDGE 5W-20 and check the category your vehicle requires.",
    "يرد تصنيف ILSAC GF-5 في مواصفات MAGNATEC 5W-20 بينما يرد GF-3 في EDGE 5W-20. تحقق من الفئة التي يشترطها دليل السيارة.",
  ),
  oil(
    "MAGNATEC",
    "10W-40",
    "",
    298,
    "magnatec-10w40",
    ["API SN"],
    "Compare the API category when choosing between the two 10W-40 oils. This MAGNATEC reference lists SN, while the GTX reference lists SL.",
    "عند المقارنة بين زيوت 10W-40 راجع تصنيف API. تذكر مواصفات MAGNATEC تصنيف SN بينما تذكر مواصفات GTX تصنيف SL.",
  ),
  oil(
    "GTX",
    "10W-40",
    "",
    190,
    "gtx-10w-40",
    ["API SL"],
    "GTX 10W-40 is the mineral option in this range. Check your handbook for both the required base oil type and API category before collection.",
    "زيت GTX 10W-40 هو الخيار المعدني لهذه الدرجة في المجموعة. راجع نوع الزيت الأساسي وفئة API المطلوبين في الدليل قبل الاستلام.",
  ),
  oil(
    "GTX",
    "10W-30",
    "",
    190,
    "gtx-10w-30",
    ["API SL"],
    "GTX 10W-30 and 10W-40 share a 10W rating but have different hot viscosity grades. Check the complete SAE grade in your handbook.",
    "يشترك GTX 10W-30 و10W-40 في درجة 10W ويختلفان في اللزوجة عند حرارة التشغيل. راجع درجة SAE كاملة في دليل السيارة.",
  ),
  oil(
    "GTX",
    "20W-50",
    "",
    210,
    "gtx-20w-50",
    ["API SL"],
    "Ask us to check that 20W-50 and API SL match your engine. Mileage alone does not establish which grade the manufacturer allows.",
    "أرسل بيانات المحرك لنتحقق من توافق 20W-50 وAPI SL معه. عدد الكيلومترات وحده لا يحدد درجة الزيت المعتمدة للمحرك.",
  ),
];
export type DubaiOil = (typeof oils)[number];
