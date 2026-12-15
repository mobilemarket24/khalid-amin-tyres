// The guide links describe comparisons. They never represent interchangeable grades.
type Pair = [string, string];
export type GradeGuide = {
  grade: string;
  compare: string;
  focus: Pair;
  question: Pair;
  answer: Pair;
  labelCheck: Pair;
};
export const gradeGuides: GradeGuide[] = [
  {
    grade: "0W-20",
    compare: "5W-20",
    focus: [
      "Check the ILSAC category as well as the 0W-20 grade. Our MAGNATEC reference lists API SP and ILSAC GF-6.",
      "راجع فئة ILSAC مع لزوجة 0W-20. تذكر مواصفات ماغناتيك هنا API SP وILSAC GF-6.",
    ],
    question: [
      "Can I use 5W-20 if my manual says 0W-20?",
      "هل أستعمل 5W-20 إذا ذكر الدليل 0W-20؟",
    ],
    answer: [
      "Both end in 20, but the cold-start classes differ. Our two 4 L 5W-20 options also carry different performance categories from this 0W-20. Check the permitted grades for the exact engine and market before changing.",
      "الرقم الأخير 20 مشترك، لكن فئة اللزوجة عند التشغيل البارد تختلف. كما تختلف فئات الأداء في خياري 5W-20 سعة ٤ لترات لدينا عن هذا الزيت. راجع الدرجات المسموحة لمحركك وسوق السيارة قبل التغيير.",
    ],
    labelCheck: [
      "For a hybrid, include the hybrid version and model year. A petrol model with the same name may have a different oil requirement.",
      "إذا كانت سيارتك هجينة، اذكر النسخة وسنة الصنع. قد تختلف متطلبات نسخة البنزين التي تحمل الاسم نفسه.",
    ],
  },
  {
    grade: "0W-30",
    compare: "0W-20",
    focus: [
      "The Dubai listing is Castrol EDGE Professional 0W-30 in a 1 L bottle. Check the letters after Professional and the exact approval on your current label before ordering.",
      "نعرض في دبي زيت كاسترول إيدج بروفيشنال 0W-30 بعبوة لتر واحد. تحقّق من الأحرف التالية لكلمة Professional ورمز الاعتماد على العبوة الحالية قبل الطلب.",
    ],
    question: [
      "Can two EDGE Professional 0W-30 bottles have different approvals?",
      "هل تختلف اعتمادات عبوتين من إيدج بروفيشنال 0W-30؟",
    ],
    answer: [
      "Yes. The SAE grade describes viscosity, while the full product designation identifies the formulation. Ask for a photo of the label and compare the manufacturer code with your manual before agreeing to a top-up.",
      "نعم. توضح درجة SAE اللزوجة، أما الاسم الكامل فيحدّد التركيبة. اطلب صورة الملصق وقارن رمز اعتماد الشركة بدليل السيارة قبل تزويد الزيت.",
    ],
    labelCheck: [
      "If your handbook lists 0W-20 and 0W-30 under different conditions, send that page and your exact engine version. The calculator only works out the cost of whole bottles.",
      "إذا كان الدليل يذكر 0W-20 و0W-30 في ظروف مختلفة فأرسل الصفحة ونسخة المحرك. تحسب الحاسبة تكلفة العبوات الكاملة فقط.",
    ],
  },
  {
    grade: "0W-40",
    compare: "5W-40",
    focus: [
      "Compare EDGE 0W-40 in 1 L with EDGE 0W-40 A3/B4 in 4 L. Check the approval on each label before deciding which pack to buy.",
      "قارن عبوة اللتر من إيدج 0W-40 بعبوة ٤ لترات من إيدج 0W-40 A3/B4. تحقّق من الاعتماد على كل عبوة قبل الشراء.",
    ],
    question: [
      "Do both 0W-40 sizes meet the same approvals?",
      "هل تحمل عبوتا 0W-40 الاعتمادات نفسها؟",
    ],
    answer: [
      "The 4 L listing explicitly specifies ACEA A3/B4. Check the 1 L label separately. A matching SAE grade alone cannot confirm the same approvals.",
      "تذكر مواصفات عبوة ٤ لترات تصنيف ACEA A3/B4 بوضوح. تحقّق من ملصق عبوة اللتر بشكل منفصل، فتطابق اللزوجة وحده لا يثبت تطابق الاعتمادات.",
    ],
    labelCheck: [
      "For Mercedes-Benz, share the full MB number including the digits after the decimal point. The 4 L reference lists 229.3 and 229.5.",
      "لمرسيدس بنز أرسل رقم MB كاملاً مع الأرقام بعد الفاصلة. تذكر مواصفات عبوة ٤ لترات 229.3 و229.5.",
    ],
  },
  {
    grade: "5W-20",
    compare: "0W-20",
    focus: [
      "Dubai offers a 1 L EDGE listing and two 4 L choices, EDGE SL and MAGNATEC. Compare the performance specification and pack size separately.",
      "في دبي نعرض إيدج بعبوة لتر واحد، وخيارين بحجم ٤ لترات، إيدج SL وماغناتيك. قارن مواصفة الأداء وحجم العبوة كلّاً على حدة.",
    ],
    question: [
      "How do I choose between EDGE and MAGNATEC 5W-20?",
      "كيف أختار بين إيدج وماغناتيك بدرجة 5W-20؟",
    ],
    answer: [
      "The 4 L EDGE SL reference lists ILSAC GF-3 and the 4 L MAGNATEC reference lists GF-5. Confirm the API and ILSAC markings on the 1 L bottle independently against your handbook.",
      "تذكر عبوة إيدج SL سعة ٤ لترات فئة ILSAC GF-3 وعبوة ماغناتيك سعة ٤ لترات فئة GF-5. طابق رموز API وILSAC على عبوة اللتر بشكل مستقل مع دليل السيارة.",
    ],
    labelCheck: [
      "Imported EDGE 5W-20 can have a different label. Send the back of your current bottle and the specification page for your market.",
      "قد تختلف مواصفات زيت إيدج 5W-20 المستورد. أرسل صورة الجهة الخلفية للعبوة وصفحة المواصفات الخاصة بسوق سيارتك.",
    ],
  },
  {
    grade: "5W-30",
    compare: "10W-30",
    focus: [
      "Our Dubai 5W-30 listing is Castrol MAGNATEC with API SP and ILSAC GF-6. If your manual calls for a specific ACEA or manufacturer approval, check that code too.",
      "زيت 5W-30 المعروض في دبي هو كاسترول ماغناتيك بتصنيف API SP وILSAC GF-6. إذا طلب الدليل فئة ACEA أو اعتماداً خاصاً بالشركة، تحقّق من الرمز أيضاً.",
    ],
    question: [
      "Is every Castrol 5W-30 the same formulation?",
      "هل جميع زيوت كاسترول 5W-30 لها التركيبة نفسها؟",
    ],
    answer: [
      "Castrol lists more than one 5W-30 formulation. For example, EDGE 5W-30 A5/B5 is a different product from the MAGNATEC bottle here. A search for 5W-30 alone does not identify an approval or a filter.",
      "توفّر كاسترول أكثر من تركيبة لهذه اللزوجة. مثلاً إيدج 5W-30 A5/B5 منتج مختلف عن عبوة ماغناتيك هنا. درجة 5W-30 وحدها لا تحدد اعتماد الزيت أو الفلتر المناسب.",
    ],
    labelCheck: [
      "For a service quote, share the refill quantity with a filter change. A 4 L shelf price covers one bottle, even if your engine takes more.",
      "لعرض سعر الخدمة أرسل كمية التعبئة مع تغيير الفلتر. السعر المعروض يخص عبوة ٤ لترات حتى لو احتاج المحرك كمية أكبر.",
    ],
  },
  {
    grade: "5W-40",
    compare: "0W-40",
    focus: [
      "Compare EDGE 5W-40 SN in 1 L and EDGE 5W-40 A3/B4 in 4 L. Verify the required manufacturer code for the pack you select.",
      "قارن إيدج 5W-40 SN بعبوة لتر مع إيدج 5W-40 A3/B4 بعبوة ٤ لترات. راجع رمز اعتماد الشركة المطلوب للعبوة المختارة.",
    ],
    question: [
      "My handbook lists a VW code. Is 5W-40 enough information?",
      "الدليل يذكر رمز VW، فهل يكفي اختيار 5W-40؟",
    ],
    answer: [
      "Check the full code. The 4 L A3/B4 reference lists VW 502 00 and 505 00. Confirm the 1 L SN label separately before collection.",
      "راجع الرمز كاملاً. تذكر مواصفات عبوة ٤ لترات A3/B4 اعتمادي VW 502 00 و505 00. تحقّق من ملصق عبوة اللتر SN بشكل مستقل قبل الاستلام.",
    ],
    labelCheck: [
      "For a BMW request, include the complete Longlife designation. A different suffix can change which bottle the workshop needs to source.",
      "لطلبات BMW اذكر رمز Longlife كاملاً. اختلاف اللاحقة قد يغيّر نوع العبوة التي تحتاجها الورشة.",
    ],
  },
  {
    grade: "10W-30",
    compare: "10W-40",
    focus: [
      "Castrol GTX 10W-30 is a mineral oil listed with API SL. Check whether both the grade and this category are permitted for your engine.",
      "كاسترول GTX 10W-30 زيت معدني بتصنيف API SL. راجع ما إذا كانت درجة اللزوجة والفئة مسموحتين لمحركك.",
    ],
    question: [
      "How do I choose between GTX 10W-30 and GTX 10W-40?",
      "كيف أختار بين GTX 10W-30 وGTX 10W-40؟",
    ],
    answer: [
      "Both of these GTX references list API SL and share the 10W class. The second number changes the viscosity class at operating temperature. Use the full SAE entry from your engine manual when choosing.",
      "تشترك العبوتان في API SL وفئة 10W. اختلاف الرقم الثاني يعني اختلاف فئة اللزوجة عند حرارة التشغيل. اعتمد درجة SAE الكاملة المذكورة في دليل المحرك.",
    ],
    labelCheck: [
      "If your manual has a temperature chart, send the full chart with the engine heading so we can check the applicable row.",
      "إذا كان الدليل يتضمن جدول درجات الحرارة، أرسل الجدول كاملاً مع عنوان المحرك لنراجع السطر المناسب.",
    ],
  },
  {
    grade: "10W-40",
    compare: "10W-30",
    focus: [
      "Compare the mineral GTX and synthetic-technology MAGNATEC 10W-40 bottles side by side. Each price covers the same 4 L pack size.",
      "قارن عبوتي GTX المعدني وماغناتيك بتقنية التخليق بدرجة 10W-40. السعر في الحالتين لعبوة سعة ٤ لترات.",
    ],
    question: [
      "What changes between the two 10W-40 options?",
      "ما الاختلاف بين نوعي 10W-40؟",
    ],
    answer: [
      "MAGNATEC lists API SN and GTX lists API SL. If your manual requires SN, the SL marking alone does not show that requirement is met. Check the base oil requirement and any separate approvals too.",
      "يحمل ماغناتيك تصنيف API SN وGTX تصنيف API SL. إذا اشترط الدليل SN، فإن علامة SL وحدها لا تثبت تلبية الشرط. راجع نوع الزيت الأساسي وأي اعتمادات إضافية.",
    ],
    labelCheck: [
      "A previous invoice that says only 10W-40 does not identify which product was used. Ask for the family name and API mark as well.",
      "إذا ذكرت الفاتورة السابقة 10W-40 فقط، فلن تحدد المنتج المستخدم. تحقق أيضاً من اسم المجموعة وتصنيف API.",
    ],
  },
  {
    grade: "10W-60",
    compare: "10W-40",
    focus: [
      "EDGE 10W-60 SN is listed in 1 L and 4 L bottles. Check that your exact engine version permits this viscosity before comparing bottle costs.",
      "نعرض إيدج 10W-60 SN بعبوتي لتر واحد و٤ لترات. تأكد من أن دليل محركك يسمح بهذه اللزوجة قبل مقارنة تكلفة العبوات.",
    ],
    question: [
      "Should I switch to 10W-60 for summer in Dubai?",
      "هل أغيّر إلى 10W-60 لصيف دبي؟",
    ],
    answer: [
      "The 60 describes a viscosity class with the oil hot. It is not an outside temperature rating. Dubai weather alone cannot establish that a change from a 40 grade is suitable.",
      "يشير الرقم 60 إلى فئة لزوجة الزيت عند السخونة، ولا يعبّر عن حرارة الجو. طقس دبي وحده لا يحدد ملاءمة الانتقال من فئة 40.",
    ],
    labelCheck: [
      "Include the exact performance trim and engine code if available. A sports badge can cover more than one engine.",
      "اذكر الفئة الرياضية ورمز المحرك إن توفّر. قد تتوفر الفئة الرياضية نفسها بأكثر من محرك.",
    ],
  },
  {
    grade: "20W-50",
    compare: "10W-40",
    focus: [
      "The Dubai product is Castrol GTX 20W-50 mineral oil with API SL. Confirm the complete product name when arranging collection.",
      "المنتج المعروض في دبي هو كاسترول GTX 20W-50 المعدني بتصنيف API SL. تأكّد من اسم المنتج كاملاً عند طلب الاستلام.",
    ],
    question: [
      "Does high mileage mean I need a 20W-50 oil change?",
      "هل تعني كثرة الكيلومترات أن السيارة تحتاج زيت 20W-50؟",
    ],
    answer: [
      "Mileage does not determine oil viscosity. Look for 20W-50 in the manual for your engine and check the required performance category. If the oil level has been dropping, mention that separately in the workshop request.",
      "عدد الكيلومترات وحده لا يحدد اللزوجة. ابحث عن 20W-50 في دليل محركك وتحقق من فئة الأداء. إذا لاحظت انخفاض مستوى الزيت، اذكر ذلك بشكل مستقل عند طلب الفحص.",
    ],
    labelCheck: [
      "If you need a top-up, tell us the product currently in the engine. For a full change, use the refill quantity specified with the filter.",
      "للتزويد أرسل نوع الزيت الموجود حالياً في المحرك. وللتغيير الكامل راجع كمية التعبئة المحددة مع الفلتر.",
    ],
  },
];

export type VehicleGuide = {
  slug: string;
  name: Pair;
  intro: Pair;
  variants: [string, Pair][];
  question: Pair;
  answer: Pair;
  sources: [string, string][];
};
export const vehicleGuides: VehicleGuide[] = [
  {
    slug: "nissan-patrol",
    name: ["Nissan Patrol", "نيسان باترول"],
    intro: [
      "A Patrol V6 could be a 4.0, a 3.8 or a 3.5 twin turbo. Pick the engine first so our Al Quoz team can check the oil specification and price the right filter.",
      "قد يكون محرك باترول سداسي الأسطوانات بسعة 4.0 أو 3.8 أو 3.5 لتر توين تيربو. حدّد المحرك أولاً ليتحقق فريق القوز من مواصفة الزيت وسعر الفلتر المناسب.",
    ],
    variants: [
      [
        "Y62 · 4.0 L V6",
        [
          "On a Y62, check the displacement on the registration card. Send the 4.0 L handbook entry, including the oil capacity with a filter change.",
          "راجع سعة محرك Y62 في الملكية. أرسل بيانات محرك 4.0 لتر من الدليل بما فيها كمية الزيت عند تغيير الفلتر.",
        ],
      ],
      [
        "Y62 · 5.6 L V8",
        [
          "For a 5.6 V8, include the trim and model year. If yours is a NISMO, mention it when requesting the oil and filter check.",
          "لمحرك 5.6 ثماني الأسطوانات، حدّد الفئة وسنة الموديل. إذا كانت السيارة نيسمو فاذكر ذلك عند طلب التحقق من الزيت والفلتر.",
        ],
      ],
      [
        "Y63 · 3.8 L V6",
        [
          "Choose this entry for the naturally aspirated 3.8. If the manual lists both V6 engines, use the column for the 3.8 when sharing the refill quantity.",
          "اختر هذا الخيار لمحرك 3.8 بتنفس طبيعي. إذا ذكر الدليل المحركين، استخدم عمود 3.8 عند إرسال كمية التعبئة.",
        ],
      ],
      [
        "Y63 · 3.5 L V6 twin turbo",
        [
          "For the twin turbo, send the full performance specification next to the SAE grade. A photo showing only the oil cap may leave this out.",
          "لمحرك التوين تيربو، أرسل مواصفة الأداء كاملة بجانب درجة SAE. صورة غطاء الزيت وحدها قد لا تُظهر هذه المعلومة.",
        ],
      ],
    ],
    question: [
      "Can I use my previous Patrol service invoice for a newer Patrol?",
      "هل أعتمد على فاتورة تغيير الزيت لسيارتي الباترول السابقة؟",
    ],
    answer: [
      "The old invoice can identify a product, but the engine may have changed across generations. Check the new car’s manual for viscosity, performance category and service refill with a filter. For a Safari or Super Safari, select Other and tell us the exact model.",
      "تساعد الفاتورة في معرفة اسم المنتج، لكن المحرك قد يختلف بين جيل وآخر. راجع دليل السيارة الحالية للزوجة وفئة الأداء وكمية التعبئة مع الفلتر. لباترول سفاري أو سوبر سفاري اختر «أخرى» واذكر الفئة بالتحديد.",
    ],
    sources: [
      [
        "Nissan Dubai · Patrol",
        "https://en.nissan-dubai.com/vehicles/new/allnewpatrol/specifications.html",
      ],
      [
        "Nissan Middle East · Patrol 2022",
        "https://www.nissan-me.com/experience-nissan/news-and-events/latestnews/Nissan-launches-2022-Patrol.html",
      ],
    ],
  },
  {
    slug: "toyota-land-cruiser",
    name: ["Toyota Land Cruiser", "تويوتا لاند كروزر"],
    intro: [
      "For a Land Cruiser 300, start with the powertrain. The petrol and hybrid versions can both say 3.5 L. Include that detail when you ask our Dubai workshop for an oil change.",
      "في لاند كروزر 300 ابدأ بتحديد نظام الدفع. قد تجد سعة 3.5 لتر في نسخة البنزين والنسخة الهجينة معاً. اذكر النسخة عند طلب تغيير الزيت من ورشة دبي.",
    ],
    variants: [
      [
        "LC300 · 4.0 L V6",
        [
          "If your registration shows 4.0 L, confirm the series as well. Tell us if it is a Prado so the workshop can look up the correct filter separately.",
          "إذا كانت السعة في الملكية 4.0 لتر، تأكد من السلسلة أيضاً. أخبرنا إن كانت برادو لنتحقق من الفلتر الخاص بها بشكل مستقل.",
        ],
      ],
      [
        "LC300 · 3.5 L V6 twin turbo",
        [
          "For the petrol twin turbo, share the oil specification table for your market. Include the service refill line with the filter and the model year.",
          "لنسخة البنزين توين تيربو، أرسل جدول مواصفات الزيت الخاص بسوق سيارتك مع سطر كمية التعبئة عند تغيير الفلتر وسنة الموديل.",
        ],
      ],
      [
        "LC300 · 3.5 L V6 twin turbo hybrid",
        [
          "Select the hybrid explicitly. The quote here covers engine oil, its filter and labour. Ask separately about any additional scheduled maintenance.",
          "اختر الهايبرد بوضوح. يشمل طلب التسعير هنا زيت المحرك وفلتره وأجرة التغيير. اطلب تسعير أعمال الصيانة الدورية الأخرى بشكل مستقل.",
        ],
      ],
    ],
    question: [
      "Which figure should I use if the Land Cruiser manual lists several oil capacities?",
      "أي كمية أختار إذا ذكر دليل اللاند كروزر أكثر من سعة للزيت؟",
    ],
    answer: [
      "For an oil and filter change, look for the drain and refill figure with filter for your engine. Dry fill and refill without a filter are different service conditions. If you have a 200 Series or a diesel import, choose Other and send the engine details.",
      "لتغيير الزيت والفلتر، ابحث عن كمية التفريغ وإعادة التعبئة مع الفلتر لمحركك. التعبئة الجافة والتعبئة دون تغيير الفلتر حالتان مختلفتان. لسلسلة 200 أو سيارة ديزل مستوردة اختر «أخرى» وأرسل بيانات المحرك.",
    ],
    sources: [
      [
        "Toyota UAE · Land Cruiser",
        "https://www.toyota.ae/en/new-cars/land-cruiser/",
      ],
      [
        "Toyota UAE · Hybrid",
        "https://www.toyota.ae/en/new-cars/land-cruiser-hybrid/",
      ],
      [
        "Toyota UAE · Engine oil",
        "https://www.toyota.ae/en/news/maintenance/which-engine-oil-is-best-for-my-car-in-uae/",
      ],
    ],
  },
  {
    slug: "lexus-lx",
    name: ["Lexus LX", "لكزس LX"],
    intro: [
      "LX 570, LX 600 and LX 700h use different powertrains. Choose the badge on your car and confirm the market so we can check the manual that applies to your Lexus.",
      "تختلف منظومة الدفع في LX 570 وLX 600 وLX 700h. اختر الفئة المدوّنة على السيارة وحدّد سوقها لنراجع دليل لكزس المناسب.",
    ],
    variants: [
      [
        "LX 570 · 5.7 L V8",
        [
          "For the 5.7 V8, specify GCC or import and the model year. A service record for another market only helps if the required approvals match your manual.",
          "لمحرك 5.7 ثماني الأسطوانات، اذكر سنة الموديل وهل السيارة خليجية أم وارد. قارن اعتمادات أي زيت مذكور في سجل صيانة من سوق آخر بدليل سيارتك.",
        ],
      ],
      [
        "LX 600 · 3.5 L V6 twin turbo",
        [
          "The 600 badge identifies the model. Use the 3.5 L twin turbo entry in your handbook and share the performance category alongside the viscosity.",
          "الرقم 600 هو اسم الفئة. ابحث في الدليل عن محرك 3.5 لتر توين تيربو وأرسل فئة الأداء مع اللزوجة.",
        ],
      ],
      [
        "LX 700h · 3.5 L V6 twin turbo hybrid",
        [
          "Include the h in your request to identify the hybrid. Ask for the engine oil filter reference and the refill quantity for that precise variant.",
          "أضف حرف h إلى الطلب لتحديد النسخة الهجينة. اطلب رقم فلتر زيت المحرك وكمية التعبئة المطابقين لهذه الفئة.",
        ],
      ],
    ],
    question: [
      "My LX is imported. Can the Dubai workshop quote from the badge alone?",
      "سيارتي لكزس LX وارد. هل تكفي تسمية الفئة للحصول على السعر في دبي؟",
    ],
    answer: [
      "Send the year, original market and an image of the engine oil section of your manual. Keep personal details out of the photo. Ask the team to list the exact oil, litres, filter and labour before you agree on the total.",
      "أرسل السنة وسوق السيارة الأصلي وصورة قسم زيت المحرك من الدليل، مع إخفاء البيانات الشخصية. اطلب تفاصيل نوع الزيت وعدد اللترات والفلتر وأجرة العمل قبل الاتفاق على المبلغ.",
    ],
    sources: [
      ["Lexus · LX 570 (US)", "https://pressroom.lexus.com/2021-lexus-lx-570/"],
      ["Lexus UAE · LX 600", "https://www.lexus.ae/en/pre-owned/lx600/"],
      ["Lexus UAE · LX 700h", "https://www.lexus.ae/en/new-cars/lx700h/3.5l"],
      ["Lexus UAE · Manuals", "https://www.lexus.ae/en/owners/owners-manual/"],
    ],
  },
];
export const gradePath = (grade: string) =>
  "grade/" + grade.toLowerCase() + "/";
export const vehiclePath = (slug: string) => "vehicle/" + slug + "/";
