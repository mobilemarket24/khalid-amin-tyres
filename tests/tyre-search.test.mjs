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
