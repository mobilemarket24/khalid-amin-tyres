import { test } from "node:test";
import assert from "node:assert/strict";
import { aed, defaultQuantity, orderQuantities, orderQuote, paymentText } from "../src/utils/tabbyEstimate.ts";

const store = (stock, tabby = true) => ({ stock, tabby, id: "sharjah", label: "Sharjah", whatsapp: "" });

test("one, two and four tyres use the selected quantity, with no shop surcharge", () => {
  for (const n of [1, 2, 4]) {
    const q = orderQuote(96000, n, store(4), false);
    assert.equal(q.total, 96000 * n);
    assert.deepEqual(q.payments, Array(4).fill(24000 * n));
  }
  assert.equal(aed(384000, false), "AED 3,840");
  assert.equal(aed(8750, true), "87.50 درهم");
  assert.match(paymentText(orderQuote(35000, 1, store(4), false).payments, false), /AED 87\.50/);
});

test("switching to unknown branch stock removes any estimate, including sets of rims", () => {
  assert.ok(orderQuote(98000, 4, store(4), false).payments);
  for (const fourOnly of [false, true]) {
    const q = orderQuote(98000, 4, store(null), fourOnly);
    assert.ok(q.check);
    assert.equal(q.payments, null);
    assert.equal(orderQuote(98000, 4, store(3), fourOnly), null);
    assert.equal(orderQuote(98000, 4, store(4, false), fourOnly).payments, null);
  }
});

test("rim sets use four unit prices exactly once and never allow singles", () => {
  assert.deepEqual(orderQuantities(16, true), [4, 8, 12, 16]);
  assert.equal(orderQuote(75000, 1, store(null), true), null);
  const q = orderQuote(75000, 4, store(4), true);
  assert.equal(q.total, 300000);
  assert.deepEqual(q.payments, [75000, 75000, 75000, 75000]);
});

test("unavailable stock and bad prices produce no quote, including unsupported URL quantities", () => {
  for (const stock of [-1, 0, 1.25, NaN]) assert.deepEqual(orderQuantities(stock, false), []);
  for (const price of [0, NaN, Infinity, -100, 10.5, Number.MAX_SAFE_INTEGER])
    assert.equal(orderQuote(price, 4, store(4), false), null);
  assert.equal(defaultQuantity([1, 2, 4], "2"), 2);
  assert.equal(defaultQuantity([1, 2, 4], "8"), 4);
  assert.equal(defaultQuantity([1, 2], "4"), 1);
  assert.equal(defaultQuantity([]), 0);
  assert.equal(orderQuote(50000, 3, store(4), false), null);
});

test("the four estimates always sum to the total down to the last fils", () => {
  for (const n of [1, 2, 4, 8, 12, 16])
    for (const price of [19999, 20001, 10022, 34567]) {
      const q = orderQuote(price, n, store(16), false);
      assert.equal(
        q.payments.reduce((a, b) => a + b, 0),
        q.total,
      );
      assert.ok(Math.max(...q.payments) - Math.min(...q.payments) <= 1);
    }
});
