type Lead = {
  branch_id?: string | null;
  status?: string | null;
  language?: string | null;
  lead_type?: string | null;
  tyre_size?: string | null;
  message?: string | null;
};
type Review = { action: string; draft: string | null };

const manual = (action = "Review the enquiry manually before replying."): Review => ({ action, draft: null });

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[ـً-ٰٟ]/g, "")
    .replace(/[إأآ]/g, "ا").replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15));
}

// Only recognise short, ordinary requests. Unrecognised text goes to staff.
// Check the full message for escalation before removing generated form labels.
const optOut = /\b(?:stop|unsubscribe|opt[ -]?out|remove me|(?:do not|don['’]?t) (?:contact|call|text|message|send|whatsapp)|no more|no messages|no calls)\b|لا\s*(?:تراسل|ترسل|تتصل|تواصل|تتواصل|اريد رسائل)|الغاء|ايقاف|احذف رقمي/;
const escalate = /\b(?:complaint|complain|refund|warranty|damaged?|accident|burst|blowout|unsafe|urgent|emergency|injury|manager|fraud)\b|شكو[ىي]|استرجاع|ضمان|تلف|حادث|انفجار|طوارئ|عاجل|المدير/;
const sensitive = /\b(?:otp|pin|iban|card|payment|password|cvv|passport|bank)\b|بطاق|الدفع|حساب|المرور|رمز التحقق/;
const formLabel = /^(?:please quote tyres for|ارغب في معرفة سعر الاطارات|in-store fitting|في الفرع|website lead - (?:tyres|rims|اطارات|رنقات)|branch: sharjah|whatsapp: 9715\d{8}|page: \/[a-z0-9_/-]*|ref: q-[0-9a-f]{20})$/;
const mobileArea = /^(?:mobile fitting|تركيب متنقل) · (?:sharjah|الشارقة|al (?:majaz|nahda|taawun|khan|qasimia)|المجاز|النهدة|التعاون|الخان|القاسمية|industrial area|الصناعية)(?: \d{1,2})?$/;
const vehicle = /^(?:(?:nissan |نيسان )?(?:patrol|باترول)|(?:toyota |تويوتا )?(?:land cruiser|prado|لاند كروزر|برادو))(?: 20\d{2})?$/;
const tyre = /^(?:hl|lt|p)?\s*([1-3]\d[05])[ /-]{1,3}([2-9][05]) *(?:z?r|[ /-]) *(1\d|2\d)$/;
const tyreRequest = /^(?:(?:i need|need|quote for|please quote) )?(?:new )?(?:tyres?|tires?)$|^(?:اريد |احتاج )?(?:اطارات|تايرات|تواير)$/;
const rimRequest = /^(?:\d{2}\s*(?:inch|in|")?\s*)?rims?$|^(?:رنقات|جنوط)(?: \d{2})?$/;

// Internal suggestions only. Neither output is built from customer text.
export function sharjahReview(lead: Lead | null | undefined): Review | null {
  if (lead?.branch_id !== "sharjah" || lead.status === "won" || lead.status === "lost") return null;
  const { message, tyre_size, language, lead_type, status } = lead;
  const fields = [message ?? "", tyre_size ?? ""];
  if (fields.some(field => typeof field !== "string" || field.length > 2000)) return manual();
  const text = normalize(fields.join("\n"));
  if (optOut.test(text)) return manual("Do not contact. Review and record the opt-out.");
  if (escalate.test(text)) return manual("Escalate to the branch manager for review.");
  if (sensitive.test(text)) return manual("Review sensitive details privately with the branch manager.");
  if (status === "contacted") return manual("Check the conversation for outstanding questions.");
  if (status === "quoted") return manual("Check the customer's response to the quote.");
  if (status === "follow_up") return manual("Review the previous conversation and contact permission.");
  if (status !== "new" || (language !== "en" && language !== "ar")) return manual();
  if (lead_type !== "tyre" && lead_type !== "rim") return manual("Ask the branch team to review this request.");

  const ar = language === "ar";
  const details = text.split(/\r?\n/).map(line => line.trim().replace(/^details: /, ""))
    .filter(line => line && !formLabel.test(line) && !mobileArea.test(line));
  if (!details.length) return manual();
  if (lead_type === "rim") {
    if (!details.every(line => rimRequest.test(line))) return manual();
    return {
      action: "Check which vehicle details are missing.",
      draft: ar ? "ما نوع السيارة وطرازها وسنة الصنع؟" : "Could you share your vehicle’s make, model and year?",
    };
  }

  const sizes = new Set<string>();
  for (const line of details) {
    if (line.length > 80) return manual();
    const match = tyre.exec(line);
    if (match) sizes.add(match.slice(1).join("/"));
    else if (!vehicle.test(line) && !tyreRequest.test(line)) return manual();
  }
  if (sizes.size > 1) return manual("Clarify the different tyre sizes with the branch team.");
  if (!sizes.size) return {
    action: "Request the sidewall marking before quoting.",
    draft: ar ? "ممكن ترسل مقاس الإطار المكتوب على جانبه أو صورة قريبة للمقاس؟"
      : "Could you send the tyre size on the sidewall or a close-up photo of the marking?",
  };
  return {
    action: "Check whether the customer has specified a quantity.",
    draft: ar ? "شكرًا لتواصلك مع فرع الشارقة. كم إطارًا تحتاج؟"
      : "Thank you for contacting our Sharjah branch. How many tyres do you need?",
  };
}
