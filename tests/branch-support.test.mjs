import assert from "node:assert/strict";
import test from "node:test";
import { getLocalizedRoutes, localizePath } from "../src/utils/localizedRoutes.ts";

test("Store information and help pages preserve language and support anchors", () => {
  for (const en of ["/about/", "/contact/", "/privacy/"]) {
    const ar = "/ar" + en;
    assert.deepEqual(getLocalizedRoutes(ar), { en, ar, current: ar, isAr: true });
    assert.deepEqual(getLocalizedRoutes(en.slice(0,-1)), { en, ar, current: en, isAr: false });
    assert.equal(localizePath(en, true), ar);
    assert.equal(localizePath(ar, false), en);
  }
  for (const anchor of ["#orders", "#support", "#dubai", "#sharjah"]) {
    assert.equal(localizePath("/contact/" + anchor, true), "/ar/contact/" + anchor);
    assert.equal(localizePath("/ar/contact/" + anchor, false), "/contact/" + anchor);
  }
});

test("Missing pages and external links are not paired with invented routes", () => {
  for (const path of ["/404/", "/ar/404/", "/contact/missing/", "/privacy-old/"]) {
    assert.equal(getLocalizedRoutes(path), null);
  }
  for (const link of ["https://maps.app.goo.gl/", "tel:+971", "https://wa.me/"]) {
    assert.equal(localizePath(link, true), link);
  }
});
