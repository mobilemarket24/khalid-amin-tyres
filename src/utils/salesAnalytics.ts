import { measureContact, measureSavedLead } from "./chatgptAds.ts";
// Keep the analytics contract closed: never pass contact details, link URLs,
// free-text messages, receipt proofs or form objects into analytics.
type Branch = "sharjah" | "dubai";
type Contacts = Record<Branch, { whatsappNumber: string }>;
type Lead = {
  branch: unknown;
  form: "tyre_quote" | "contact_enquiry" | "website_order" | "stock_check";
  reference?: string;
  fitting?: string;
  category?: string;
  slug?: string;
  units?: number;
};

function record(name: string, fields: Record<string, string | number>) {
  try {
    const { gtag } = window as Window & { gtag?: (...args: unknown[]) => void };
    gtag?.("event", name, {
      language: document.documentElement.lang === "ar" ? "ar" : "en",
      ...fields,
    });
  } catch {
    // A blocked or failing tag must never interrupt a checkout or phone call.
  }
}

// The anonymous insert for enquiries returns no row ID. Keep a random
// matching code in the existing internal lead message, never in the WA text.
export function enquiryRef() {
  try {
    return "Q-" + crypto.randomUUID().replaceAll("-", "").slice(0, 20).toUpperCase();
  } catch {
    return undefined;
  }
}

export function recordSavedLead(lead: Lead) {
  const { branch, form, reference, fitting, category, slug, units } = lead;
  if (branch !== "sharjah" && branch !== "dubai") return;
  const fields: Record<string, string | number> = { branch, form_name: form, lead_source: "website" };
  if (fitting === "mobile" || fitting === "branch") fields.fitting = fitting;
  if (category && ["tyre", "rim", "battery", "service"].includes(category)) fields.lead_category = category;
  if (slug && /^[a-z0-9-]+$/.test(slug)) fields.item_id = slug.slice(0, 100);
  if (typeof units === "number" && Number.isInteger(units) && units > 0) fields.units = units;
  if (reference && /^Q-[A-F0-9]{20}$/.test(reference)) fields.lead_ref = reference;
  if (reference && /^WEB-[A-F0-9]{32}$/.test(reference)) fields.lead_ref = reference.slice(0, 24);
  // A saved request is unpaid and is never purchase revenue.
  record("generate_lead", fields);
  measureSavedLead(reference);
}

export function trackBranchLinks(contacts: Contacts) {
  document.addEventListener("click", event => {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[href]");
    if (!link) return;
    const phone = link.protocol === "tel:";
    if (!phone && !(link.protocol === "https:" && link.hostname === "wa.me")) return;
    // Destination number only. Ignore wa.me query strings, including message text.
    const number = link.pathname.replace(/[^0-9]/g, "").replace(/^00/, "").replace(/^0/, "971");
    const branch = (["sharjah", "dubai"] as const).find(id => contacts[id].whatsappNumber === number);
    if (!branch) return;
    const fields: Record<string, string> = { branch };
    const slug = document.querySelector<HTMLElement>("[data-website-order]")?.dataset.slug;
    if (slug && /^[a-z0-9-]+$/.test(slug)) fields.item_id = slug.slice(0, 100);
    record(phone ? "phone_click" : "whatsapp_click", fields);
    measureContact(phone ? "phone_click" : "whatsapp_click");
  });
}
