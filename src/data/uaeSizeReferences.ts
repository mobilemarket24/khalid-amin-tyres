// UAE distributor size examples only. Years refer to the vehicle, never the tyre.
// Nissan Dubai lists S and SL wheel diameters on p. 14 and corresponding sizes on p. 15.
const prado = "https://dam.alfuttaim.com/wps/wcm/connect/fc9414e8-0b8c-4357-a5ca-fee510b7066e/TY%2BPrado%2BSS%2BWEB%2B25%2BPR%2B5%2BDR%2BP%2B2.4L.pdf?MOD=AJPERES&amp%3BCACHEID=ROOTWORKSPACE-fc9414e8-0b8c-4357-a5ca-fee510b7066e-pE1Hm5X&amp%3BCONVERT_TO=url&mformat=true";
const landCruiser = "https://dam.alfuttaim.com/wps/wcm/connect/c2b0e387-b704-4d1d-9183-ecb78f076288/LC300%2BHEV%2B2026%2BSpec%2BSheets.pdf?MOD=AJPERES&amp%3BCACHEID=ROOTWORKSPACE-c2b0e387-b704-4d1d-9183-ecb78f076288-q2LbWg2&amp%3BCONVERT_TO=url&mformat=true";
const fortuner = "https://dam.alfuttaim.com/wps/wcm/connect/668586f0-a2ab-4629-94d8-b282be2bbbc3/25YM%2BFORTUNER%2B2.7L%2BAT%2BEXR%2Band%2B4.0L%2BGXR%2BVXR%2BRA.pdf?MOD=AJPERES";
const hilux = "https://dam.alfuttaim.com/wps/wcm/connect/9891e533-726b-4e10-bb93-359cc67c31f2/25YM%2BHilux%2B2.4L%2BSpec%2BSheets.pdf?MOD=AJPERES&amp%3BCACHEID=ROOTWORKSPACE-9891e533-726b-4e10-bb93-359cc67c31f2-pobBSfn&amp%3BCONVERT_TO=url&mformat=true";
const rav4 = "https://dam.alfuttaim.com/wps/wcm/connect/e8270ffb-634e-44bb-8a63-f401b1eaece2/TY%2BRAV4%2B26%2BRV%2B5%2BDR%2B4X4%2B2.0L%2BAT%2BEX%2BEXR%2BGXR.pdf?MOD=AJPERES";
const corolla = "https://dam.alfuttaim.com/wps/wcm/connect/edd1cee7-81a0-4c18-ae70-8c841fa25a53/toyota%2Bcorolla%2B25%2Bspec%2Bsheet.pdf?MOD=AJPERES&mformat=true";
const cross = "https://dam.alfuttaim.com/wps/wcm/connect/ae4c4f73-36a5-4b13-83ee-350ebf1e0454/TY%2BCorolla%2BCross%2BPetrol%2BSS%2BWEB%2B25%2BCX%2B5%2BDR%2B4X2%2BP%2B1.8L%2BCVT%2BGLI%2BRA.pdf?MOD=AJPERES";
const yaris = "https://dam.alfuttaim.com/wps/wcm/connect/f15a80ad-b731-44e6-ac25-e7bf3c7420e9/TY%2BYaris%2BSS%2B26%2BYA%2BSDN.pdf?MOD=AJPERES&amp%3BCACHEID=ROOTWORKSPACE-f15a80ad-b731-44e6-ac25-e7bf3c7420e9-pYoHoA0&amp%3BCONVERT_TO=url&mformat=true";
const xTrail = "https://en.nissan-dubai.com/content/dam/Nissan/ae-du/brochures/x-trail/X-TRAIL_2016.pdf";

export const uaeSizeReferences = [
  { en: "Toyota Land Cruiser Prado", ar: "تويوتا لاند كروزر برادو", trim: "2.4L Turbo TXR", year: "2026", size: "265/65R18", source: prado },
  { en: "Toyota Land Cruiser Prado", ar: "تويوتا لاند كروزر برادو", trim: "2.4L Turbo GXR", year: "2026", size: "265/65R18", source: prado },
  { en: "Toyota Land Cruiser Prado", ar: "تويوتا لاند كروزر برادو", trim: "2.4L Turbo GXL", year: "2026", size: "265/65R18", source: prado },
  { en: "Toyota Land Cruiser Prado", ar: "تويوتا لاند كروزر برادو", trim: "2.4L Turbo Adventure Dual Tone", year: "2026", size: "265/65R18", source: `${prado}#page=2` },
  { en: "Toyota Land Cruiser Prado", ar: "تويوتا لاند كروزر برادو", trim: "2.4L Turbo VXR", year: "2026", size: "265/60R20", source: `${prado}#page=3` },
  { en: "Toyota Land Cruiser", ar: "تويوتا لاند كروزر", trim: "3.5L V6 Twin Turbo Hybrid GXR", year: "2026", size: "265/55R20", source: landCruiser },
  { en: "Toyota Land Cruiser", ar: "تويوتا لاند كروزر", trim: "3.5L V6 Twin Turbo Hybrid VXR", year: "2026", size: "265/55R20", source: landCruiser },
  { en: "Toyota Fortuner", ar: "تويوتا فورتشنر", trim: "2.7L EXR", year: "2026", size: "265/65R17", source: fortuner },
  { en: "Toyota Fortuner", ar: "تويوتا فورتشنر", trim: "4.0L GXR", year: "2026", size: "265/65R17", source: fortuner },
  { en: "Toyota Fortuner", ar: "تويوتا فورتشنر", trim: "4.0L VXR", year: "2026", size: "265/60R18", source: fortuner },
  { en: "Toyota Hilux", ar: "تويوتا هايلكس", trim: "DC 2.7L 4×4 GLX RA", year: "2026", size: "265/65R17", source: `${hilux}#page=7` },
  { en: "Toyota Hilux", ar: "تويوتا هايلكس", trim: "4.0L V6 4×4 Adventure", year: "2026", size: "265/60R18", source: `${hilux}#page=8` },
  { en: "Toyota RAV4", ar: "تويوتا راف 4", trim: "2.0L EX", year: "2026", size: "235/65R17", source: rav4 },
  { en: "Toyota RAV4", ar: "تويوتا راف 4", trim: "2.0L EXR", year: "2026", size: "235/65R17", source: rav4 },
  { en: "Toyota RAV4", ar: "تويوتا راف 4", trim: "2.0L GXR", year: "2026", size: "235/60R18", source: rav4 },
  { en: "Toyota Corolla Sedan", ar: "تويوتا كورولا سيدان", trim: "1.6L XLI", year: "2026", size: "195/65R15", source: corolla },
  { en: "Toyota Corolla Sedan", ar: "تويوتا كورولا سيدان", trim: "1.6L GLI", year: "2026", size: "205/55R16", source: corolla },
  { en: "Toyota Corolla Sedan", ar: "تويوتا كورولا سيدان", trim: "2.0L XLI", year: "2026", size: "205/55R16", source: `${corolla}#page=2` },
  { en: "Toyota Corolla Cross", ar: "تويوتا كورولا كروس", trim: "1.8L XL", year: "2026", size: "215/60R17", source: cross },
  { en: "Toyota Corolla Cross", ar: "تويوتا كورولا كروس", trim: "1.8L GLI", year: "2026", size: "215/60R17", source: cross },
  { en: "Toyota Yaris Sedan", ar: "تويوتا يارس سيدان", trim: "1.5L E", year: "2026", size: "195/65R15", source: yaris },
  { en: "Toyota Yaris Sedan", ar: "تويوتا يارس سيدان", trim: "1.5L G", year: "2026", size: "195/60R16", source: yaris },
  { en: "Nissan X-Trail", ar: "نيسان إكس تريل", trim: "S · 17″", size: "225/65R17", source: `${xTrail}#page=15` },
  { en: "Nissan X-Trail", ar: "نيسان إكس تريل", trim: "SL · 18″", size: "225/60R18", source: `${xTrail}#page=15` },
] as const;
