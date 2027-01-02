// Optional browser regression test. Point at an offline build with bookings
// and Tabby enabled for both branches. Playwright and Chrome must be available.
// node scripts/check-mobile-booking.cjs dist /products/<in-stock-tyre>/
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const root = path.resolve(process.argv[2] || "dist");
const product = process.argv[3] || "/products/bridgestone-dueler-h-t-d684-275-60r20-115h-2026/";
const origin = "https://booking.invalid";

async function check(browser, lang) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true,
    serviceWorkers: "block", locale: lang === "ar" ? "ar-AE" : "en-AE",
  });
  const errors = [];
  try {
    await context.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== origin || request.method() !== "GET") return route.abort();
      const file = path.resolve(root, "." + url.pathname, url.pathname.endsWith("/") ? "index.html" : "");
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
      return route.fulfill({ path: file });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(origin + (lang === "ar" ? "/ar" : "") + product);
    const order = page.locator("#order[data-booking-ready]");
    const find = selector => order.locator(selector);
    const tap = selector => find(selector).tap();
    const choose = (name, value) => tap('label:has(input[name="' + name + '"][value="' + value + '"])');
    const checked = () => find('[name="payment_preference"]:checked').evaluateAll(inputs => inputs.map(x => x.value));
    await order.waitFor();
    await choose("branch", "dubai");
    await choose("units", "2");
    const amount = await find("[data-order-total]").innerText();
    await tap("[data-place-order]");
    await tap("[data-tomorrow]");
    await find("select[name=time]").selectOption("09:00");
    assert(!await find("[data-confirm-panel]").isVisible());
    assert(await find("[name=phone]").isDisabled());
    assert(!await find("[name=phone]").evaluate(e => e.willValidate));
    await tap("[data-to-review]");
    await find("[data-confirm-panel]").waitFor();
    assert.equal(await find("[data-confirm-total]").innerText(), amount);
    assert.match(await find("[data-review-appointment]").innerText(), /09:00/);
    assert(await find("[data-booking-heading]").evaluate(e => e === document.activeElement));
    assert(await find("[data-payment-choice]").isVisible(), "Test fixture must offer both payment options");
    assert.deepEqual(await checked(), [], lang + ": the customer chooses their own method");
    assert(await find("[name=payment_preference]").first().evaluate(e => e.validity.valueMissing));
    assert(!await find("[name=payment_preference]").first().evaluate(e => e.reportValidity()));
    assert(await find("#kat-payment-error").isVisible());
    const buttons = find("[data-payment-choice] label");
    assert.equal(await buttons.count(), 2);
    for (const label of await buttons.all()) assert((await label.boundingBox()).height >= 44);
    await choose("payment_preference", "");
    assert.deepEqual(await checked(), [""]);
    assert(!await find("#kat-payment-error").isVisible());
    assert(!await find("[data-tabby-hint]").isVisible());
    await choose("payment_preference", "tabby");
    assert(await find("[data-tabby-hint]").isVisible());
    await tap("[data-edit-service]");
    await tap("[data-later]");
    await tap("[data-to-review]");
    assert.deepEqual(await checked(), ["tabby"], "Editing the time keeps an explicit choice");
    assert(!/09:00/.test(await find("[data-review-appointment]").innerText()));
    await tap("[data-confirm-panel] [data-back-selection]");
    await choose("branch", "sharjah");
    await tap("[data-place-order]");
    await tap("[data-to-review]");
    assert.deepEqual(await checked(), [], "Preferences must not cross branches");
    assert.equal(await find("[name=units]:checked").inputValue(), "2");
    await page.goto(origin + (lang === "ar" ? "/ar" : "") + product + "#order;branch=dubai&units=99");
    await find("[data-quantity-change]").waitFor();
    assert(await find("[data-selection]").isVisible(), "Review the adjusted quantity first");
    assert(!await find("[data-service-panel]").isVisible());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    assert.deepEqual(errors, []);
    console.log(lang, "booking checks passed");
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const lang of ["en", "ar"]) await check(browser, lang);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
