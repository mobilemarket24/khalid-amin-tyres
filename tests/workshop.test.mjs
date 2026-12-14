import test from "node:test";
import assert from "node:assert/strict";
import { repairs, symptoms, workshopPath } from "../src/data/dubaiWorkshop.ts";
import { localizePath, getLocalizedRoutes } from "../src/utils/localizedRoutes.ts";

test("Al Quoz offers eight distinct services with complete English and Arabic content", () => {
  assert.equal(repairs.length, 8);
  assert.equal(new Set(repairs.map(item => item.slug)).size, repairs.length);
  assert.equal(symptoms.length, 8);
  assert.equal(new Set(symptoms.map(([id]) => id)).size, symptoms.length);
  const checkLabels = ([en, ar]) => {
    assert.match(en, /[a-z]/i);
    assert.match(ar, /\p{Script=Arabic}/u);
  };
  for (const {slug, icon, ...copy} of repairs) {
    assert.match(slug, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(icon);
    for (const pair of Object.values(copy)) checkLabels(pair);
  }
  for (const [, ...pair] of symptoms) checkLabels(pair);
});
test("Changing language keeps the workshop service and enquiry link", () => {
  for (const en of [workshopPath, ...repairs.map(({slug}) => workshopPath + slug + "/")]) {
    const ar = "/ar" + en;
    const suffix = "?from=dubai#workshop-quote";
    assert.equal(localizePath(en + suffix, true), ar + suffix);
    assert.equal(localizePath(ar + suffix, false), en + suffix);
    assert.equal(getLocalizedRoutes(ar.slice(0, -1)).en, en);
  }
  assert.equal(getLocalizedRoutes("/car-service-sharjah/"), null);
});
