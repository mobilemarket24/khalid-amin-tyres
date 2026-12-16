import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { enquiryRef, recordSavedLead, trackBranchLinks } from "../src/utils/salesAnalytics.ts";

const events = [];
let onClick;
globalThis.Element = class {
  constructor(href) { this.link = new URL(href); }
  closest() { return this.link; }
};
globalThis.window = { gtag: (...args) => events.push(args) };
globalThis.document = {
  documentElement: { lang: "ar" },
  querySelector() { return { dataset: { slug: "tyre-model" } }; },
  addEventListener(type, cb) { assert.equal(type, "click"); onClick = cb; },
};

test("count only store contacts, once per tap, without sending URLs or messages", () => {
  events.length = 0;
  trackBranchLinks({sharjah:{whatsappNumber:"971500000001"}, dubai:{whatsappNumber:"971500000002"}});
  const click = (href, defaultPrevented = false) => onClick({target: new Element(href), defaultPrevented});
  click("https://wa.me/971500000001?text=private");
  click("tel:+971500000002");
  click("tel:0500000002");
  click("https://wa.me/971500000003");
  click("https://other.invalid/971500000001");
  click("tel:+971500000001", true);
  assert.deepEqual(events, [
    ["event", "whatsapp_click", {language:"ar", branch:"sharjah", item_id:"tyre-model"}],
    ["event", "phone_click", {language:"ar", branch:"dubai", item_id:"tyre-model"}],
    ["event", "phone_click", {language:"ar", branch:"dubai", item_id:"tyre-model"}],
  ]);
});

test("saved requests are leads, not revenue, with matching codes and no customer fields", () => {
  events.length = 0;
  const reference = enquiryRef();
  assert.match(reference, /^Q-[A-F0-9]{20}$/);
  recordSavedLead({branch:"dubai",form:"tyre_quote",reference,category:"tyre",fitting:"mobile",phone:"private"});
  recordSavedLead({branch:"sharjah",form:"website_order",reference:"WEB-"+"A".repeat(32),slug:"tyre-model",units:4,proof:"private"});
  recordSavedLead({branch:"unexpected",form:"website_order"});
  assert.deepEqual(events, [
    ["event","generate_lead",{language:"ar",branch:"dubai",form_name:"tyre_quote",lead_source:"website",lead_ref:reference,lead_category:"tyre",fitting:"mobile"}],
    ["event","generate_lead",{language:"ar",branch:"sharjah",form_name:"website_order",lead_source:"website",lead_ref:"WEB-"+"A".repeat(20),item_id:"tyre-model",units:4}],
  ]);
});

test("only success paths emit a lead, exactly once per form", () => {
  for (const [file, guard] of [
    ["utils/websiteOrder.ts", "saved = true;"],
    ["components/QuickQuote.astro", "if(error)throw error;"],
    ["components/LeadCaptureSection.astro", "await insertLead(data, reference);"],
  ]) {
    const source = readFileSync(new URL("../src/" + file, import.meta.url), "utf8");
    assert.equal(source.match(/recordSavedLead\(/g)?.length, 1);
    assert.ok(source.includes(guard) && source.indexOf(guard)<source.indexOf("recordSavedLead("));
  }
});

test("tag failures cannot turn a confirmed request into a failed checkout", () => {
  const gtag = window.gtag;
  try {
    window.gtag = () => { throw Error("offline"); };
    assert.doesNotThrow(() => recordSavedLead({branch:"dubai",form:"stock_check"}));
  } finally { window.gtag = gtag; }
});
