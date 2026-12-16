import test from "node:test";
import assert from "node:assert/strict";
import { merchantCategory, merchantOffer } from "../src/utils/merchantProduct.ts";

test("automotive wheels and tyres use separate Google taxonomy codes", () => {
  assert.deepEqual(merchantCategory("tyre"), {
    "@type": "CategoryCode",
    inCodeSet: "https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt",
    codeValue: "6093",
  });
  assert.equal(merchantCategory("rim").codeValue, "6090");
  assert.equal(merchantCategory("unknown"), undefined);
});
test("hidden or invalid prices cannot generate an offer", () => {
  for (const price of [0, -1, NaN, Infinity, undefined])
    assert.equal(merchantOffer("url", "seller", price, false), undefined);
});
test("only a four-rim offer multiplies unit price, never a pre-priced tyre bundle", () => {
  assert.equal(merchantOffer("url", "seller", 412.50, true).price, 1650);
  assert.equal(merchantOffer("url", "seller", 2590, false).price, 2590);
  const single = merchantOffer("url", "seller", 1950, false, "InStock");
  assert.equal(single.price, 1950);
  assert.equal(single.availability, "https://schema.org/InStock");
  assert.equal(single.priceCurrency, "AED");
});
