import { createHash } from "node:crypto";
import manifest from "./quotedPrices.json" with {type: "json"};

// Server-side Astro builds only. Quoted prices in old editorial copies can
// outlive a price change. Substitute exact legacy strings only, after checking
// the slug, field, original text and price unit. Unknown text is never edited.
const quote = /\bAED\s+([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)(?![\d,.]\d)|([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)(?=\s*(?:درهم|د\.إ))/giu;
const fields = ["description","short_description","whatsapp_message","meta_description"];

export function withQuotedPrices(product) {
  const rule = manifest[product.slug];
  const unit = Math.round(Number(product.price ?? product.price_aed) * 100);
  if (!rule?.quotes || product.price_visible === false || !Number.isSafeInteger(unit) || unit <= 0 || unit === rule.oldFils) return product;
  function replace(field, value) {
    if (typeof value !== "string" || !value) return value;
    const fingerprint = createHash("sha256").update(field+"\0"+value).digest("hex").slice(0,32);
    if (!rule.quotes.includes(fingerprint)) return value;
    return value.replace(quote, (whole, en, ar) => {
      const raw = en || ar;
      const old = Math.round(Number(raw.replaceAll(",","")) * 100);
      const qty = old === rule.oldFils ? 1 : old === rule.oldFils * 4 ? 4 : 0;
      if (!qty) return whole;
      const text = (unit*qty/100).toLocaleString("en-AE",{maximumFractionDigits:2});
      return whole.replace(raw,text);
    });
  }
  const copy = {...product};
  for (const field of fields) if (field in copy) copy[field] = replace(field,product[field]);
  if (Array.isArray(product.faq)) copy.faq = product.faq.map(q => q ? {
    ...q, question:replace("question",q.question), answer:replace("answer",q.answer),
  } : q);
  return copy;
}
