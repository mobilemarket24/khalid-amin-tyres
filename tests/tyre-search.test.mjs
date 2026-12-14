import assert from "node:assert/strict";
import { test } from "node:test";
import { TYRE_SIZE_REFERENCE } from "../src/data/tyreSizeReference.ts";
import { buildTyreSizeIndex } from "../src/lib/tyreSizes.ts";
import { normalizeTyreSize, tyreResultsUrl } from "../src/utils/tyreResultsRoute.ts";

function tyre(slug, size_display, fields = {}) {
  return { slug, size_display, title: slug, status: "active", product_type: "tyre", ...fields };
}

test("display sizes, links and both languages use one dimension key", () => {
  for (const size of ["285/35R22", "285/35ZR22", "285/35/22", "285 35 22", " 285 / 35 zr 22 ", "٢٨٥/٣٥R٢٢", "۲۸۵/۳۵R۲۲"]) {
    assert.equal(normalizeTyreSize(size), "285/35R22");
    for (const ar of [false, true]) {
      assert.equal(tyreResultsUrl(ar, size, "Michelin"),
        (ar ? "/ar" : "") + "/tyre-results/?size=285%2F35R22&brand=michelin");
    }
  }
  assert.equal(normalizeTyreSize("LT285/70R17"), "285/70R17");
  for (const bad of [null, "", "285/35", "285/35R22.5", "285/00R22", "285/35R22<script>"]) {
    assert.equal(normalizeTyreSize(bad), "");
  }
});

test("previously missing dimensions work with display-only admin entries", () => {
  const sizes = ["225/55R16", "245/40ZR17", "265/40ZR19", "325/30ZR21", "345/25ZR21", "345/30ZR20"];
  const { tree, matches } = buildTyreSizeIndex(sizes.map(s => tyre(s, s)));
  for (const s of sizes) {
    const key = s.replace("ZR", "R");
    const [width, profile, rim] = key.split(/[/R]/);
    assert.ok(tree[width][profile].includes(Number(rim)));
    assert.deepEqual(matches[key].map(p => p.slug), [s]);
  }
  for (const [width, profiles] of Object.entries(TYRE_SIZE_REFERENCE)) {
    for (const [profile, rims] of Object.entries(profiles)) {
      for (const rim of rims) assert.ok(tree[width][profile].includes(rim));
    }
  }
});

test("new sizes appear automatically, dedupe in the picker and preserve each matching product", () => {
  const before = buildTyreSizeIndex([]);
  const a = tyre("a", "355/25ZR23 (107Y) XL", {
    price_visible: false, price: 123,
    product_branch_availability: [{ branch_id: "sharjah", availability_status: "limited" }]
  });
  const b = tyre("b", "", { tire_width: 355, tire_profile: 25, tire_rim_diameter: 23 });
  const { tree, matches, widths } = buildTyreSizeIndex([
    a, b, tyre("c", "355/25R22"), tyre("d", "355/30R21"),
    tyre("rim", "355/25R20", {product_type: "rim"}),
    tyre("draft", "355/25R21", {status: "draft"}),
    tyre("", "355/25R24"),
  ]);
  assert.ok(widths.includes(355));
  assert.deepEqual(tree[355], {25: [22, 23], 30: [21]});
  assert.deepEqual(matches["355/25R23"].map(p => p.slug), ["a", "b"]);
  assert.equal(matches["355/25R23"][0].price, null);
  assert.equal(matches["355/25R23"][0].availability.sharjah, "limited");
  assert.deepEqual(buildTyreSizeIndex([]), before);
  assert.deepEqual(before.matches, {});
  assert.deepEqual(before.tree, TYRE_SIZE_REFERENCE);
});

import { candidates, compareGroups, compareUrl, comparisonPrices, initialSelection } from "../src/utils/tyreComparison.ts";

function listed(slug, price = 100, extra = {}) {
  return { slug, price, priceVisible: true, availability: { sharjah: "in_stock" }, stock: { sharjah: "set", dubai: null }, ...extra };
}

test("comparison is scoped to a published size, with at least two distinct available tyres", () => {
  const a = listed("a");
  const b = listed("b", 120, { availability: { dubai: "limited" }, stock: { dubai: "limited", sharjah: null } });
  const c = listed("c", 130, { availability: { dubai: "order_only", sharjah: "out_of_stock" }, stock: { dubai: null, sharjah: null } });
  const groups = compareGroups({ "215/55R17": [a, a, b, c], "235/55R19": [listed("d"), listed("d")] });
  assert.deepEqual([...groups.keys()], ["a", "b"]);
  assert.deepEqual(groups.get("b"), { size: "215/55R17", count: 2 });
  assert.equal(compareUrl(true, "215/55R17", 2, "a"), "/ar/tyre-results/?size=215%2F55R17&compare=all");
  assert.equal(compareUrl(false, "215/55R17", 1, "a"), "");
  assert.deepEqual(initialSelection(candidates([a,b,c]), "c,b,a,a,d"), [b,a]);
  assert.deepEqual(initialSelection(candidates([a,c]), "all"), []);
});

test("comparison never picks a fourth option or mixes slugs from another size", () => {
  const choices = ["one", "two", "three", "four"].map(s => listed(s));
  assert.deepEqual(initialSelection(choices, "all"), []);
  assert.deepEqual(initialSelection(choices, "one,one,two,wrong,three,four"), choices.slice(0,3));
  assert.deepEqual(initialSelection(choices, "<script>,__proto__"), []);
  assert.equal(compareUrl(false, "215/55R17", 4, "a&b"), "/tyre-results/?size=215%2F55R17&pick=a%26b");
});

test("four-tyre price gaps use fils and a private or missing price cannot win", () => {
  const items = [listed("a", 472.5), listed("b", 499), listed("c", 1, { priceVisible: false })];
  assert.deepEqual(comparisonPrices(items), [
    {unit:472.5, total:1890, difference:0, lowest:true},
    {unit:499, total:1996, difference:106, lowest:false},
    {unit:null, total:null, difference:null, lowest:false},
  ]);
  const ties = comparisonPrices([listed("a", 300), listed("b", 300)]);
  assert.ok(ties.every(item => item.difference === 0 && !item.lowest));
  assert.ok(comparisonPrices([listed("x", 0), listed("y", null), listed("z", 20)]).every(p => p.difference === null && !p.lowest));
  assert.equal(comparisonPrices([listed("a", 100.01), listed("b", 100.03)])[1].difference, 0.08);
});

test("The public search index and comparisons agree on full sets per branch", () => {
  const product = (slug, price, sharjah, dubai) => tyre(slug, "275/60R20", {
    price, product_branch_availability: [
      { branch_id:"sharjah", availability_status:"in_stock", quantity:sharjah },
      { branch_id:"dubai", availability_status:"in_stock", quantity:dubai },
    ]
  });
  const index = buildTyreSizeIndex([
    product("davanti",589,null,null), product("split",500,2,2), product("none",400,0,0),
    product("both",960,4,4), product("one",980,4,null), product("other",900,null,4)
  ]);
  const choices = candidates(index.matches["275/60R20"]);
  assert.deepEqual(choices.map(p=>p.slug),["davanti","split","both","one","other"]);
  const [check,split,both,one,other] = choices;
  assert.deepEqual(check.stock,{sharjah:"check",dubai:"check"});
  assert.deepEqual(comparisonPrices([check,split,both]).map(p=>p.total),[null,null,3840]);
  assert.ok(comparisonPrices([check,both]).every(p=>p.difference===null));
  assert.ok(comparisonPrices([one,other]).every(p=>p.difference===null));
  assert.deepEqual(comparisonPrices([both,one],"dubai").map(p=>p.total),[3840,null]);
  assert.deepEqual(comparisonPrices([both,one],"sharjah").map(p=>p.difference),[0,80]);
});
