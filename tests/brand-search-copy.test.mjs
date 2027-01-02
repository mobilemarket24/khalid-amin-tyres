import test from "node:test";
import assert from "node:assert/strict";
import { brandSearchCopy } from "../src/data/brandSearchCopy.ts";
import { dubaiGuide } from "../src/utils/dubaiTyres.ts";

const brands = ["nexen", "continental", "bridgestone", "michelin", "dunlop", "goodyear", "pirelli", "yokohama"];

test("Brand guidance is distinct in both languages and stays within the existing snippet space", () => {
  for (const ar of [false, true]) {
    const cta = ar ? "التركيب والترصيص مجاناً في القوز. أكّد الكمية قبل الزيارة."
      : "Free fitting and balancing in Al Quoz. Confirm quantity before visiting.";
    const messages = brands.map(slug => brandSearchCopy(slug, ar));
    assert.equal(new Set(messages.map(m => m.tip)).size, brands.length);
    assert.equal(new Set(messages.map(m => m.next)).size, brands.length);
    for (const { next, tip } of messages) {
      assert.ok(next.length <= cta.length);
      assert.equal(/\p{Script=Arabic}/u.test(tip), ar);
      assert.equal(/\p{Script=Arabic}/u.test(next), ar);
    }
    assert.equal(brandSearchCopy("roadstone", ar), undefined);
  }
});

test("Brand copy preserves the same branch, model, unit and set amounts as the standard template", () => {
  function render(slug, ar, stock, model) {
    const item = { slug, brandSlug: slug, brandName: "Test", priceVisible: true, each: 123,
      set: 492, model, marking: "215/55R17", stock };
    return dubaiGuide([{ size: item.marking, items: [item] }], slug, "Test", ar);
  }
  for (const ar of [false, true]) {
    for (const stock of [{ dubai: "set", sharjah: "set" }, { dubai: "single" }, { sharjah: "set" }]) {
      for (const model of ["Short", "A much longer model name for QA"]) {
        const baseline = render("roadstone", ar, stock, model);
        for (const slug of brands) {
          const guide = render(slug, ar, stock, model);
          if (!stock.dubai) {
            assert.equal(guide, null);
            continue;
          }
          const { next } = brandSearchCopy(slug, ar);
          const { title, description } = guide.meta;
          assert.ok(description.endsWith(next));
          assert.ok(baseline.meta.description.startsWith(description.slice(0, -next.length)));
          assert.equal(title.split(" | ")[1], baseline.meta.title.split(" | ")[1]);
          assert.equal(title.includes(ar ? "الشارقة" : "Sharjah"), !!stock.sharjah);
          assert.match(title, ar ? /^أسعار إطارات/ : /^Test Tyre Prices/);
        }
      }
    }
  }
});
