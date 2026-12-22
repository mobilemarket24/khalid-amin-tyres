// Read-only pilot. Reuse the common parser without passing a model callback.
// A city in the message can block a draft but never changes the active branch.
const sharjah = /\b(?:sharjah?|shj|al[ -]?(?:majaz|khan|qasimia|taawun)|muwa[ie]l[ie]h)\b|شارق[ةه]|المجاز|الخان|التعاون|القاسمية|مويلح/;
const dubai = /\b(?:dubai|dxb|dubayy|(?:al[ -]?)?q(?:uoz|ouz|oz)|al[ -]?manara|deira|jumeirah|business bay|jebel ali)\b|دبي|القوز|المنارة|ديرة|جميرا|جبل علي/;
const outside = /\b(?:auh|rak|uaq|fujairah|ajman|umm[ -]al[ -]quwain|ras[ -]al[ -]khaimah|abu[ -]?dhabi|al[ -]?ain)\b|ابو ?ظبي|عجمان|راس الخيمة|ام القيوين|الفجيرة|العين/;
const handoff = (intent, action) => ({ mode:"manual", intent, action, draft:null, size:null, quantity:null });
const otherBranch = () => handoff("other_branch", "Check which branch should handle this enquiry.");
const numericAddress = /\b(?:al[ -]?)?q(?:uoz|ouz|oz)(?: industrial(?: area)?)? *[1-4]\b|القوز(?: الصناعية)? *[1-4](?!\d)/g;
const protectedNumber = /(?:\d[ ().+-]*){7}|\b(?:mobile number|contact number|my number)\b|رقم (?:هاتفي|جوالي|الجوال|الهاتف)/;

function normalize(message) {
  return message.normalize("NFKC").toLowerCase().replace(/[\p{Cf}ـً-ٰٟ]/gu,"")
    .replace(/[إأآ]/g,"ا").replace(/ی/g,"ي")
    .replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)).replace(/\s+/g," ").trim();
}

export async function branchDraft(input, baseDraft) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
    Object.keys(input).some(k => !["branch","language","message"].includes(k)) ||
    !["sharjah","dubai"].includes(input.branch) || !["en","ar"].includes(input.language) ||
    typeof input.message !== "string" || !input.message.trim() || input.message.length > 600 ||
    typeof baseDraft !== "function") throw new TypeError("Invalid input");

  const {branch, language, message} = input;
  const text = normalize(message);
  const initial = await baseDraft({language,message});
  if (initial.intent === "opt_out") return initial;
  if (outside.test(text) || (branch === "dubai" ? sharjah.test(text) : dubai.test(text))) return otherBranch();
  if (branch === "sharjah") return initial;

  // Never treat the district number in Al Quoz 1 as the requested tyre count.
  // Leave specific service, safety, opt-out and privacy cues for the shared parser.
  const neutral = text.replace(numericAddress," ")
    .replace(/\b(?:dubai|dxb|dubayy|(?:al[ -]?)?q(?:uoz|ouz|oz))\b|دبي|القوز/g," ")
    .replace(/\s+/g," ").trim();
  if (!neutral || neutral.length > 600) return handoff("unknown","Ask what the customer needs in Dubai.");
  const prompt = /^(?:where is (?:the )?(?:branch|shop|store)|location|وين (?:فرع|الفرع|المحل)|اين (?:فرع|الفرع)) *[?؟.!]*$/.test(neutral)
    ? "branch location" : neutral;
  const parsed = prompt === text ? initial : await baseDraft({language,message:prompt});
  if (parsed.mode === "manual") return parsed;
  if (parsed.mode !== "local") return handoff("review","Review this enquiry locally.");
  if (protectedNumber.test(text.replace(/\d{3}[ /-]\d{2} *(?:z?r|[ /-]) *\d{2}/g,"#")))
    return handoff("private","Handle private information directly with the branch manager.");
  const ar = language === "ar";
  if (parsed.intent === "hours")
    return handoff("hours","Confirm Dubai opening hours for the requested day before replying.");
  if (parsed.intent === "location") {
    return {...parsed,action:"Check whether the customer needs directions to Al Quoz.",
      draft:ar ? "فرع دبي في شارع المنارة، القوز الصناعية ١، دبي." :
        "Our Dubai branch is on Al Manara Street, Al Quoz Industrial Area 1, Dubai."};
  }
  if (parsed.intent === "tyre" && parsed.size && parsed.quantity) {
    if (/\b(?:mobile|at home|my location|on[ -]site|home fitting)\b|متنقل|في البيت|عند البيت|عند المنزل/.test(text))
      return {...parsed,action:"Check Dubai mobile service coverage and fees before offering a visit.",
        draft:ar ? "في أي منطقة بدبي تحتاج التركيب المتنقل؟ يكفي اسم المنطقة عشان نتحقق من التغطية والرسوم." :
          "Which area in Dubai should we check for mobile fitting? The area name is enough to check coverage and fees."};
    if (/\b(?:in[ -]store|at (?:the |your )?(?:shop|store|branch|workshop))\b|في الفرع|عندكم في المحل/.test(text))
      return {...parsed,action:"Confirm the requested specification with the Dubai team.",
        draft:ar ? "هل تفضّل ماركة معيّنة للإطارات أم تحب نقترح عليك عدة خيارات؟" :
          "Do you have a preferred tyre brand, or would you like a few options?"};
    return {...parsed,action:"Check the customer's fitting preference with the Dubai branch.",
      draft:ar ? "تفضّل التركيب في فرع القوز بدبي أو نتحقق من إمكانية التركيب المتنقل في منطقتك؟" :
        "Would you prefer fitting at our Al Quoz branch in Dubai, or should we check mobile fitting in your area?"};
  }
  // Never reuse a branch-specific fallback in Dubai, including future templates.
  if (/sharjah|شارق[ةه]|industrial area 4|الصناعية ٤|08:00|23:30/i.test(parsed.draft+" "+parsed.action))
    return handoff("review","Check Dubai branch details before replying.");
  return parsed;
}
