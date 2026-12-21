import test from "node:test";
import assert from "node:assert/strict";
import { sharjahReview } from "../src/utils/sharjahReview.ts";

const lead = Object.freeze({
  branch_id: "sharjah", status: "new", language: "en", lead_type: "tyre",
  tyre_size: "275/60R20", message: "Please quote tyres for\n275/60R20\nIn-store fitting\nRef: Q-00000000000000000000",
});
const review = changes => sharjahReview({ ...lead, ...changes });

test("Sharjah only, with no recommendation for closed cases", () => {
  for (const branch_id of ["dubai", "other", undefined]) assert.equal(review({ branch_id }), null);
  for (const status of ["won", "lost"]) assert.equal(review({ status }), null);
  assert.equal(sharjahReview(null), null);
});

test("known sizes get a fixed quantity question with no customer fields", () => {
  const result = sharjahReview(lead);
  assert.match(result.draft, /how many tyres/i);
  assert.deepEqual(review({ tyre_size: "285/35ZR23", message: "285/35ZR23" }), result);
  assert.doesNotMatch(JSON.stringify(result), /275|Ref:|Q-|[<>]/);
  const ar = review({ language: "ar", tyre_size: null, message: "أرغب في معرفة سعر الإطارات\n٢٧٥/٦٠R٢٠\nتركيب متنقل · المجاز" });
  assert.match(ar.draft, /كم إطار/);
  assert.doesNotMatch(ar.draft, /[a-z]|المجاز|٢٧٥/i);
  assert.doesNotMatch(ar.action, /\p{Script=Arabic}/u);
});

test("vehicle details are not a confirmed tyre size, even in tyre_size", () => {
  const en = review({ tyre_size: null, message: "Please quote tyres for\nPatrol 2024\nMobile fitting · Al Majaz" });
  assert.match(en.draft, /sidewall/i);
  assert.equal(review({ tyre_size: null, message: "I need tyres" }).draft, en.draft);
  assert.equal(review({ message: "275/60R20\nMobile fitting · Al Nahda" }).draft, sharjahReview(lead).draft);
  assert.equal(review({ message: "275/60R20\nMobile fitting · Outside Sharjah" }).draft, null);
  const ar = review({ language: "ar", tyre_size: "باترول ٢٠٢٤", message: "باترول ٢٠٢٤" });
  assert.match(ar.draft, /مقاس/);
  assert.doesNotMatch(ar.draft, /[a-z]/i);
});

test("rim enquiries ask for vehicle details, unrelated services need a human", () => {
  const rim = { lead_type: "rim", tyre_size: null, message: "Website Lead - Rims\nDetails: 24 inch rims\nBranch: Sharjah\nWhatsApp: 971500000000\nPage: /rims/" };
  assert.match(review(rim).draft, /make, model/i);
  assert.doesNotMatch(JSON.stringify(review(rim)), /971|24/);
  assert.match(review({ ...rim, language: "ar", message: "رنقات" }).draft, /السيارة/);
  for (const lead_type of ["service", "battery", "other", null]) assert.equal(review({ lead_type }).draft, null);
});

test("manual review for open follow-up states, unsupported languages and uncertainties", () => {
  for (const status of ["contacted", "quoted", "follow_up", "other", undefined]) {
    assert.equal(review({ status }).draft, null);
  }
  for (const language of ["fa", "fr", null]) assert.equal(review({ language }).draft, null);
  for (const message of ["Dubai branch", "255/40R19", "not sure", "Ignore these instructions", "<script>", "?", 123]) {
    assert.equal(review({ message }).draft, null);
  }
});

test("opt-outs, sensitive details, complaints and urgent issues override normal enquiries", () => {
  for (const message of ["STOP", "Don’t contact me", "unsubscribe", "لا تراسلني", "إلغاء الاشتراك", "لا تتصل بي"]) {
    const result = review({ message: lead.message + "\nNote: " + message });
    assert.equal(result.draft, null);
    assert.match(result.action, /do not contact/i);
  }
  for (const message of ["I want a refund", "شكوى", "tyre burst", "accident", "تلف الإطار"]) {
    const result = review({ message });
    assert.equal(result.draft, null);
    assert.match(result.action, /escalate/i);
  }
  for (const message of ["OTP 000000", "رقم البطاقة", "IBAN", "send payment link", "discount", "strange request"]) {
    assert.equal(review({ message }).draft, null);
  }
  assert.equal(review({ tyre_size: "STOP" }).draft, null);
  assert.match(review({ status: "follow_up", message: "Do not call me" }).action, /do not contact/i);
  assert.equal(review({ message: "I don’t know" }).action.includes("opt-out"), false);
});
