import { test } from "node:test";
import assert from "node:assert/strict";
import { eligibleOffer, offerCopy, offerTime } from "../src/utils/branchOffers.ts";

const start = Date.parse("2026-12-21T14:10:00+04:00");
const offer = { start, end: start + 864000000, base: 1680, deal: 1499,
  factor: 4, branches: ["sharjah"], services: ["نصب", "بالانس", "والف"], oil: 20 };

test("Only a matching on-sale item in an eligible branch is shown, with an exclusive end", () => {
  assert.equal(eligibleOffer(offer, start - 1, 420, false), false);
  assert.equal(eligibleOffer(offer, start, 420, false), true);
  assert.equal(eligibleOffer(offer, offer.end - 1, 420, false), true);
  assert.equal(eligibleOffer(offer, offer.end, 420, false), false);
  assert.equal(eligibleOffer(offer, start, 421, false), false);
  for (const bad of [{branches: []}, {branches: ["other"]}, {deal: 1680}, {oil: 110},
    {deal: null}, {factor: 2}, {services: ["invalid"]}, {base: 1660}, {end: NaN}]) {
    assert.equal(eligibleOffer({...offer, ...bad}, start, 420, false), false);
  }
});

test("Set prices are not multiplied again, for rim or staggered tyre sets", () => {
  assert.equal(eligibleOffer(offer, start, 420, true), false);
  const pack = {...offer, factor: 1};
  assert.equal(eligibleOffer(pack, start, 1680, true), true);
  assert.equal(offerCopy(pack, false, true, true).quantity, "4 rims");
  assert.equal(offerCopy(pack, false, false, true).quantity, "4 tyres");
  assert.equal(offerCopy(pack, false, false, false).quantity, "1 tyre");
  assert.equal(offerCopy(pack, true, true, false).quantity, "جنط واحد");
});

test("English and Arabic copy shows Dubai times, combined savings terms and countdown", () => {
  const en = offerCopy(offer, false, false, false);
  const ar = offerCopy(offer, true, false, false);
  assert.equal(en.quantity, "4 tyres");
  assert.match(en.perks, /fitting, balancing, valves/);
  assert.match(en.perks, /20% off the full oil change/);
  assert.match(ar.perks, /كامل قيمة تغيير الزيت/);
  assert.match(en.dates, /14:10/);
  assert.match(ar.dates, /بتوقيت دبي/);
  assert.match(offerTime(864000000, false), /10 days/);
  assert.match(offerTime(100, true), /00:00:01/);
  assert.match(offerTime(-1, false), /00:00:00/);
});

