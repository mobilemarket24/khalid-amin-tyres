import { pathForPage, sharjahPaths, sharjahSearch } from "./search.mjs";

// Paired proposals based on the corresponding public Sharjah service pages.
// The model can assemble new copy from these approved bilingual phrases.
// Keep numbers and claims inside their original phrases in both languages.
const copy = (title, question, detail, cta) => ({
  title, question, description: question + " " + detail, cta,
});
const drafts = {
  "/wheel-alignment-sharjah/": {
    prepare: {
      en: copy("Wheel Alignment in Sharjah | Car Pulling to One Side?",
        "Does your car pull to one side?", "Tell our Industrial Area 4 workshop your car model, year and which tyre edge wears faster.", "Ask about an alignment check"),
      ar: copy("ميزان أرضي في الشارقة | هل تسحب السيارة إلى جهة واحدة؟",
        "هل تنحرف سيارتك إلى جهة واحدة؟", "أرسل نوع السيارة وسنة الصنع ووضح أي طرف من الإطار يتآكل أسرع لفريق الصناعية ٤.", "استفسر عن فحص الزوايا"),
    },
    confirm: {
      en: copy("Wheel Alignment Quote in Sharjah | Industrial Area 4",
        "Does the inspection include adjustments?", "Send your make, model and year to check the scope of the quote and the next workshop slot.", "Request an alignment quote"),
      ar: copy("تكلفة ضبط زوايا العجلات في الشارقة | الصناعية ٤",
        "هل يشمل الفحص تعديل الزوايا؟", "أرسل نوع السيارة وموديلها وسنة الصنع لمعرفة ما يشمله العرض وأقرب موعد في الورشة.", "اطلب عرض سعر لضبط الزوايا"),
    },
  },
  "/wheel-balancing-sharjah/": {
    prepare: {
      en: copy("Wheel Balancing in Sharjah | Steering Wheel Vibration",
        "Do you feel vibration in the steering wheel or seat?", "Tell our Sharjah workshop when it started and whether you recently changed tyres.", "Request a vibration check"),
      ar: copy("ترصيص إطارات في الشارقة | رجّة المقود",
        "هل تشعر برجّة في المقود أو المقعد؟", "أخبر فريق الشارقة متى بدأت الرجّة وما إذا بدّلت الإطارات مؤخراً.", "اطلب فحص الرجّة"),
    },
    confirm: {
      en: copy("Wheel Balancing Quote in Sharjah | Industrial Area 4",
        "Need a wheel balancing quote?", "Share the rim diameter and mention any recent puncture repair. Ask about the next workshop slot.", "Ask for a balancing quote"),
      ar: copy("تكلفة ترصيص الإطارات في الشارقة | الصناعية ٤",
        "تحتاج عرض سعر للترصيص؟", "أرسل مقاس الجنط واذكر أي إصلاح حديث لثقب في الإطار، واستفسر عن أقرب موعد للورشة.", "اطلب عرض سعر للترصيص"),
    },
  },
  "/mobile-tyre-fitting-sharjah/": {
    prepare: {
      en: copy("Mobile Tyre Fitting in Sharjah | Check Your Area",
        "Can the van reach your location?", "Share your neighbourhood, tyre size and quantity so the Sharjah team can check access and availability.", "Check mobile coverage"),
      ar: copy("تركيب إطارات متنقل في الشارقة | تحقق من تغطية منطقتك",
        "هل تصل سيارة الخدمة إلى موقعك؟", "أرسل اسم المنطقة ومقاس الإطار والعدد ليتحقق فريق الشارقة من إمكانية الوصول والتوفر.", "استفسر عن تغطية منطقتك"),
    },
    confirm: {
      en: copy("Mobile Tyre Fitting in Sharjah | Request a Visit Quote",
        "What does a mobile visit cost?", "Send the tyre size, quantity and area. Confirm the total including any visit fee and agree a time before booking.", "Request a mobile fitting quote"),
      ar: copy("تركيب إطارات في موقعك بالشارقة | تكلفة الزيارة",
        "كم تبلغ تكلفة الزيارة؟", "أرسل المقاس والعدد والمنطقة وتأكد من الإجمالي شاملاً أي رسوم للزيارة واتفق على الوقت قبل الحجز.", "اطلب عرض سعر للتركيب المتنقل"),
    },
  },
  "/tyres-sharjah/": {
    prepare: {
      en: copy("Tyres in Sharjah | Compare Models by Size",
        "Which tyres match your size?", "Read the width, profile and rim diameter on the sidewall. Compare models and ask our Sharjah team to check suitability.", "Find tyres by size"),
      ar: copy("إطارات في الشارقة | قارن الموديلات حسب المقاس",
        "ما الإطارات المتاحة بمقاسك؟", "اقرأ العرض والنسبة وقطر الجنط على جانب الإطار. قارن الموديلات واطلب من فريق الشارقة التأكد من الملاءمة.", "ابحث حسب المقاس"),
    },
    confirm: {
      en: copy("Tyre Prices in Sharjah | Fitting in Industrial Area 4",
        "Replacing one tyre or a full set?", "Compare models by size and ask the Sharjah branch to confirm stock, fitting and balancing for your choice.", "Request a tyre quote"),
      ar: copy("أسعار الإطارات في الشارقة | تركيب في الصناعية ٤",
        "تحتاج إطاراً واحداً أم طقماً كاملاً؟", "قارن الموديلات حسب المقاس واطلب من فرع الشارقة تأكيد التوفر وتفاصيل التركيب والترصيص.", "اطلب عرض سعر للإطارات"),
    },
  },
  "/tyres-sharjah/nissan-patrol/": {
    prepare: {
      en: copy("Nissan Patrol Tyres in Sharjah | Y62 and Y63 Sizes",
        "Which size fits your Patrol?", "Check the driver’s door label and compare your year and trim. Ask Sharjah to verify load and speed ratings.", "Check my Patrol size"),
      ar: copy("إطارات نيسان باترول في الشارقة | مقاسات Y62 وY63",
        "ما المقاس المناسب للباترول؟", "راجع ملصق باب السائق وقارن سنة الصنع والفئة. اطلب من فرع الشارقة التحقق من رمزي الحمولة والسرعة.", "تحقق من مقاس الباترول"),
    },
    confirm: {
      en: copy("Nissan Patrol Tyre Prices in Sharjah | Compare Sets",
        "Comparing Patrol tyre sets?", "Check the size on the door label. Compare production years and ask Sharjah to confirm quantity and the fitted total.", "Ask about a Patrol tyre set"),
      ar: copy("أسعار إطارات نيسان باترول في الشارقة | قارن الأطقم",
        "تقارن بين أطقم إطارات الباترول؟", "راجع المقاس على ملصق الباب وقارن سنوات الإنتاج. اطلب من فرع الشارقة تأكيد العدد والإجمالي مع التركيب.", "استفسر عن طقم للباترول"),
    },
  },
  "/rims-sharjah/": {
    prepare: {
      en: copy("Alloy Wheels in Sharjah | Check Rim Fitment",
        "Will these rims fit your car?", "Compare diameter and bolt pattern. Send the model, year and trim to the Sharjah team for a fitment check.", "Request a rim fitment check"),
      ar: copy("جنوط ألمنيوم في الشارقة | تحقق من ملاءمة الجنط",
        "هل تناسب الجنوط سيارتك؟", "قارن القطر وتوزيع البراغي وأرسل الموديل وسنة الصنع والفئة لفريق الشارقة للتحقق من الملاءمة.", "اطلب التحقق من ملاءمة الجنوط"),
    },
    confirm: {
      en: copy("Car Rim Prices in Sharjah | Compare Sets of Four",
        "Looking for a set of four rims?", "Compare finishes and diameters, then ask our Industrial Area 4 branch to check availability and fitment.", "Ask about a four-rim set"),
      ar: copy("أسعار الجنوط في الشارقة | أسعار الطقم الكامل",
        "تبحث عن طقم من أربعة جنوط؟", "قارن الألوان والمقاسات ثم اطلب من فرع الصناعية ٤ التحقق من التوفر وملاءمة الجنوط لسيارتك.", "استفسر عن طقم جنوط"),
    },
  },
};

function fieldsOnly(value, keys) {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).every(key => keys.includes(key));
}
function day(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
    ? date.valueOf() / 86400000 : NaN;
}
function validate(input) {
  const invalid = () => { throw new TypeError("Invalid input"); };
  if (!fieldsOnly(input, ["report", "target", "from", "to"])) invalid();
  const { report, target, from, to } = input;
  const span = day(to) - day(from);
  if (!(span >= 0 && span < 366) || (target !== undefined && !sharjahPaths.includes(target))) invalid();
  if (!fieldsOnly(report, ["data", "total_rows"]) || !Array.isArray(report.data) ||
      !report.data.length || report.data.length > sharjahPaths.length ||
      report.data.length !== report.total_rows) invalid();
  for (const row of report.data) {
    if (!fieldsOnly(row, ["page", "country", "search_type", "clicks", "impressions", "position"]) ||
        row.country !== "United Arab Emirates" || row.search_type !== "web" ||
        !pathForPage(row.page) || !Number.isFinite(row.impressions) || row.impressions > 1e9 ||
        !Number.isFinite(row.position) || row.position > 1e4) invalid();
  }
  // Reuse CLI grouping, duplicate and metric checks. Never echo invalid data.
  try { return sharjahSearch(report); } catch { invalid(); }
}

const tests = {
  title: "Test only the title and compare UAE Web clicks and impressions over equal periods.",
  description: "Test only the description and review the displayed snippet and UAE Web click-through rate.",
  cta: "Test only the call to action. Measure submitted enquiries per landing session separately from button clicks.",
  baseline: "Check the page in Search Console and collect a baseline before testing the draft.",
};

const serviceTitles = {
  "/wheel-alignment-sharjah/": [/\bWheel Alignment\b/, /ميزان أرضي|ضبط زوايا/],
  "/wheel-balancing-sharjah/": [/\bWheel Balancing\b/, /ترصيص/],
  "/mobile-tyre-fitting-sharjah/": [/\bMobile Tyre Fitting\b/, /تركيب إطارات (متنقل|في موقعك)/],
  "/tyres-sharjah/": [/\bTyres?\b/, /إطارات/],
  "/tyres-sharjah/nissan-patrol/": [/\bNissan Patrol Tyres?\b/, /إطارات نيسان باترول/],
  "/rims-sharjah/": [/\b(Alloy Wheels|Car Rim)\b/, /جنوط/],
};
const fields = ["focus", "angle", "enTitle", "enDescription", "arTitle", "arDescription"];
const instructions = [
  "Draft paired Sharjah SEO copy. Choose one review focus and angle. Prepare helps buyers share details. Confirm checks terms.",
  "UAE Web figures show only exposure and clicks. Null is a missing row. Do not infer indexing or sales.",
  "Use only supplied phrases verbatim and mirror every choice between English and Arabic.",
  "Compose each title (20–65 characters) using the part before ' | ' from either title, then ' | ' and the part after it from either title or the chosen CTA.",
  "Compose each description (80–160 characters) from either question, one space and the full text after the question in the chosen angle's description.",
  "Choose combinations that answer the question. Do not add claims, prices, numbers, offers, instructions, contacts, markup or guarantees.",
].join(" ");

// A word list alone would let a rewrite change a request to check stock into a
// promise. Match whole bilingual phrases, including punctuation and unit context.
function checkedCopy(choice, route, options, focuses) {
  if (!fieldsOnly(choice, fields) || !fields.every(key => typeof choice[key] === "string") ||
      !focuses.includes(choice.focus) || !Object.hasOwn(options, choice.angle)) return null;
  const { enTitle, arTitle, enDescription, arDescription } = choice;
  const [enService, arService] = serviceTitles[route];
  if ([enTitle, arTitle].some(t => t.length < 20 || t.length > 65) ||
      [enDescription, arDescription].some(d => d.length < 80 || d.length > 160) ||
      !/\bSharjah\b/.test(enTitle) || !/الشارقة/.test(arTitle) ||
      !enService.test(enTitle) || !arService.test(arTitle)) return null;

  const selected = options[choice.angle];
  const variants = Object.values(options);
  const samePair = (en, ar, build) => en === build("en") && ar === build("ar");
  const approvedTitle = variants.some(head => {
    const prefix = lang => head[lang].title.split(" | ")[0] + " | ";
    return samePair(enTitle, arTitle, lang => prefix(lang) + selected[lang].cta) ||
      variants.some(tail => samePair(enTitle, arTitle, lang => prefix(lang) + tail[lang].title.split(" | ")[1]));
  });
  if (!approvedTitle) return null;
  const lead = variants.find(source => samePair(enDescription, arDescription, lang =>
    source[lang].question + selected[lang].description.slice(selected[lang].question.length)));
  if (!lead) return null;
  return {
    en: { title: enTitle, description: enDescription, question: lead.en.question, cta: selected.en.cta },
    ar: { title: arTitle, description: arDescription, question: lead.ar.question, cta: selected.ar.cta },
  };
}

export async function seoDraft(input, ask) {
  const { rows, missing, pageTotals, review } = validate(input);
  const target = input.target ?? review[0] ?? rows[0].path;
  const page = rows.find(row => row.path === target);
  const route = target.replace(/^\/ar\//, "/");
  const options = drafts[route];
  const focuses = page?.impressions ? ["title", "description", "cta"] : ["baseline"];
  const angles = ["prepare", "confirm"];
  let mode = "local";
  let focus = page?.clicks ? "cta" : focuses[0];
  let angle = page?.clicks ? "confirm" : "prepare";
  let proposal;
  if (typeof ask === "function") {
    try {
      const choice = await ask({
        name: "sharjah_seo",
        instructions,
        input: JSON.stringify({ target, metrics: page ?? null, options }),
        schema: {
          type: "object", additionalProperties: false, required: [...fields],
          properties: {
            focus: { type: "string", enum: [...focuses] },
            angle: { type: "string", enum: [...angles] },
            enTitle: { type: "string" }, enDescription: { type: "string" },
            arTitle: { type: "string" }, arDescription: { type: "string" },
          },
        },
      });
      proposal = checkedCopy(choice, route, options, focuses);
      if (proposal) {
        ({ focus, angle } = choice);
        mode = "model";
      }
    } catch {
      // Keep the deterministic review draft if the provider is unavailable.
    }
  }
  const evidence = page
    ? `This page recorded ${page.impressions} impression${page.impressions === 1 ? "" : "s"} and ${page.clicks} click${page.clicks === 1 ? "" : "s"} in UAE Web search.`
    : "No page row was returned. Indexing status is unknown.";
  const { en, ar } = proposal ?? options[angle];
  return {
    mode, target, focus, angle, reviewRequired: true,
    action: `Human review required. ${evidence} ${tests[focus]}`,
    en: { ...en }, ar: { ...ar }, pageTotals, rows, missing,
  };
}
