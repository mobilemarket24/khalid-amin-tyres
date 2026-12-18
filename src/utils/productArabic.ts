const values: Record<string, string> = {
  japan: "اليابان", jpn: "اليابان", usa: "الولايات المتحدة", china: "الصين",
  thailand: "تايلاند", germany: "ألمانيا", italy: "إيطاليا", france: "فرنسا",
  "south korea": "كوريا الجنوبية", spain: "إسبانيا", india: "الهند",
  "united kingdom": "المملكة المتحدة", indonesia: "إندونيسيا", turkey: "تركيا",
  sedan: "سيدان", suv: "سيارات رياضية متعددة الاستخدامات", "4x4": "دفع رباعي",
  car: "سيارات ركوب", van: "فان", truck: "شاحنات",
  summer: "صيفي", winter: "شتوي", highway: "للطرق السريعة", performance: "للأداء الرياضي",
  "all season": "لجميع الفصول", "all-season": "لجميع الفصول",
  "off-road": "للطرق الوعرة", "all-terrain": "للطرق المعبّدة والوعرة",
  yes: "نعم", black: "أسود", silver: "فضي", chrome: "كروم",
};

export function arabicProductValue(value?: string | number | null): string {
  const text = String(value ?? "").trim();
  return values[text.toLowerCase()] ?? text;
}

export function arabicWarranty(text?: string | null, months?: number | null): string {
  if (text && /[ء-ي]/.test(text)) return text;
  const duration = text?.match(/^(\d+)\s*[- ]?\s*(years?|months?)(?:\s+warranty)?$/i);
  const total = duration ? Number(duration[1]) * (/year/i.test(duration[2]) ? 12 : 1) : months;
  if (total === 12) return "ضمان لمدة سنة";
  if (total === 24) return "ضمان لمدة سنتين";
  if (total && total > 0) return `مدة الضمان بالأشهر: ${total}`;
  return text ? `الضمان: ${text}` : "";
}

const arabicLetters = /[ء-ي]/;

// Catalog records can contain editorial descriptions in both languages. Keep an
// Arabic passage about the model; prices and stock are rendered from live fields.
export function arabicModelParagraph(description?: string | null): string {
  for (const line of (description ?? "").split(/\r?\n/)) {
    const sentences = line.trim().split(/(?<=[.؟!])\s+/);
    const editorial = sentences.filter(sentence =>
      arabicLetters.test(sentence) && /[.؟!]$/.test(sentence) &&
      !/درهم|الأسعار|سعر|الكميات|واتساب|الحجز|\bAED\b/.test(sentence)
    ).join(" ");
    if (editorial.length >= 60) return editorial;
  }
  return "";
}

// Older catalogue imports append a translated counterpart below the English
// prose. Preserve codes, punctuation, and later English-only paragraphs.
export function englishModelCopy(description?: string | null): string {
  const lines = (description ?? "").split(/\r?\n/);
  const english = lines.filter((line,i) => {
    if (arabicLetters.test(line)) return false;
    // Some Arabic sections start with a repeated Latin model and size heading.
    if (/ — \d{3}\/\d{2}Z?R\d{2}\b/.test(line) && arabicLetters.test(lines[i+1] || "")) return false;
    return true;
  });
  return english.join("\n").replace(/\n{3,}/g,"\n\n").trim();
}
