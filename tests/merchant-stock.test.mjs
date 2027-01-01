import test from "node:test";
import assert from "node:assert/strict";
import { merchantStock, merchantOffer } from "../src/utils/merchantProduct.ts";
import { branchStockCopy, tyreStock } from "../src/utils/tyreStock.ts";

const seven = "7seven-1742-17x9-5x127-et0-matte-black";
const kit = "yokohama-bluearth-gt-ae51-225-40r19-255-35r19-set-2026";
const tyre = "davanti-dx640-245-40zr17-95y";

function offerFor(slug, sharjah, dubai, first = "in_stock", second = "in_stock") {
  const rows = [
    { branch_id: "sharjah", quantity: sharjah, availability_status: first },
    { branch_id: "dubai", quantity: dubai, availability_status: second },
  ];
  const stock = tyreStock({slug, product_branch_availability: rows});
  const branches = rows.map(row => ({id: row.branch_id, status: row.availability_status}));
  const { availability, locations } = merchantStock(branches, stock, slug === seven || slug === kit);
  const offer = merchantOffer("url", "seller", 100, slug === seven, availability);
  return {offer: JSON.parse(JSON.stringify(offer)), locations};
}

test("Stock checks cannot claim availability or a selling branch for tyres or rim sets", () => {
  for (const slug of [tyre, seven]) {
    for (const qty of [null, undefined, 0, -1, 1.5, NaN]) {
      const {offer, locations} = offerFor(slug, qty, null);
      assert.ok(!("availability" in offer));
      assert.deepEqual(locations, []);
    }
  }
});

test("An unconfirmed in-stock flag cannot override another branch's limited availability", () => {
  const {offer, locations} = offerFor(tyre, null, 2, "in_stock", "limited");
  assert.equal(offer.availability, "https://schema.org/LimitedAvailability");
  assert.deepEqual(locations, ["dubai"]);
});

test("One confirmed tyre or single wheel is sellable, even without a full set", () => {
  for (const slug of [tyre, "24-inch-wheel-3617-gloss-black"]) {
    const {offer, locations} = offerFor(slug, 1, null);
    assert.equal(offer.availability, "https://schema.org/InStock");
    assert.deepEqual(locations, ["sharjah"]);
  }
});

test("Four rims must be at one branch, while one prepacked tyre kit is a complete sale unit", () => {
  const split = offerFor(seven, 2, 2);
  assert.ok(!("availability" in split.offer));
  assert.deepEqual(split.locations, []);
  const full = offerFor(seven, 3, 4);
  assert.equal(full.offer.availability, "https://schema.org/InStock");
  assert.deepEqual(full.locations, ["dubai"]);
  assert.equal(full.offer.price, 400);
  const pack = offerFor(kit, 1, null);
  assert.equal(pack.offer.availability, "https://schema.org/InStock");
  assert.deepEqual(pack.locations, ["sharjah"]);
  assert.equal(pack.offer.price, 100);
});

test("Only explicit sell-outs at both branches are declared OutOfStock", () => {
  const sold = offerFor(tyre, 4, null, "out_of_stock", "out_of_stock");
  assert.equal(sold.offer.availability, "https://schema.org/OutOfStock");
  assert.deepEqual(sold.locations, []);
  for (const status of ["order_only", "unknown", "limited"]) {
    const mixed = offerFor(tyre, 4, null, "out_of_stock", status);
    assert.ok(!("availability" in mixed.offer));
    assert.deepEqual(mixed.locations, []);
  }
});

test("Products outside the tyre and rim catalogue retain their status-only policy", () => {
  const result = merchantStock([{id: "dubai", status: "in_stock"}], null, false);
  assert.equal(result.availability, "InStock");
  assert.deepEqual(result.locations, []);
});

test("Stale two-branch promises are qualified without removing specifications, prices or existing instructions", () => {
  const wheels = "Four wheels. Available in Dubai and Sharjah. Tyres are not included.";
  assert.equal(branchStockCopy(wheels, false), "Four wheels. Check availability with your branch. Tyres are not included.");
  assert.equal(branchStockCopy(wheels, true), wheels);
  assert.equal(branchStockCopy("AED 239.\nAvailable in Dubai and Sharjah. Contact the branch to confirm the quantity.", false),
    "AED 239.\nContact the branch to confirm the quantity.");
  assert.equal(branchStockCopy("طقم 17×9، متوفر في دبي والشارقة. الإطارات غير مشمولة.", false),
    "طقم 17×9، تحقّق من التوفر مع الفرع. الإطارات غير مشمولة.");
  assert.equal(branchStockCopy("غير متوفر في دبي والشارقة.", false), "غير متوفر في دبي والشارقة.");
});
