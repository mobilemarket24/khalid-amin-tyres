// Selected manufacturer examples. Do not use these as a vehicle-fitment database,
// inventory, a list of interchangeable wheels or a basis for price calculations.
type Copy = [english: string, arabic: string];
type Reference = { wheel: string; tyre?: string; label?: Copy };
export interface RimGuide {
  slug: string;
  make: string;
  model: string;
  question: Copy;
  answer: Copy;
  tip: Copy;
  specs: Reference[];
  source: string;
  url?: string;
}
export const rimGuides: RimGuide[] = [
  {
    slug: "audi", make: "Audi", model: "Q7",
    question: ["Does every Audi Q7 use the same 21-inch wheel?", "هل يأتي كل أودي Q7 بنفس جنط 21 إنش؟"],
    answer: ["Audi Dubai shows a 21-inch Q7 wheel with five pairs of spokes. Its Q7 range also includes options from 19 to 22 inches. A photo of the spoke design alone cannot identify the rim width or offset.",
      "تعرض أودي دبي جنطاً بمقاس 21 إنش بخمسة أزواج من الأذرع لسيارة Q7، وتعرض خيارات أخرى من 19 إلى 22 إنش. صورة وجه الجنط وحدها لا تحدد عرضه أو الأوفست."],
    tip: ["Replacing a damaged wheel? Include the wheel part number if available, the car’s year and the brake package. For a change of design, ask the branch to check the space between the spokes and the brake caliper.",
      "إذا احتجت جنطاً بديلاً، أرسل رقم القطعة إن وُجد وسنة السيارة ونوع الفرامل. عند تغيير التصميم اطلب من الفرع التأكد من المسافة بين أذرع الجنط وكاليبر الفرامل."],
    specs: [{wheel:"21″",label:["Q7 example · matt dark grey","مثال Q7 بالرمادي الداكن المطفي"]}],
    source:"Audi Dubai · Q7 · Exterior design"
  },
  {
    slug: "bmw", make: "BMW", model: "M4 Convertible · 825 M",
    question: ["Why does this BMW M4 use two different rim sizes?", "لماذا يختلف مقاس الجنط الأمامي عن الخلفي في هذا الطراز من بي إم دبليو M4؟"],
    answer: ["BMW’s silver 825 M double-spoke design uses a 19-inch front wheel and a wider 20-inch rear wheel on the M4 Convertible. For one replacement, match the axle and the width stamped inside the rim.",
      "في تصميم 825 M الفضي مزدوج الأذرع لسيارة M4 المكشوفة، يأتي الجنط الأمامي بقياس 19 إنش والخلفي أعرض وبقياس 20 إنش. لاستبدال جنط واحد، حدّد المحور وطابق العرض المحفور داخل الجنط."],
    tip: ["For a full set, request two fronts and two rears with both widths specified. For another BMW, send the exact model and a separate photo of each axle’s tyre markings.",
      "لطلب طقم كامل حدّد عرض الجنطين الأماميين وعرض الجنطين الخلفيين. لسيارة بي إم دبليو أخرى أرسل اسم الموديل وصورة منفصلة لمقاس الإطار على كل محور."],
    specs: [{wheel:"9.5J × 19",tyre:"275/35R19",label:["Front","أمامي"]},{wheel:"10.5J × 20",tyre:"285/30R20",label:["Rear","خلفي"]}],
    source:"BMW Middle East · M4 Convertible · 825 M", url:"https://www.bmw-me.com/en/all-models/m-series/bmw-4-series-m-models/bmw-m4-convertible.html"
  },
  {
    slug: "chevrolet", make: "Chevrolet", model: "Tahoe RST · 2026",
    question: ["Which rim size does Chevrolet list for the 2026 Tahoe RST?", "ما مقاس جنوط شفروليه تاهو RST موديل 2026؟"],
    answer: ["Chevrolet UAE lists 22-inch wheels for the 2026 Tahoe RST. For a Tahoe Z71 or a different year, check the specification for that trim before choosing a replacement.",
      "تذكر شفروليه الإمارات جنوطاً بمقاس 22 إنش لتاهو RST موديل 2026. إذا كانت سيارتك من فئة Z71 أو سنة أخرى، راجع مواصفات فئتك قبل اختيار البديل."],
    tip: ["Tell the branch whether you want to reuse the current tyres. If you are considering a larger wheel, request the wheel and tyre prices separately and ask for a load rating and clearance check.",
      "اذكر للفرع إذا كنت تنوي استخدام الإطارات الحالية. إذا رغبت في جنط أكبر فاطلب سعر الجنوط والإطارات كلّاً على حدة مع التحقق من الحمولة والخلوص."],
    specs:[{wheel:"22″",label:["Tahoe RST · 2026","تاهو RST موديل 2026"]}],
    source:"Chevrolet UAE · 2026 Tahoe · RST",url:"https://www.chevroletarabia.com/ae-en/crossovers-and-suvs/tahoe"
  },
  {
    slug: "hyundai", make: "Hyundai", model: "Tucson",
    question: ["How do I match a single Hyundai Tucson alloy wheel?", "كيف أختار جنطاً واحداً مطابقاً لهيونداي توسان؟"],
    answer: ["Hyundai’s Middle East Tucson brochure shows 17, 18 and 19-inch designs. It shows two different 19-inch styles, including one specific to N Line. Diameter alone will not match the finish.",
      "يعرض كتيّب توسان للشرق الأوسط تصاميم بقياس 17 و18 و19 إنش. ويوجد تصميمان مختلفان بقياس 19 إنش، أحدهما خاص بفئة N Line، لذلك لا يكفي القطر لمطابقة شكل الجنط ولونه."],
    tip: ["Send a straight-on photo of an undamaged rim and the full tyre code. Mention N Line if applicable and say whether you need the centre cap as well.",
      "أرسل صورة مباشرة لوجه جنط سليم مع مقاس الإطار كاملاً. اذكر فئة N Line إن كانت سيارتك منها وحدد إذا كنت تحتاج غطاء منتصف الجنط أيضاً."],
    specs:[{wheel:"17″",label:["Standard","أساسي"]},{wheel:"18″",label:["Optional","اختياري"]},{wheel:"19″",label:["Optional or N Line design","اختياري أو بتصميم N Line"]}],
    source:"Hyundai Middle East · Tucson · p. 14",url:"https://www.hyundai.com/content/dam/hyundai/middle-east/en/data/marketing/brochure/product/tucson-2024/Brochure_NX4-FL_English_Approved.pdf#page=14"
  },
  {
    slug: "kia", make: "Kia", model: "Sportage L · 1.5 T-GDi · 2025",
    question: ["Which wheel goes with each 2025 Kia Sportage L tyre code?", "ما مقاس الجنط لكل رمز إطار في كيا سبورتاج L موديل 2025؟"],
    answer: ["In Kia UAE’s 1.5 T-GDi specification all three tyre sizes start with 235. The digits after R distinguish the 17, 18 and 19-inch rims. Use the full code when asking about a wheel.",
      "تبدأ المقاسات الثلاثة في مواصفات كيا الإمارات لمحرك 1.5 تيربو بالرقم 235. الرقم بعد حرف R يحدد قطر الجنط، سواء كان 17 أو 18 أو 19 إنش. أرسل المقاس كاملاً عند الاستفسار."],
    tip: ["Check that your car is the Sportage L and include its engine and trim. If you plan to keep your tyres, compare their complete markings with the specification for your car.",
      "تأكد من أن السيارة هي سبورتاج L واذكر المحرك والفئة. إذا رغبت في الاحتفاظ بالإطارات الحالية، قارن مقاساتها الكاملة بمواصفات سيارتك."],
    specs:[{wheel:"17″",tyre:"235/65R17"},{wheel:"18″",tyre:"235/60R18"},{wheel:"19″",tyre:"235/55R19"}],
    source:"Kia UAE · Sportage L 1.5 T-GDi · 2025",url:"https://www.kia-uae.com/wp-content/uploads/2025/04/Sportage-L-1.5-2025.pdf#page=1"
  },
  {
    slug: "lexus", make: "Lexus", model: "LX 600 · 2026",
    question: ["Which rim size fits my 2026 Lexus LX 600 trim?", "ما مقاس الجنوط حسب فئة لكزس LX 600 موديل 2026؟"],
    answer: ["Lexus UAE lists three different diameters across these LX 600 trims. Check the trim and wheel finish when replacing one rim. If you plan to keep the tyres, compare the number after R on the sidewall with the wheel diameter.",
      "تذكر لكزس الإمارات ثلاثة أقطار مختلفة لهذه الفئات من LX 600. إذا كنت تستبدل جنطاً واحداً، تأكد من الفئة وتشطيب الجنط. وإذا أردت الاحتفاظ بالإطارات، طابق الرقم بعد حرف R على جانب الإطار مع قطر الجنط."],
    tip: ["For an LX 570, LX 600 or LX 700h enquiry, include the complete badge, year and tyre size. Ask for the wheel part number and load rating to be checked against your exact vehicle.",
      "عند الاستفسار عن LX 570 أو LX 600 أو LX 700h، اذكر الاسم الكامل للفئة والسنة ومقاس الإطار. اطلب التحقق من رقم قطعة الجنط وتصنيف الحمولة حسب سيارتك."],
    specs:[
      {wheel:"18″",label:["Overtrail · matte dark alloy","أوفرتريل · ألمنيوم داكن مطفي"]},
      {wheel:"20″",label:["Prestige","بريستيج"]},
      {wheel:"22″",label:["F SPORT alloy","ألمنيوم F SPORT"]},
    ],
    source:"Lexus UAE · Al-Futtaim · LX 600 · pp. 1, 2, 4",url:"https://dam.alfuttaim.com/wps/wcm/connect/c6cd163d-f70c-4d38-8049-ea2642286fe7/lx600-spec-sheets-2024.pdf?MOD=AJPERES#page=1"
  },
  {
    slug: "mitsubishi", make: "Mitsubishi", model: "Outlander",
    question: ["How can I tell an 18-inch Outlander rim from a 20-inch one?", "كيف أميّز بين جنوط أوتلاندر مقاس 18 و20 إنش؟"],
    answer: ["Al Habtoor’s Outlander brochure pairs the 18-inch wheel with a 235/60R18 tyre and the 20-inch wheel with a 255/45R20 tyre on selected versions. Check the last two digits after R against the label on your own vehicle.",
      "يربط كتيّب الحبتور لفئات محددة من أوتلاندر جنط 18 إنش بإطار 235/60R18 وجنط 20 إنش بإطار 255/45R20. طابق الرقم بعد حرف R مع ملصق المقاسات في سيارتك."],
    tip: ["If you want to keep an R18 tyre, ask about an 18-inch wheel. For a Pajero or Montero Sport, send the model, year and trim so the branch can check that vehicle separately.",
      "إذا أردت الاحتفاظ بإطار R18 فاستفسر عن جنط 18 إنش. لسيارات باجيرو أو مونتيرو سبورت أرسل الموديل والسنة والفئة ليتحقق الفرع من مواصفات سيارتك بشكل مستقل."],
    specs:[{wheel:"18″",tyre:"235/60R18"},{wheel:"20″",tyre:"255/45R20"}],
    source:"Al Habtoor Motors · Outlander · pp. 11, 13",url:"https://habtoormotors.com/mitsubishi/wp-content/uploads/2025/08/outlander_brochure.pdf#page=11"
  },
  {
    slug: "nissan", make: "Nissan", model: "Patrol Y63",
    question: ["Which Patrol Y63 rim size should I ask for?", "كيف أعرف مقاس الجنط المطلوب لنيسان باترول Y63؟"],
    answer: ["Nissan Dubai lists different wheels for the XE, SE Platinum City and LE Platinum City. Check the grade as well as the generation. On these examples the last two digits of the tyre code identify the wheel diameter in inches.",
      "تحدد نيسان دبي مقاسات مختلفة لفئات XE وSE بلاتينيوم سيتي وLE بلاتينيوم سيتي. تأكد من الفئة والجيل معاً. آخر رقمين في مقاسات الإطارات الموضحة هنا يحددان قطر الجنط بالإنش."],
    tip: ["Specify Y62 or Y63 and the full trim. If your Patrol has modified suspension or non-standard brakes, mention that when asking about clearance and wheel offset.",
      "حدّد الجيل Y62 أو Y63 والفئة كاملة. إذا عُدّل نظام التعليق أو تغيّرت الفرامل عن مواصفات المصنع، اذكر ذلك عند الاستفسار عن الخلوص والأوفست."],
    specs:[{wheel:"18″",tyre:"265/70R18",label:["XE","XE"]},{wheel:"20″",tyre:"275/60R20",label:["SE Platinum City","SE بلاتينيوم سيتي"]},{wheel:"22″",tyre:"275/50R22",label:["LE Platinum City","LE بلاتينيوم سيتي"]}],
    source:"Nissan Dubai · Patrol · Specifications",url:"https://en.nissan-dubai.com/vehicles/new/allnewpatrol/specifications.html"
  },
  {
    slug: "range-rover", make: "Range Rover", model: "Sport SV Carbon",
    question: ["Are all 23-inch Range Rover Sport SV Carbon wheels carbon fibre?", "هل كل جنوط رنج روفر سبورت SV كربون بقياس 23 إنش مصنوعة من ألياف الكربون؟"],
    answer: ["Range Rover’s UAE announcement describes a 23-inch forged alloy wheel and an optional carbon fibre wheel of the same diameter. The SV Carbon name alone does not identify the wheel material.",
      "يذكر إعلان رنج روفر في الإمارات جنط ألمنيوم مطروقاً بمقاس 23 إنش وخياراً آخر من ألياف الكربون بالقطر نفسه. اسم فئة SV كربون وحده لا يحدد مادة الجنط."],
    tip: ["Include the exact Range Rover model, wheel material and brake option if known. For an SV enquiry, ask the branch to check the wheel part number and brake clearance before comparing prices.",
      "اذكر طراز رنج روفر بالتحديد ومادة الجنط ونوع الفرامل إن عرفت. لفئة SV اطلب من الفرع التحقق من رقم قطعة الجنط وخلوص الفرامل قبل مقارنة الأسعار."],
    specs:[{wheel:"23″",label:["Forged alloy","ألمنيوم مطروق"]},{wheel:"23″",label:["Optional carbon fibre","ألياف الكربون الاختيارية"]}],
    source:"Range Rover UAE · Sport SV Carbon · 7 Aug 2025"
  }
];

export function rimGuide(category:"tyre"|"rim",slug:string) {
  return category === "rim" ? rimGuides.find(g=>g.slug===slug) : undefined;
}
