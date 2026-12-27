import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hasStandardBranchTerms } from "../src/utils/mobileOffer.ts";

function example(title, size, money) {
  const terms = `AED ${money} per tyre, including 5% VAT, standard in-store fitting and wheel balancing.`;
  return {
    product_type: "tyre", title, size_display: size,
    short_description: title.replace(" " + size, ", " + size) + ". " + terms +
      " Available in Dubai and Sharjah; confirm quantity and DOT with the branch.",
    description: title + "\n\nPrice and availability\n" + terms,
    faq: [{ answer: terms }],
  };
}

const tyre = example("Davanti DX640 245/40ZR20 99Y XL", "245/40ZR20", "259");
test("the exact per-tyre terms can be shown in either language", () => {
  assert.equal(hasStandardBranchTerms(tyre, 259), true);
  const xl = example("Michelin Pilot Sport 4 S 235/35ZR20 (92Y) XL", "235/35ZR20", "1,959");
  assert.equal(hasStandardBranchTerms(xl, 1959), true);
});
test("terms never transfer to a different price, unit, size or OE variant", () => {
  for (const price of [undefined, NaN, 0, 259.50, 259 * 4])
    assert.equal(hasStandardBranchTerms(tyre, price), false);
  for (const change of [
    { product_type: "rim" }, { size_display: "225/40ZR20" }, { title: tyre.title + " N0" },
    { short_description: "Free fitting on selected tyres." }, { description: null },
    { faq: [] }, { faq: [null] }, { faq: [{ answer: "Excluding VAT." }] },
    { description: tyre.description.replace("including", "excluding") },
    { short_description: tyre.short_description.replace("per tyre", "per set") },
  ]) assert.equal(hasStandardBranchTerms({ ...tyre, ...change }, 259), false);
});
test("one price and unit for mobile and desktop, retaining the order form's price and branch hooks", () => {
  const page = readFileSync(new URL("../src/components/ProductDetail.astro", import.meta.url), "utf8");
  const hero = page.slice(page.indexOf("<section data-product-hero"), page.indexOf("<!-- Branch availability"));
  assert.equal(hero.match(/<div data-catalog-price\b/g)?.length, 1);
  assert.match(hero, /<h1[\s\S]*<BranchOffers[\s\S]*<div data-catalog-price[\s\S]*isFourRimSet \? setOfFour : priceLabel[\s\S]*data-tyre-set=[\s\S]*id="productMainImage"[\s\S]*<WebsiteOrderRequest/);
  assert.match(hero, /standard in-store fitting and wheel balancing/);
  assert.match(hero, /التركيب العادي والترصيص في الفرع/);
});
