// Single source for both locales. Blank prices require confirmation.
export function createMenu(ar = false) {
  const state = {
    ar,
    tab: 0,
    vehicle: 0,
    size: 0,
    buy: false,
    zone: 0,
    area: "",
    tyres: 4,
    cart: [],
    model: "",
    year: "",
    note: "",
  };
  const s = state;
  const T = (en, ar) => (s.ar ? ar : en);
  const escapeHTML = (t) =>
    String(t).replace(
      /[&<>"']/g,
      (x) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[x],
    );
  const money = (n) =>
    n === null
      ? T("On request", "حسب الطلب")
      : n === 0
        ? T("Included", "مشمول")
        : T("AED " + n, n + " د.إ");
  const tabs = () => [
    T("Tyres & wheels", "الإطارات والجنوط"),
    T("Mobile fitting", "التركيب المتنقل"),
    T("Oil & servicing", "الزيت والصيانة"),
    T("Battery & A/C", "البطارية والمكيّف"),
    T("Repairs & diagnostics", "الإصلاح والفحص"),
  ];
  const vehicles = () => [
    T("Sedan", "صالون"),
    T("SUV / 4×4", "SUV / دفع رباعي"),
    T("Performance", "رياضية أو خاصة"),
  ];
  const sizes = () => [
    T("14–17 inches", "14 إلى 17 إنش"),
    T("18–22 inches", "18 إلى 22 إنش"),
    T("23″+ / Run-flat", "23 إنش فأكبر أو رن فلات"),
    T("Mixed or unsure", "مقاسان أو غير متأكد"),
  ];
  const zones = () => [
    T("Al Quoz 1", "القوز 1"),
    T("Central Dubai", "وسط دبي"),
    T("Outer Dubai", "أطراف دبي"),
    T("Confirm my area", "تأكيد المنطقة"),
  ];
  function rates() {
    const v = s.vehicle,
      z = s.size,
      b = s.buy;
    const V = (...x) => x[v],
      W = (...x) => x[z] ?? null;
    const align = V(139, 179, 249),
      unit = W(30, 40, 55),
      set = W(110, 150, 199);
    const pack = !b && v === z && v < 2 ? [219, 269][v] : null;
    return { align, unit, set, pack };
  }
  function services() {
    const v = s.vehicle,
      z = s.size,
      b = s.buy;
    const V = (...x) => x[v],
      W = (...x) => x[z] ?? null;
    const { align, unit, set, pack } = rates();
    const rows = [];
    let tab = 0;
    const row = (id, en, ar, price, helpEn, helpAr, opts = {}) =>
      rows.push({
        id,
        tab,
        name: T(en, ar),
        price,
        info: T(helpEn, helpAr),
        ...opts,
      });
    const from = { from: true },
      lab = { lab: true },
      startLab = { lab: true, from: true };
    if (pack !== null)
      row(
        "combo",
        "Alignment + balancing",
        "ضبط الزوايا والترصيص",
        pack,
        "Balancing for all four wheels, a pressure check and alignment where adjustable. Compare readings before and after.",
        "نرصّص العجلات الأربع ونفحص ضغط الإطارات ونضبط الزوايا القابلة للتعديل. نعرض لك القراءات قبل الضبط وبعده.",
        { save: align + set - pack, unit: T("Per car", "للسيارة") },
      );
    if (b)
      row(
        "ours",
        "Fitting & balancing with new tyres",
        "تركيب وترصيص الإطارات الجديدة",
        0,
        "Included at Al Quoz 1 with tyres bought from us. Standard valves on eligible sets of four. Tyres priced separately.",
        "التركيب والترصيص في فرع القوز 1 مشمولان عند شراء الإطارات منّا. البلوف العادية مشمولة مع الأطقم المؤهلة من أربعة إطارات. سعر الإطارات منفصل.",
        { extra: true },
      );
    row(
      "align",
      "Four-wheel alignment",
      "ضبط زوايا العجلات الأربع",
      align,
      "Measurements before and after, steering centring and available adjustments. Repairs and calibration are separate.",
      "قياس قبل الضبط وبعده، وتوسيط المقود وضبط الزوايا المتاحة. الإصلاح والمعايرة لهما تسعير منفصل.",
      { unit: T("Per car", "للسيارة") },
    );
    if (!b) {
      row(
        "balance",
        "Wheel balancing",
        "ترصيص الإطارات",
        unit,
        "Includes weights and a final balance check. Choose 1–4 wheels.",
        "يشمل الأوزان وإعادة الفحص بعد الترصيص. اختر من عجلة واحدة إلى أربع.",
        { four: set, unit: T("Per wheel", "للعجلة"), qty: 4 },
      );
      row(
        "fit",
        "Fit & balance your own tyres",
        "تركيب وترصيص إطارات من عندك",
        W(60, 80, 110),
        "For tyres you supply. Includes removal, fitting and balancing. Valves and sensor parts are separate.",
        "للإطارات اللي تجيبها وياك. يشمل الفك والتركيب والترصيص. البلوف وقطع الحسّاس منفصلة.",
        { four: W(220, 300, 420), qty: 4, unit: T("Per tyre", "للإطار") },
      );
    }
    row(
      "rotation",
      "Tyre rotation",
      "تدوير الإطارات",
      z === 3 ? null : 69,
      "Four wheels, if the tyre sizes and tread direction allow it.",
      "للعجلات الأربع إذا كانت المقاسات واتجاه النقشة تسمح بالتدوير.",
      { unit: T("Per car", "للسيارة") },
    );
    row(
      "puncture",
      "Puncture repair",
      "إصلاح البنشر",
      W(49, 79, null),
      "Per puncture, after checking the tyre can be repaired.",
      "للبنشر الواحد بعد التأكد من إمكانية إصلاح الإطار.",
      from,
    );
    row(
      "pressure",
      "Tyre pressure check",
      "فحص ضغط الإطارات",
      0,
      "Complimentary at our workshop.",
      "مجاناً داخل الفرع.",
    );
    row(
      "nitro",
      "Nitrogen fill",
      "تعبئة نيتروجين",
      15,
      "Optional nitrogen fill.",
      "خدمة اختيارية.",
      { qty: 4, four: 50, unit: T("Per wheel", "للعجلة") },
    );
    if (!b)
      row(
        "valve",
        "Standard valve replacement",
        "تبديل بلف عادي",
        20,
        "One standard rubber valve. Excludes TPMS.",
        "لبلف مطاطي عادي واحد. لا يشمل حسّاس الضغط.",
        { qty: 1, unit: T("Per valve", "للبلف") },
      );
    row(
      "tpms",
      "Tyre pressure sensor check",
      "فحص حسّاس ضغط الإطارات",
      69,
      "Check the TPMS warning. Ask for a separate quote for sensors or programming.",
      "نفحص تنبيه الضغط. سعر الحسّاسات والبرمجة يُحدّد بشكل منفصل.",
    );
    row(
      "sensor",
      "TPMS sensor replacement",
      "تبديل حسّاس ضغط الإطار",
      null,
      "We confirm the sensor type, fitting and programming for your car.",
      "نتأكد من نوع الحسّاس وتكلفة التركيب والبرمجة حسب سيارتك.",
    );
    row(
      "rim",
      "Rim repair assessment",
      "تقييم إصلاح الجنط",
      null,
      "Send the wheel size and a photo of the damage for review.",
      "أرسل مقاس الجنط وصورة الضرر عشان نراجع إمكانية الإصلاح.",
    );
    tab = 1;
    row(
      "van",
      "Mobile tyre fitting",
      "تركيب الإطارات في موقعك",
      [99, 149, 199, null][s.zone],
      "One call-out for the visit. Tyres, fitting and any on-site balancing are confirmed separately before dispatch.",
      "رسوم انتقال واحدة للزيارة. نؤكد لك سعر الإطارات والتركيب وإمكانية الترصيص وتكلفته قبل إرسال السيارة.",
      {
        unit: T("Call-out only", "الانتقال فقط"),
        extra: true,
        from: s.zone === 2,
      },
    );
    tab = 2;
    row(
      "oil",
      "Oil & filter change",
      "تغيير الزيت والفلتر",
      V(65, 85, 125),
      "Labour only. We quote the correct oil grade, litres and filter for your engine separately.",
      "أجرة التغيير فقط. نحدد الزيت المناسب للمحرك والكمية وسعر الفلتر بشكل منفصل.",
      { lab: true, from: v === 2 },
    );
    row(
      "minor",
      "Minor service",
      "الصيانة الدورية الصغرى",
      null,
      "Oil and filter change with basic checks. Share your mileage and last service for a complete quote.",
      "تغيير الزيت والفلتر مع الفحوص الأساسية. عطنا قراءة العداد وتاريخ آخر صيانة عشان نحدد السعر الكامل.",
    );
    row(
      "major",
      "Major service",
      "الصيانة الدورية الكبرى",
      V(349, 349, 499),
      "Work follows the service schedule for your model. Parts, filters and fluids are separate.",
      "حسب جدول صيانة سيارتك. القطع والفلاتر والسوائل تُحسب بشكل منفصل.",
      startLab,
    );
    row(
      "gearOil",
      "Gearbox oil change",
      "تغيير زيت الجير",
      350,
      "Oil, filter and other parts are separate. We check the gearbox type first.",
      "نتأكد أولاً من نوع الجير. الزيت والفلتر والقطع تُحسب بشكل منفصل.",
      startLab,
    );
    tab = 3;
    row(
      "batteryCheck",
      "Battery test",
      "فحص البطارية",
      0,
      "Initial test at the workshop.",
      "فحص أولي مجاني في الفرع.",
    );
    row(
      "battery",
      "Supply & fit a battery",
      "توريد وتركيب بطارية",
      null,
      "Standard fitting is included with our batteries. Send the battery label and car model to check capacity, price and any coding.",
      "التركيب العادي مشمول مع بطارياتنا. أرسل صورة ملصق البطارية وموديل السيارة لتأكيد السعة والسعر وأي برمجة مطلوبة.",
    );
    row(
      "battFit",
      "Fit your own battery",
      "تركيب بطارية من عندك",
      60,
      "For a standard replacement without coding. Battery supplied by you.",
      "تركيب بطاريتك العادية إذا ما كانت تحتاج برمجة.",
      lab,
    );
    row(
      "battCode",
      "Fit your own battery requiring coding",
      "تركيب بطارية من عندك تحتاج برمجة",
      99,
      "Fitting only for a battery you supply. Coding is quoted separately.",
      "أجرة تركيب البطارية اللي تجيبها فقط. البرمجة بسعر منفصل.",
      startLab,
    );
    row(
      "acCheck",
      "A/C performance check",
      "فحص أداء المكيّف",
      99,
      "Cooling and pressure check. Gas and repairs are separate.",
      "فحص التبريد والضغط. الغاز والإصلاح منفصلان.",
    );
    row(
      "acLeak",
      "A/C leak detection",
      "كشف تسرّب المكيّف",
      199,
      "Locate a suspected leak. Repairs quoted after diagnosis.",
      "لتحديد مكان التسرّب. نحدّد تكلفة الإصلاح بعد الفحص.",
      from,
    );
    row(
      "r134",
      "A/C recharge · R134a",
      "شحن مكيّف R134a",
      199,
      "Includes gas and labour. Confirm the refrigerant type and quantity first. Leak repairs are extra.",
      "يشمل الغاز وأجرة الشحن. نراجع النوع والكمية أولاً. إصلاح التسرّب منفصل.",
      from,
    );
    row(
      "r1234",
      "A/C recharge · R1234yf",
      "شحن مكيّف R1234yf",
      549,
      "Includes gas and labour, subject to the required quantity and equipment. Repairs are separate.",
      "يشمل الغاز وأجرة الشحن حسب الكمية وتوفّر المعدات. الإصلاح منفصل.",
      from,
    );
    tab = 4;
    row(
      "pads",
      "Brake pads",
      "تبديل فحمات الفرامل",
      149,
      "Front or rear axle. Pads and sensors are separate.",
      "للعجلتين الأماميتين أو الخلفيتين. الفحمات والحسّاسات منفصلة.",
      { ...lab, unit: T("Per axle", "للمحور") },
    );
    row(
      "discs",
      "Brake pads & discs",
      "تبديل الفحمات والهوبات",
      239,
      "Front or rear axle. Parts are separate.",
      "للعجلتين الأماميتين أو الخلفيتين. القطع منفصلة.",
      { ...startLab, unit: T("Per axle", "للمحور") },
    );
    row(
      "scan",
      "Computer scan",
      "فحص كمبيوتر",
      99,
      "Read and explain fault codes. Further testing needs your approval.",
      "قراءة رموز الأعطال وشرحها. أي فحص إضافي بموافقتك.",
    );
    row(
      "deep",
      "Advanced diagnostics",
      "تشخيص متقدّم",
      199,
      "Targeted testing for a reported fault. We confirm the scope first.",
      "فحص موجّه للعطل اللي لاحظته. نحدد نطاق العمل معك قبل البدء.",
      from,
    );
    row(
      "susp",
      "Suspension & shock inspection",
      "فحص التعليق والمساعدات",
      99,
      "Inspection only. Parts, repairs and alignment are separate.",
      "الفحص فقط. القطع والإصلاح وضبط الزوايا منفصلة.",
    );
    row(
      "engine",
      "Engine repair",
      "إصلاح المحرك",
      null,
      "We agree any diagnostic charge first, then quote labour and parts for the fault.",
      "نتفق معك على أجرة التشخيص أولاً، ثم نوضّح سعر القطع وأجرة الإصلاح.",
    );
    row(
      "gear",
      "Gearbox repair",
      "إصلاح الجير",
      null,
      "Share the model, year and symptoms. No dismantling without approval.",
      "عطنا موديل السيارة وسنة الصنع والأعراض. ما نفك الجير بدون موافقتك.",
    );
    row(
      "electrical",
      "Electrical repairs",
      "إصلاح كهرباء السيارة",
      null,
      "We quote the repair after tracing the fault and confirming the parts.",
      "نعطيك السعر بعد تحديد العطل والقطع المطلوبة.",
    );
    row(
      "shocks",
      "Suspension & shock repair",
      "إصلاح التعليق والمساعدات",
      null,
      "The quote depends on the axle, parts and work needed.",
      "حسب المحور والقطع المطلوبة وأجرة العمل.",
    );
    row(
      "acRepair",
      "A/C repair",
      "تصليح المكيّف",
      null,
      "Compressor, condenser and leak repairs are quoted after inspection.",
      "سعر إصلاح الكمبروسر والمكثّف والتسريب يتحدّد بعد الفحص.",
    );
    return rows;
  }
  const groups = [
    ["balance", "fit"],
    ["oil", "minor", "major"],
    ["battFit", "battCode", "battery"],
    ["pads", "discs"],
    ["scan", "deep"],
    ["r134", "r1234"],
  ];
  function sync() {
    const current = services();
    s.cart = s.cart.filter((a) => current.some((x) => x.id === a.id));
  }
  function has(id) {
    return s.cart.find((a) => a.id === id);
  }
  function amount(row, q) {
    return row.price === null
      ? null
      : q === 4 && row.four != null
        ? row.four
        : row.price * q;
  }
  function bundle() {
    return has("align") && has("balance")?.q === 4 && rates().pack !== null;
  }
  function remove(id) {
    s.cart = s.cart.filter((a) =>
      id === "combo" ? !["align", "balance"].includes(a.id) : a.id !== id,
    );
  }
  function add(id) {
    const row = services().find((a) => a.id === id);
    if (!row) return;
    if (id === "combo") {
      remove("fit");
      remove("balance");
      remove("align");
      s.cart.push({ id: "align", q: 1 }, { id: "balance", q: 4 });
      return;
    }
    if (has(id)) return;
    const g = groups.find((g) => g.includes(id));
    if (g) g.forEach(remove);
    s.cart.push({ id, q: row.qty || 1 });
  }
  function summary() {
    const rows = services(),
      deal = bundle();
    const items = s.cart
      .map((a) => ({ ...rows.find((b) => a.id === b.id), q: a.q }))
      .filter((a) => a.name && (!deal || !["align", "balance"].includes(a.id)));
    if (deal) items.unshift({ ...rows.find((a) => a.id === "combo"), q: 1 });
    const hasValue = items.some((a) => a.price !== null),
      partial = items.some((a) => a.extra || a.lab || a.price === null),
      starts = items.some((a) => a.from && a.price !== null);
    const n = items.reduce((total, a) => total + (amount(a, a.q) ?? 0), 0);
    return { items, n, partial, starts, hasValue };
  }

  return {
    state,
    T,
    escapeHTML,
    money,
    tabs,
    vehicles,
    sizes,
    zones,
    rates,
    services,
    sync,
    has,
    amount,
    bundle,
    remove,
    add,
    summary,
  };
}
