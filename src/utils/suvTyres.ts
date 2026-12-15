// Match individual variants, never infer an OE approval from dimensions alone.
export const suvVariants = {
  "goodyear-eagle-f1-asymmetric-suv-mo1-295-40r22-112w-xl-2026": {
    brand: "goodyear", model: "Eagle F1 Asymmetric SUV MO1", code: "MO1",
    part: "543478", label: "529755", grip: "C", fuel: "B", noise: 73,
    summaryAr: "إطار جوديير إيغل F1 أسيمتريك SUV صيفي، صناعة ألمانية وإنتاج 2026. تحقّق من علامة MO1 ورمز 112W XL على جانب الإطار.",
    detailsAr: "يستخدم جوديير في هذا الطراز تقنية Active CornerGrip لتوزيع الضغط على مساحة تلامس المداس مع الطريق أثناء الانعطاف. يوضّح المنظر الأمامي اختلاف تصميم الكتف الخارجي عن الجزء الداخلي من المداس.\n\nعند استبدال إطارين، راجع اسم Eagle F1 Asymmetric SUV كاملاً مع رمز MO1. يشمل اسم Eagle F1 طرازات مختلفة، وقد يختلف مقاس المحور الأمامي عن الخلفي.",
    questionAr: "أين أجد علامة MO1 على إطار جوديير؟",
    answerAr: "ابحث على الجدار الجانبي عن الحرفين M وO ثم الرقم 1. يشير هذا الرمز إلى إصدار مرسيدس AMG. أرسل صورة العلامة ومقاس كل محور للفرع لمراجعة المواصفات معك.",
  },
  "vitour-tempesta-quattro-295-40r22-112y-xl-2026": {
    brand: "vitour", model: "Tempesta Quattro", code: undefined,
    part: undefined, label: undefined, grip: undefined, fuel: undefined, noise: undefined,
    summaryAr: "فيتور تمبيستا كواترو 112Y XL، صناعة صينية وإنتاج 2026. قارن سعر الإطار والطقم وتحقّق من متطلبات سيارتك قبل الحجز.",
    detailsAr: "تظهر في الصورة قنوات طولية وشقوق صغيرة على كتل المداس. يحمل هذا الإصدار مؤشر الحمولة 112 ورمز السرعة Y وعلامة XL للحمولة الإضافية.\n\nإذا وجدت رمز MO1 على إطاراتك الحالية، راجع متطلبات الشركة المصنّعة قبل اختيار فيتور. لا يوجد اعتماد MO1 موثّق لهذا العرض. أرسل صورة ملصق السيارة وصورة جانب الإطار للفرع لمراجعة المقاس والمواصفات.",
    questionAr: "هل تعني كلمة Quattro أن الإطار مناسب لكل سيارة دفع رباعي؟",
    answerAr: "كلمة Quattro جزء من اسم طراز فيتور. راجع مقاس كل محور ومؤشر الحمولة ورمز السرعة وأي اعتماد مطلوب في دليل سيارتك قبل طلب طقم كامل.",
  },
  "pirelli-scorpion-zero-asimmetrico-mo1-295-40r22-112w-xl-2025": {
    brand: "pirelli", model: "Scorpion Zero Asimmetrico MO1", code: "MO1",
    part: "3136900", label: "595888", grip: "B", fuel: "B", noise: 71,
    summaryAr: "إطار بيريللي سكوربيون زيرو أسيمتريكو صيفي بعلامة MO1 وتصنيف 112W XL. سنة إنتاج هذا العرض 2025.",
    detailsAr: "يتميّز مداس سكوربيون زيرو أسيمتريكو بتصميم غير متماثل وكتل على شكل حرف Z تساعد على التماسك والتحكّم عند الكبح. عند استبدال إطار من عائلة Scorpion Zero ابحث عن كلمة Asimmetrico، فإصدار All Season له تصميم مختلف.\n\nراجع علامة MO1 ومقاس كل محور. للتأكّد من أسبوع الإنتاج، اطلب من فرع دبي أو الشارقة صورة آخر أربعة أرقام من رمز التاريخ على الإطار المتوفر.",
    questionAr: "هل هذا إطار سكوربيون زيرو أول سيزن؟",
    answerAr: "هذا إصدار Scorpion Zero Asimmetrico الصيفي بعلامة MO1. قارن اسم الطراز والرمز الكامل على جانب الإطار، حتى لو تطابق مقاس 295/40R22.",
  },
} as const;

export function suvTyre(slug: string) {
  return Object.hasOwn(suvVariants, slug) ? suvVariants[slug as keyof typeof suvVariants] : undefined;
}
