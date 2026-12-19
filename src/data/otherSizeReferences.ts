// Size examples from UAE distributors. A matching dimension alone does not establish compatibility.
// Include a vehicle year only when the source identifies the model year.
const k3 = "https://www.kia-uae.com/wp-content/uploads/2025/04/k3-5DR-2025.pdf#page=1";
const seltos = "https://www.kia-uae.com/wp-content/uploads/2025/04/Seltos-2025.pdf#page=1";
const tucson = "https://hyundai-uae.com/wp-content/uploads/2024/07/Tucson.pdf#page=3";
const cx5 = "https://mazda-uae.com/cars/mazda-cx-5/grades/";

export const otherSizeReferences = [
  { en: "Kia K3 Hatchback", ar: "كيا K3 هاتشباك", trim: "1.6L LX AT", year: "2025", size: "185/65R15", source: k3 },
  { en: "Kia K3 Hatchback", ar: "كيا K3 هاتشباك", trim: "1.6L EX AT", year: "2025", size: "205/55R16", source: k3 },
  { en: "Kia K3 Hatchback", ar: "كيا K3 هاتشباك", trim: "1.6L SX AT", year: "2025", size: "205/50R17", source: k3 },
  { en: "Kia Seltos", ar: "كيا سيلتوس", trim: "1.5L MPi LX STD", year: "2025", size: "205/65R16", source: seltos },
  { en: "Kia Seltos", ar: "كيا سيلتوس", trim: "1.4L T-GDi SX", year: "2025", size: "215/60R17", source: seltos },
  { en: "Hyundai Tucson", ar: "هيونداي توسان", trim: "Smartstream 1.6 T-GDI · 18″", size: "235/55R18", source: tucson },
  { en: "Hyundai Tucson", ar: "هيونداي توسان", trim: "Smartstream 2.5 GDI · 19″", size: "235/50R19", source: tucson },
  { en: "Mazda CX-5", ar: "مازدا CX-5", trim: "2.5L GL 2WD", size: "225/65R17", source: cx5 },
  { en: "Mazda CX-5", ar: "مازدا CX-5", trim: "2.5L Trend Plus", size: "225/55R19", source: cx5 },
  {
    en: "Mazda3 Sedan", ar: "مازدا 3 سيدان", trim: "Select", size: "205/60R16",
    source: "https://mazda-uae.com/cars/mazda3-sedan/grades/",
  },
  {
    en: "Mitsubishi Montero Sport", ar: "ميتسوبيشي مونتيرو سبورت", trim: "3.0 4WD GLS Premium · 110H", size: "265/60R18",
    source: "https://habtoormotors.com/mitsubishi/wp-content/uploads/2026/01/Montero-Sport-Technical-Specs.pdf#page=1",
  },
] as const;
