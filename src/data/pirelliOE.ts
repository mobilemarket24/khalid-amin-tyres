import { scorpionLRSlug } from "../utils/scorpionZeroLR.ts";

// Labels verified against the individual catalogue variants. Stock and price come from the active product snapshot.
export const oeStock = [
  ["bmw","★","P ZERO PZ4","HL275/35R23 108Y XL","pirelli-p-zero-pz4-hl275-35r23-108y-xl-bmw-star-2026"],
  ["bmw","★","P ZERO PZ4","HL315/30R23 111Y XL","pirelli-p-zero-pz4-hl315-30r23-111y-xl-bmw-star-2026"],
  ["porsche","N1","P ZERO R","255/35R20 97Y","pirelli-p-zero-r-n1-255-35r20-97y-2026"],
  ["porsche","N1","P ZERO","305/30ZR20 (103Y) XL","pirelli-p-zero-n1-305-30zr20-103y-xl-2026"],
  ["porsche","NC0","P ZERO Corsa PZC4","315/35R22 111Y","pirelli-p-zero-corsa-pzc4-nc0-315-35r22-111y-2026"],
  ["lambo","L","P ZERO PZ4","285/35ZR23 (107Y) XL","pirelli-p-zero-pz4-285-35zr23-107y-xl-l-2026"],
  ["lambo","L","P ZERO PZ4","325/30ZR23 (109Y) XL","pirelli-p-zero-pz4-325-30zr23-109y-xl-l-2026"],
  ["mercedes","MO","P ZERO Rosso","265/45R20 104Y","pirelli-p-zero-rosso-mo-265-45r20-104y-2026"],
  ["mercedes","MO1","Scorpion Zero Asimmetrico","295/40R22 112W XL","pirelli-scorpion-zero-asimmetrico-mo1-295-40r22-112w-xl-2026"],
  ["audi","AO","Scorpion Verde","255/55R19 111V","pirelli-scorpion-verde-ao-255-55r19-111v-2026"],
  ["landrover","LR","Scorpion Zero All Season PNCS","285/40R23 111Y XL",scorpionLRSlug],
  ["tesla","T0","Scorpion Zero AS PNCS ELECT","285/35R22 106Y","pirelli-scorpion-zero-as-t0-pncs-elect-285-35r22-106y-2026"]
] as const;
export const examples = [
  ["★","BMW","بي إم دبليو","P ZERO PZ4","pirelli-p-zero-pz4-315-30r22-107y-bmw-star-2025"],
  ["N0","Porsche","بورشه","P ZERO C1","pirelli-p-zero-c1-315-30r22-107y-porsche-n0-2025"]
] as const;
export const marques = [
  ["bmw","BMW","بي إم دبليو","★ *1","The star identifies a BMW approval. RSC describes run-flat construction.","النجمة علامة اعتماد بي إم دبليو، أما RSC فتشير إلى تقنية السير بعد فقدان ضغط الهواء."],
  ["porsche","Porsche","بورشه","N0 N1 N2 NA0 NC0","Read every character, including the letter between N and the number, if present.","انقل الرمز بالكامل، بما فيه الحرف بين N والرقم إن وُجد."],
  ["ferrari","Ferrari","فيراري","F F01 F02 F03 F04","The F can be in a circle. Include the digits after it.","قد يظهر حرف F داخل دائرة. اذكر الرقم الذي يليه كاملاً."],
  ["lambo","Lamborghini","لامبورغيني","L L1","Look for the stylised L and check whether a 1 follows it.","ابحث عن حرف L المزخرف وتأكد إن كان يتبعه الرقم 1."],
  ["mercedes","Mercedes-Benz","مرسيدس بنز","MO MO1 MOE MO-S","MO uses the letter O. Keep the final 1 or E if present.","الحرف الثاني في MO هو O. احتفظ بالرقم 1 أو الحرف E إن وُجد."],
  ["audi","Audi","أودي","AO AO1 AOE","AO ends in the letter O. Read the full suffix.","ينتهي AO بحرف O. تحقّق أيضاً من أي حرف أو رقم بعده."],
  ["tesla","Tesla","تسلا","T0 T1","The last character in T0 is zero.","الرمز T0 ينتهي بالرقم صفر."],
  ["bentley","Bentley","بنتلي","B B1 BL","Check the variant against the exact model and year.","طابق الرمز مع طراز السيارة وسنة الصنع."],
  ["landrover","Land Rover","لاند روفر","LR LR1 LR2","Keep any number after LR in your enquiry.","عند طلب السعر، أضف الرقم الذي يلي LR إن وُجد."],
  ["maserati","Maserati","مازيراتي","MGT MGT1","Check the full mark as well as the axle size.","تحقّق من الرمز الكامل ومقاس كل محور."]
] as const;
export const photos = [
  ["bmw-star.jpg","BMW","بي إم دبليو","★","45.6%","39%","1.38","Pirelli sidewall with the BMW star beside the circular RSC mark","نجمة بي إم دبليو بجوار رمز RSC على جانب إطار بيريللي","https://www.ebay.com/itm/306578702408","SD Wheels and Tires"],
  ["porsche-n0.jpg","Porsche","بورشه","N0","55.7%","31.7%","1.48","Porsche N0 moulded into a Pirelli P Zero Corsa sidewall","اعتماد بورشه N0 على جانب إطار بيريللي بي زيرو كورسا","https://www.ebay.com/itm/305482160852","eBay 305482160852"],
  ["ferrari-f01.webp","Ferrari","فيراري","F01","50.6%","51.1%","1.54","Circled Ferrari F followed by 01 on a Pirelli P Zero","حرف F داخل دائرة يليه 01 على إطار بيريللي لفيراري","https://www.ebay.com/itm/205873667233","Wheels Direct"],
  ["lamborghini-l.jpg","Lamborghini","لامبورغيني","L","54.6%","48.7%","1.57","Lamborghini script L in a circle on a Pirelli P Zero","حرف L المزخرف داخل دائرة على جانب بيريللي لامبورغيني","https://www.ebay.co.uk/itm/116343691687","eBay 116343691687"]
] as const;
export const sources = [
  ["Pirelli · OE markings","بيريللي · قائمة رموز الاعتماد","https://www.pirelli.com/tyres/en-gb/car/tech-and-knowledge/custom-made-tyre-marking"],
  ["Pirelli · BMW and Mercedes-Benz","بيريللي · بي إم دبليو ومرسيدس","https://www.pirelli.com/tyres/en-gb/car/catalogue/size/275_30-r20/run-flat"],
  ["BMW · RSC","بي إم دبليو · RSC","https://www.bmw.co.uk/en/more-bmw/technology-and-innovation/bmw-tyre-label.html"],
  ["Porsche · N approvals","بورشه · سلسلة الاعتماد N","https://newsroom.porsche.com/en/christophorus/porsche-classic-tires-tests-10063.html"],
  ["Pirelli · Ferrari F01 and F03","بيريللي · فيراري F01 وF03","https://www.pirelli.com/tyres/en-gb/car/catalogue/size/285_35-r20/ferrari"],
  ["Pirelli · Lamborghini L and L1","بيريللي · لامبورغيني L وL1","https://www.pirelli.com/tires/en-us/car/catalog/size/325_30-r23/lamborghini"],
  ["Pirelli · HL and XL","بيريللي · HL وXL","https://press.pirelli.com/pirelli-launches-its-first-tyre-with-the-new-hl-high-load-marking-for-electric-or-hybrid-cars-and-suvs/"]
] as const;
export const heroCredit="https://flashtireautorepair.com/products/two-275-30-20-pirelli-p-zero-run-flat-pz4-275-30r20-97y-90-tread-life";
