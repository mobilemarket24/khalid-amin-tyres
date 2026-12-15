import test from "node:test";
import assert from "node:assert/strict";
import { oils, oilRoot } from "../src/data/dubaiOils.ts";
import {
  gradeGuides,
  gradePath,
  vehicleGuides,
  vehiclePath,
} from "../src/data/dubaiOilGuides.ts";
import { localizePath } from "../src/utils/localizedRoutes.ts";
import { estimateBottles } from "../src/utils/oilPacking.ts";

test("Each Dubai grade has one bilingual guide and a valid comparison", () => {
  const grades = new Set(oils.map((o) => o.grade));
  assert.equal(gradeGuides.length, grades.size);
  assert.deepEqual(new Set(gradeGuides.map((g) => g.grade)), grades);
  for (const entry of gradeGuides) {
    assert.ok(grades.has(entry.compare));
    assert.notEqual(entry.compare, entry.grade);
    for (const [en, ar] of [
      entry.focus,
      entry.labelCheck,
      entry.question,
      entry.answer,
    ]) {
      assert.match(en, /[a-z]/i);
      assert.match(ar, /\p{Script=Arabic}/u);
    }
  }
});

test("Oil guide links preserve language, variant and anchor", () => {
  const paths = [
    ...gradeGuides.map((g) => gradePath(g.grade)),
    ...vehicleGuides.map((v) => vehiclePath(v.slug)),
  ];
  assert.equal(new Set(paths).size, paths.length);
  for (const path of paths) {
    const en = oilRoot + path + "#compare";
    assert.equal(localizePath(en, true), "/ar" + en);
    assert.equal(localizePath("/ar" + en, false), en);
  }
  for (const v of vehicleGuides) {
    assert.ok(v.sources.length >= 2);
    assert.ok(v.variants.length >= 2);
    assert.equal(
      new Set(v.variants.map(([name]) => name)).size,
      v.variants.length,
    );
  }
});

test("Oil-only totals use full bottles with no fee added", () => {
  for (const o of oils.filter((item) => item.litres === 4)) {
    assert.deepEqual(estimateBottles("4", o.priceAED, 4), {
      litres: 4,
      count: 1,
      spare: 0,
      amount: o.priceAED,
    });
    assert.deepEqual(estimateBottles("۴٫۰۰۱", o.priceAED, 4), {
      litres: 4.001,
      count: 2,
      spare: 3.999,
      amount: 2 * o.priceAED,
    });
    assert.deepEqual(estimateBottles("٨,٠", o.priceAED, 4), {
      litres: 8,
      count: 2,
      spare: 0,
      amount: 2 * o.priceAED,
    });
    assert.deepEqual(estimateBottles("9.3", o.priceAED, 4), {
      litres: 9.3,
      count: 3,
      spare: 2.7,
      amount: 3 * o.priceAED,
    });
  }
  for (const bad of [
    "",
    "0",
    "-2",
    "123",
    "30.001",
    "1e1",
    "5L",
    "8.0001",
    "٩..٤",
    "NaN",
  ])
    assert.equal(estimateBottles(bad, 290, 4), null);
});

test("1 L packs stay distinct from 4 L even at the same grade and price", () => {
  const ids = new Set(oils.map((o) => o.slug));
  assert.equal(ids.size, oils.length);
  const small = oils.filter((o) => o.litres === 1);
  assert.deepEqual(small.map((o) => o.name).sort(), [
    "Castrol EDGE 0W-40",
    "Castrol EDGE 10W-60 SN",
    "Castrol EDGE 5W-20",
    "Castrol EDGE 5W-40 SN",
    "Castrol EDGE Professional 0W-30",
  ]);
  for (const o of oils) {
    assert.ok(o.slug.endsWith("-" + o.litres + "l"));
    assert.ok(o.image.endsWith("-" + o.litres + "l.webp"));
  }
  for (const o of small) {
    assert.equal(o.priceAED, o.grade === "5W-20" ? 149 : 150);
    assert.deepEqual(estimateBottles("٦٫٥", o.priceAED, o.litres), {
      litres: 6.5,
      count: 7,
      spare: 0.5,
      amount: 7 * o.priceAED,
    });
    assert.deepEqual(estimateBottles("1.001", o.priceAED, o.litres), {
      litres: 1.001,
      count: 2,
      spare: 0.999,
      amount: 2 * o.priceAED,
    });
    assert.deepEqual(estimateBottles("۴", o.priceAED, o.litres), {
      litres: 4,
      count: 4,
      spare: 0,
      amount: 4 * o.priceAED,
    });
    assert.equal(estimateBottles("1", o.priceAED, 0), null);
    assert.equal(estimateBottles("1", o.priceAED, undefined), null);
  }
});
