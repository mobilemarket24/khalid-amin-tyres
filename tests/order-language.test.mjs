import { readCatalogueUrl } from "../src/utils/catalogueState.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { translatedOrder } from "../src/utils/orderLocale.ts";
import { orderQuantities, defaultQuantity } from "../src/utils/tabbyEstimate.ts";
for (const path of ["/ar/products/tyre/", "/products/tyre/"]) {
  for (const branch of ["sharjah", "dubai"]) {
    for (const units of [1, 2, 4]) {
      test(path + " " + branch + " x" + units, () => {
        const link = new URL(translatedOrder("https://example.test" + path + "?name=test&branch=wrong", branch, units, true));
        assert.equal(link.search, "");
        assert.equal(link.hash, "#order;branch=" + branch + "&units=" + units);
        const url = readCatalogueUrl(link);
        assert.equal(url.pathname, path);
        assert.equal(url.search, "?branch=" + branch + "&units=" + units);
        assert.equal(url.hash, "#order");
        assert.equal(defaultQuantity(orderQuantities(4, false), url.searchParams.get("units")), units);
      });
    }
  }
}
test("honour gallery, omit invalid choices and do not widen quantity eligibility", () => {
  const to = "https://example.test/ar/products/wheel/";
  assert.equal(translatedOrder(to + "#on-car","other",0,false),to + "#on-car");
  assert.equal(translatedOrder(to + "#order","dubai",4,false),to + "#options;branch=dubai&units=4");
  assert.equal(defaultQuantity(orderQuantities(2,false),"4"),1);
});
