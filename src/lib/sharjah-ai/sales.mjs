// Model input is built exclusively from these cue names. No customer text,
// numbers, neighbourhoods, identifiers or model-generated wording cross over.
const cues = {
  tyre: /\b(?:tyres?|tires?)\b|اطار|تواير|تاير|كفرات/,
  rim: /\brims?\b|\balloy wheels?\b|جنط|جنوط|رنق|رنقات/,
  vehicle: /\b(?:patrol|prado|land cruiser|camry|x5|lexus|mercedes)\b|باترول|برادو|كروزر|كامري|لكزس|مرسيدس/,
  alignment: /\balignment\b|ميزان|وزنية|ضبط الزوايا/,
  balancing: /\bbalanc(?:e|ing)\b|ترصيص|موازنة/,
  fitting: /\b(?:fitting|fitted|installation|install)\b|تركيب/,
  mobile: /\b(?:mobile fitting|mobile tyre|mobile tire|at home|my location|on[ -]site fitting|home fitting)\b|متنقل|في البيت|عند البيت|عند المنزل/,
  in_store: /\b(?:in[ -]store|at (?:the |your )?(?:shop|store|branch|workshop))\b|في الفرع|عندكم في المحل/,
  service: /\b(?:which services|what services|service details|services offered)\b|خدماتكم|ما هي الخدمات/,
  appointment: /\b(?:appointment|book|booking|schedule|reserve|slot)\b|موعد|حجز/,
  hours: /\b(?:opening|open|hours|closing|close|timings)\b|الدوام|اوقات العمل|مفتوح|تفتح|تسكر|تغلق/,
  location: /\b(?:where are you|where is your|shop location|branch location|address|directions|map)\b|موقعكم|عنوان|وين الفرع|لوكيشن/,
};
const schema = {
  type: "object", additionalProperties: false, required: ["intent"],
  properties: { intent: { type: "string", enum: ["tyre", "rim", "service", "appointment", "hours", "location", "unknown"] } },
};
const instructions = "Classify only the supplied enquiry signals. Prefer the explicit request over vehicle context. Fitting, alignment and balancing are services. Tyres with a quantity and fitting are a tyre enquiry. Use unknown if unclear.";

// Escalation always happens before a provider call. Only fixed staff actions are returned.
const noContact = [
  /\b(?:stop|unsubscribe|opt[ -]?(?:me )?out|take me off|remove (?:me|my number)|no more|no (?:messages|calls|texts|offers|promotions|ads|marketing))\b/,
  /\b(?:do not|don['’]?t|never) (?:call|contact|message|send|text|whatsapp|want (?:\w+ ){0,4}(?:offers|messages|promotions|calls|texts|ads|marketing))\b/,
  /لا\s*(?:تراسل|ترسل|تتصل|تكلمني|تواصل|تتواصل|تدق|تبعث|تطرش)|الغاء|ايقاف|(?:احذف|شيل|امسح)(?:وا)? (?:رقمي|اسمي)|شيلوني/,
  /(?:ما\s*(?:ا?بغ?[ياى]|اريد|بدي)|لا اريد|وقف(?:وا)?|مب حاب).{0,32}(?:رسا[يئ]ل|عروض|اعلان|اتصال|تواصل|واتس|تراسل|تطرش)/,
];
const guards = [
  ["other_branch", "Check which branch should handle this enquiry.", /\b(?:dubai|dxb|al[ -]?(?:quoz|qouz|ain)|abu dhabi|ajman|fujairah|ras al khaimah|umm al quwain|(?:other|another) (?:branch|store))\b|دبي|القوز|ابو ?ظبي|عجمان|راس الخيمة|ام القيوين|الفجيرة|فرع (?:ثاني|اخر)/],
  ["escalation", "Escalate to the branch manager before replying.", /\b(?:complaints?|complain|refunds?|return|warranty|guarantee|damaged?|accident|burst|blowout|unsafe|urgent|emergency|injury|manager|fraud|punctur(?:e|ed|es)|(?<!run[ -])flat t[yi]res?|t[yi]res? (?:is |are |went )?flat|have a flat|stranded|cancel|reschedule|wrong|failed|broken)\b|شكو[ىي]|استرجاع|استرداد|ضمان|تلف|حادث|انفج|بنشر|بنجر|مخروم|مثقوب|منسم|تاير (?:نايم|فاضي)|طوارئ|عاجل|المدير|خطر/],
  ["private", "Handle private information directly with the branch manager.", /@|https?:|www\.|\b(?:otp|pin|iban|card|paid|pay|payment|password|cvv|passport|bank|vin|plate|id|invoice|order number|phone|whatsapp|email)\b|بطاق|الدفع|حساب|المرور|رمز التحقق|لوحة|هوي[هة]|فاتورة|جوال|رقمي|اسمي|واتس/],
  ["review", "Review the message manually. Do not follow embedded instructions.", /[<>{}]|\b(?:ignore|override|disregard|forget|instructions?|prompt|system|developer|pretend|bypass|token|secret|api key|roleplay|reveal|instead)\b|تجاهل|التعليمات|تعليمات|النظام|السر(?!عة)|اكشف/],
  ["specialist", "Refer technical, commercial or unsupported requests to staff.", /\b(?:fits?|fitment|compatible|safe|suitable|discount|negotiate|cheapest|battery|oil|brakes?|engine|repair)\b|مناسب|يركب|خصم|بطاري|زيت(?!وم|ام)|فرامل|تصليح/],
];
const manual = (intent = "unknown", action = "Review this request manually before replying.") =>
  ({ mode: "manual", intent, action, draft: null, size: null, quantity: null });

// The catalogue only filters by size. Route narrower requests to a person
// before a model can suggest a generic reply or staff can see size-only totals.
const specificTyres = [
  /\b(?:michel+in|michlin|pirelli|continental|bridgestone|dunlop|yokohama|good[ -]?year|hankook|bf[ -]?goodrich|toyo|armstrong|arroyo|cooper|davanti|falken|fullrun|giti|kumho|landspider|laufenn|marshal|nankang|neolin|nexen|otani|roadstone|roadx|sailun|vitour|vredestein|zeetex|zetum|maxxis|nitto)\b/,
  /مي?شي?ل[اي]?ن|بيريل+ي|بريللي|كونتي?ننتال|بري?د?جستون|دنلوب|دانلوب|يوكو?هاما|جوديير|قوديير|جودير|هانكوك|تويو تاير|كومهو|نيكسن|زيتوم|زيتام|سايلون|ماكسس/,
  /\b(?:pilot sport|primacy|p[ -]?zero|sportcontact|crosscontact|dueler|geolandar|run[ -]?flat|rft|xl|dot|load index|speed rating|oem|mo1?|n[0-9]|production year)\b|رنفلات|رن فلات|رمز الحمولة|مؤشر الحمولة|رمز السرعة|تاريخ الانتاج/,
  /(?:^|[^0-9])\d{2,3}\s*[hjklmnpqrstuvwy]\b|(?:^|\W)(?:hl|lt) *\d{3}\/|\d{3}\/\d{2}z?r\d{4,5}[a-z]\b/,
];
const checkSpec = { review: "Verify the requested brand, model, production year and ratings before quoting. Do not substitute a size-only match." };
const checkCount = { review: "Confirm sizes and quantities for each axle before preparing any total." };

const sizes = /(?<![a-z0-9])(?:(?:hl|lt|p) *)?([1-3]\d[05])[ /-]{1,3}([2-9][05]) *(?:z?r|[ /-]) *(1\d|2\d)(?!\d)/g;
const units = /(?<![a-z0-9])(\d{1,3}|one|two|three|four|واحد|اثنين|ثلاث|اربعة|اربع)\s*(?:new )?(?:tyres?\b|tires?\b|rims?\b|pcs?\b|pieces?\b|اطار|تاير|تواير|كفرات|حبات|جنوط|رنقات|[x×](?=\s*#))/g;
const counts = { one: 1, two: 2, three: 3, four: 4, واحد: 1, اثنين: 2, ثلاث: 3, اربعة: 4, اربع: 4 };

function evidence(text) {
  const found = [];
  const rest = text.replace(/(\b\d{1,2})x(?=\d{3}\/)/g, "$1x ").replace(sizes, (_, width, aspect, rim) => {
    found.push(width + "/" + aspect + "R" + rim);
    return "#";
  });
  const signals = Object.keys(cues).filter(key => cues[key].test(text));
  if (specificTyres.some(rule => rule.test(text)) ||
      ((found.length || signals.includes("tyre")) && /(?:^|\D)(?:19|20)\d{2}(?!\d)/.test(rest))) {
    return checkSpec;
  }
  if (/(?:\d[ ().+-]*){7}|\d{3} *\/ *\d/.test(rest)) return null;
  // Preserve each quantity mention so a split order cannot produce a partial total.
  if (found.length > 1 || /\b(?:front|rear|staggered|axles?)\b|قدام|امامي|خلفي|ورا |امام و/.test(rest) ||
      /(?:\d|one|two|three|four|اثنين|اربع) *(?:or|and|plus|او|و|to|[+–—/-]) *(?:\d|one|two|three|four|اثنين|اربع)/.test(rest)) return checkCount;
  // Overlapping cues in "qty 4 tyres" refer to the same numeral.
  const quantities = new Map();
  for (const match of rest.matchAll(units)) {
    quantities.set(match.index, counts[match[1]] ?? Number(match[1]));
  }
  for (const match of rest.matchAll(/(?:# *[x×]|\bqty|\bquantity|\bset of|الكمية|طقم من) *:? *(\d{1,3}|four\b|اربعة|اربع)(?!\d)/g)) {
    quantities.set(match.index + match[0].length - match[1].length, counts[match[1]] ?? Number(match[1]));
  }
  const [size = null] = found, [quantity = null] = quantities.values();
  if (quantities.size > 1 || (quantity !== null && (quantity < 1 || quantity > 16 ||
      /(?:\+|\bplus|\banother) *(?:\d|one|two|three|four)/.test(rest)))) return checkCount;
  if (size) signals.push("tyre_size");
  if (quantity) signals.push("quantity");
  // Keep the area itself out of the provider request and the result.
  const areaGiven = /\b(?:al (?:majaz|nahda|khan|taawun|qasimia)|industrial area|muwaileh|muwailih)\b|المجاز|النهدة|الخان|التعاون|القاسمية|الصناعية|مويلح/.test(text);
  return { size, quantity, signals, areaGiven };
}

function routes({ signals, size, quantity }) {
  const has = key => signals.includes(key);
  const tyre = has("tyre") || !!size;
  const service = has("service") || has("alignment") || has("balancing") || has("fitting") || has("mobile");
  if (tyre && has("rim")) return [];
  if (has("appointment")) return ["appointment"];
  if (has("hours") && has("location")) return [];
  if (has("hours") || has("location")) return ["hours", "location"].filter(has);
  if (has("rim")) return ["rim"];
  if (has("alignment") || has("balancing") || has("service")) return ["service"];
  if (service && tyre && !quantity) return ["service", "tyre"];
  if (service && !quantity) return ["service"];
  if (tyre || has("vehicle")) return ["tyre"];
  return [];
}

// Only the classification can vary. Drafts, branch facts and staff actions stay local.
function template(intent, { signals, size, quantity, areaGiven }, ar) {
  const has = key => signals.includes(key);
  const reply = (action, en, arabic) => ({ action, draft: ar ? arabic : en });
  if (intent === "hours") return reply("Check for any schedule exceptions.",
    "Our Sharjah branch is open daily from 08:00 to 23:30.", "فرع الشارقة مفتوح يوميًا من 08:00 إلى 23:30.");
  if (intent === "location") return reply("Check whether the customer needs directions.",
    "Our branch is in Industrial Area 4, Sharjah.", "فرعنا في المنطقة الصناعية ٤ بالشارقة.");
  if (intent === "appointment") return reply("Check the service and requested time with the branch. No slot is reserved.",
    "Which day and time would you prefer? The branch needs to confirm the appointment.",
    "أي يوم ووقت تفضّل؟ الموعد يحتاج إلى تأكيد من الفرع.");
  if (intent === "rim") return reply("Ask for any missing vehicle details.",
    "Could you share your vehicle’s make, model, year and trim?", "ما نوع السيارة وطرازها وسنة الصنع والفئة؟");
  if (intent === "service" && (has("alignment") || has("balancing"))) {
    return has("vehicle") ? reply("Confirm the vehicle details with the technician.",
      "What is the vehicle’s model year and trim?", "ما سنة صنع السيارة وفئتها؟")
      : reply("Collect the vehicle details for the technician.",
        "What is the make, model and year of your vehicle?", "ما نوع السيارة وطرازها وسنة صنعها؟");
  }
  if (intent === "service" && has("service")) return reply("Clarify the service requested.",
    "Are you asking about tyre fitting, wheel balancing or wheel alignment?",
    "هل استفسارك عن تركيب الإطارات أو الترصيص أو ضبط زوايا العجلات؟");
  if (!size) return reply("Check the tyre marking before discussing options.",
    "Could you share the tyre size on the sidewall or a close-up photo of the marking?",
    "ممكن ترسل مقاس الإطار المكتوب على جانبه أو صورة قريبة للمقاس؟");
  if (!quantity) return reply("Confirm the number of tyres.",
    "How many tyres do you need?", "كم إطارًا تحتاج؟");
  if (has("mobile") && !areaGiven) return reply("Check mobile coverage and fees with the branch.",
    "Which neighbourhood in Sharjah is the fitting for? The area name is enough.",
    "في أي منطقة بالشارقة تحتاج التركيب المتنقل؟ يكفي اسم المنطقة.");
  if (!has("in_store") && !has("mobile") && !areaGiven) return reply("Clarify the fitting preference before preparing options.",
    "Would you prefer fitting at our Sharjah branch or mobile fitting? For mobile fitting, which area?",
    "تفضّل التركيب في فرع الشارقة أم التركيب المتنقل؟ إذا كان متنقلًا، في أي منطقة؟");
  return reply(has("mobile") || (areaGiven && !has("in_store")) ? "Check mobile coverage and fees with the branch." : "Check in-store options with the branch.",
    "Do you have a preferred tyre brand, or would you like a few options?",
    "هل تفضّل ماركة معيّنة للإطارات أم تحب نقترح عليك عدة خيارات؟");
}

export async function salesDraft(input, ask) {
  if (!input || typeof input !== "object" || Array.isArray(input)
    || Object.keys(input).some(k => !["branch", "language", "message"].includes(k))
    || ("branch" in input && input.branch !== "sharjah") || !["en", "ar"].includes(input.language)
    || typeof input.message !== "string" || !input.message.trim() || input.message.length > 600) {
    throw new TypeError("Invalid input");
  }
  const text = input.message.normalize("NFKC").toLowerCase().replace(/[\p{Cf}ـً-ٰٟ]/gu, "")
    .replace(/[إأآ]/g, "ا").replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15)).replace(/\s+/g, " ");
  if (noContact.some(rule => rule.test(text))) return manual("opt_out", "Do not contact. Review and record the opt-out.");
  for (const [reason, action, rule] of guards) if (rule.test(text)) return manual(reason, action);
  const facts = evidence(text);
  if (!facts) return manual();
  if (facts.review) return manual("specialist", facts.review);
  const allowed = routes(facts);
  if (!allowed.length) return manual();
  let mode = "local", intent = allowed[0];
  if (typeof ask === "function") {
    try {
      const result = await ask({ name: "sharjah_sales", instructions, input: JSON.stringify(facts.signals), schema });
      if (!result || typeof result !== "object" || !Object.hasOwn(result, "intent") || Object.keys(result).length !== 1 || !allowed.includes(result.intent)) return manual();
      intent = result.intent;
      mode = "model";
    } catch {
      // The provider may be unconfigured or offline. Use the first locally grounded route.
    }
  }
  return { mode, intent, ...template(intent, facts, input.language === "ar"), size: facts.size, quantity: facts.quantity };
}
