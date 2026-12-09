// Start with five existing DX640 listings. No compatibility or stock is inferred.
const pilotSlugs = new Set([
  "davanti-dx640-205-55zr17-95w-xl",
  "davanti-dx640-215-60r17-96h",
  "davanti-dx640-225-55zr17-101w-xl",
  "davanti-dx640-235-45zr18-97w-xl",
  "davanti-dx640-275-60r20-115h",
]);

export function pilotTyreGuide(slug: string, size: unknown, load: unknown, speed: unknown, ar: boolean) {
  if (!pilotSlugs.has(slug) || typeof size !== "string") return null;
  const match = size.trim().match(/^(\d{3})\s*\/\s*(\d{2})\s*(ZR|R)\s*(\d{2})$/i);
  if (!match) return null;
  const [, width, profile, construction, rim] = match;
  const ratings = [load, speed].filter(Boolean).join(" ");
  return ar ? {
    overview: "دافانتي DX640 إطار للطرق لسيارات الركوب وبعض المركبات الرياضية متعددة الاستخدامات. قارن المقاس ومؤشر الحمولة ورمز السرعة مع ملصق سيارتك.",
    heading: "ماذا يعني هذا المقاس؟",
    specs: [
      [`${width}`, "عرض المقطع الاسمي بالملّيمتر."],
      [`${profile}`, "ارتفاع الجدار الجانبي كنسبة مئوية من عرض المقطع."],
      [`${construction.toUpperCase()}${rim}`, `بنية شعاعية لجنط قطره ${rim} بوصة. تحقّق من رمز السرعة الكامل بشكل منفصل.`],
    ],
    advice: ratings
      ? `المؤشر المدرج للحمولة والسرعة: ${ratings}. طابق بيانات ملصق باب السائق أو دليل المالك قبل الطلب. إذا اختلف مقاس المحورين، حدّد الأمامي أو الخلفي عند الاستفسار.`
      : "طابق المقاس ومؤشر الحمولة ورمز السرعة مع ملصق باب السائق أو دليل المالك. حدّد المحور عند الاستفسار إذا اختلف المقاس.",
  } : {
    overview: "The Davanti DX640 is a road tyre for passenger cars and some SUVs. Compare the size, load index and speed rating with your vehicle placard.",
    heading: "What does this tyre size mean?",
    specs: [
      [`${width}`, "Nominal section width in millimetres."],
      [`${profile}`, "Sidewall height as a percentage of the section width."],
      [`${construction.toUpperCase()}${rim}`, `Radial construction for a ${rim}-inch rim. Check the full speed rating separately.`],
    ],
    advice: ratings
      ? `Listed load and speed ratings: ${ratings}. Match the driver's door placard or owner's handbook before ordering. If the axles use different sizes, tell us which axle needs tyres.`
      : "Match the size, load and speed ratings with the driver's door placard or owner's handbook. Tell us which axle needs tyres if the sizes differ.",
  };
}
