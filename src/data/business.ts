export type BranchKey = "sharjah" | "dubai";

export const sharjahOpeningHours = { opens: "08:00", closes: "23:30" } as const;
const sharjahTimeRange = `${sharjahOpeningHours.opens}–${sharjahOpeningHours.closes}`;

export const business = {
  displayName: "KHALID AMIN TYRES",
  legalName: "KHALID AMIN TYRES TR CO LLC",
  tagline: "Tyres & Rims in Dubai & Sharjah",

  email: "khalidamin.1978@yahoo.com",

  branches: {
    sharjah: {
      label: "Sharjah Branch",
      shortLabel: "Sharjah",
      instagramHandle: "khalidamintyres",
      code: "SHJ",
      whatsappLocal: "050 737 4697",
      whatsappNumber: "971507374697",
      address: "Industrial Area 4, Sharjah",
      hours: `Daily ${sharjahTimeRange}`,
      hoursAr: `يومياً من ${sharjahOpeningHours.opens} إلى ${sharjahOpeningHours.closes}`,
      mapUrl: "https://maps.app.goo.gl/LERVNcG3KYdUgw736",
      // Coordinates of the branch's Google Maps listing — used for local SEO geo markup.
      geo: { lat: 25.3365455, lng: 55.4136217 },
      pageUrl: "/tyres-sharjah/",
    },
    dubai: {
      label: "Dubai Branch",
      shortLabel: "Dubai",
      instagramHandle: "f3tyres",
      code: "DXB",
      whatsappLocal: "056 161 5010",
      whatsappNumber: "971561615010",
      address: "Al Manara Street, Al Quoz Industrial Area 1, Dubai",
      hours: "9:00 AM - 2:00 AM",
      mapUrl: "https://maps.app.goo.gl/XTaoALWe5LUrfQPVA",
      // Google Maps destination for Al Faris Al Malaki, not the map viewport centre.
      geo: { lat: 25.1458334, lng: 55.2287419 },
      pageUrl: "/tyres-dubai/",
    },
  },

  languages: [
    { label: "EN", href: "/" },
    { label: "عربي", href: "/ar/" },
  ],

  images: {
    exteriorDay: "/images/branch-exterior-day.jpg.webp",
    ferrariBay: "/images/ferrari-service-bay.jpg.webp",
    porscheBay: "/images/porsche-service-bay.jpg.webp",
    dubaiNight: "/images/branch-dubai-night.jpg.webp",
  },

  services: [
    "Tyres",
    "Rims",
    "Fitting & Balancing",
    "Wheel Alignment",
    "Mobile Tyre Service",
    "Nitrogen",
    "Battery",
    "Oil Change",
    "Roadside Support",
  ],

  popularSizes: [
    "275/60R20",
    "265/65R17",
    "285/50R20",
    "275/40R20",
    "295/40R22",
    "205/55R16",
    "215/55R17",
    "245/45R20",
  ],
};