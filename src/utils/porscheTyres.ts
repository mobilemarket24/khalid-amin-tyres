// Matched by size, model and N approval, not a vehicle fitment list.
// Michelin CAI 077027 and Pirelli IP 2617500 match the linked EPREL sheets.
export const approvals = {
  "michelin-pilot-sport-4-s-n0-305-30zr20-103y-xl-2026": {
    code: "N0", part: "077027", label: "408604", grip: "B", noise: 73,
    brand: "michelin", model: "Pilot Sport 4 S N0",
    summaryAr: "إطار ميشلان بايلوت سبورت 4 إس باعتماد بورش N0 من إنتاج 2026. تأكّد من مقاس المحور ورمز الاعتماد قبل طلب إطارين.",
    detailsAr: "يستخدم ميشلان بايلوت سبورت 4 إس مركّبين مطاطيين في المداس للموازنة بين التماسك على الطريق الجاف والتحكم على الطريق المبلّل. ابحث عن اسم Pilot Sport 4 S ورمز N0 معاً على جانب الإطار. طراز Pilot Super Sport مختلف حتى لو تطابق المقاس.\n\nعند تغيير إطارين، قارن مواصفات إطارات المحور الآخر بالتركيبة المعتمدة لسيارتك. إذا اختلف مقاس الأمام والخلف، أرسل للفرع صورة من كل محور مع طراز السيارة وسنة الصنع.",
    questionAr: "كيف أميّز ميشلان PS4S عن Pilot Super Sport؟",
    answerAr: "ستجد على جانب هذا الطراز اسم Pilot Sport 4 S مع الرقم 4 والحرف S ورمز بورش N0. لا تعتمد على المقاس وحده للتمييز بين الطرازين.",
  },
  "pirelli-p-zero-n1-305-30zr20-103y-xl-2026": {
    code: "N1", part: "2617500", label: "595262", grip: "A", noise: 74,
    brand: "pirelli", model: "P ZERO N1",
    summaryAr: "إطار بيريللي بي زيرو باعتماد بورش N1 من إنتاج 2026. ابحث عن رمز N1 بجانب اسم الطراز عند تبديل إطارات سيارتك.",
    detailsAr: "تساعد ثلاث قنوات طولية عريضة في مداس بيريللي بي زيرو على تصريف المياه، وتدعم الأضلاع الوسطى ثبات المداس عند الكبح. هذا الإصدار هو P ZERO بعلامة N1، ويختلف عن P ZERO R وP ZERO Corsa.\n\nتحقّق من رمز N1 على جانب الإطار. إذا كانت سيارتك بورش بمقاسين مختلفين، راجع المواصفات المعتمدة للمحورين قبل اختيار الكمية. تطابق قطر الجنط وحده لا يكفي لتأكيد الملاءمة.",
    questionAr: "هل يمكن تركيب إطار بيريللي N1 مع إطارات N0؟",
    answerAr: "يشير الرقم إلى إصدار الاعتماد. لا تخلط رموز الاعتماد أو العلامات التجارية على السيارة نفسها. تحقّق من التركيبة المعتمدة لطراز بورش وسنة الصنع قبل الاستبدال.",
  },
} as const;

export function approvalFor(slug: string) {
  return Object.hasOwn(approvals, slug) ? approvals[slug as keyof typeof approvals] : undefined;
}

export function hasApprovedPair(size: string, tyres: { slug: string; brandSlug?: string; model?: string }[]) {
  return size === "305/30R20" && Object.entries(approvals).every(([slug, spec]) =>
    tyres.some(t => t.slug === slug && t.brandSlug === spec.brand && t.model === spec.model)
  );
}
