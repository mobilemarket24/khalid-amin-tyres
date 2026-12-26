import test from "node:test";
import assert from "node:assert/strict";
import { createMenu } from "../src/components/workshop/prices/menu.mjs";
import {
  getLocalizedRoutes,
  localizePath,
} from "../src/utils/localizedRoutes.ts";
import { dubaiService } from "../src/utils/storefront.ts";

const ids = (menu) => menu.summary().items.map((row) => row.id);

test("English and Arabic menus share prices and conditions but keep independent selections", () => {
  const en = createMenu(),
    ar = createMenu(true);
  const terms = (menu) =>
    menu.services().map(({ name, info, unit, ...rest }) => rest);
  for (const buy of [false, true]) {
    en.state.buy = ar.state.buy = buy;
    assert.deepEqual(terms(en), terms(ar));
    for (const row of ar.services())
      assert.match(row.name, /\p{Script=Arabic}/u);
  }
  en.add("oil");
  en.state.vehicle = 2;
  assert.equal(en.money(en.summary().n), "AED 125");
  assert.deepEqual(ar.state.cart, []);
  assert.equal(ar.state.vehicle, 0);
  assert.equal(ar.money(65), "65 د.إ");
});

test("Only eligible vehicle and wheel pairs qualify for a four-wheel package", () => {
  const menu = createMenu();
  const packs = [
    [219, null, null, null],
    [null, 269, null, null],
    [null, null, null, null],
  ];
  for (const [vehicle, rates] of packs.entries())
    for (const [size, pack] of rates.entries()) {
      Object.assign(menu.state, { vehicle, size });
      assert.equal(menu.rates().pack, pack);
      const combo = menu.services().find((row) => row.id === "combo");
      assert.equal(combo?.price, pack ?? undefined);
    }
});

test("Balancing and fitting use per-wheel prices below four and a separate set rate", () => {
  const menu = createMenu();
  for (const [id, totals] of [
    ["balance", [30, 60, 90, 110]],
    ["fit", [60, 120, 180, 220]],
  ]) {
    menu.add(id);
    for (const [index, price] of totals.entries()) {
      menu.has(id).q = index + 1;
      assert.equal(menu.summary().n, price);
    }
    menu.state.size = 3;
    assert.equal(menu.summary().hasValue, false);
    menu.state.size = 0;
  }
});

test("Package reprices when wheel count, size, vehicle or tyre supplier changes", () => {
  const menu = createMenu();
  menu.add("align");
  menu.add("balance");
  assert.deepEqual(ids(menu), ["combo"]);
  assert.equal(menu.summary().n, 219);
  menu.has("balance").q = 3;
  assert.equal(menu.summary().n, 139 + 3 * 30);
  menu.has("balance").q = 4;
  menu.state.size = 1;
  assert.equal(menu.summary().n, 139 + 150);
  menu.state.vehicle = 1;
  assert.equal(menu.summary().n, 269);
  menu.state.buy = true;
  menu.sync();
  menu.add("ours");
  menu.add("combo");
  assert.equal(menu.rates().pack, null);
  assert.deepEqual(ids(menu), ["align", "ours"]);
  assert.equal(menu.summary().n, 179);
  assert.ok(menu.summary().partial);
  menu.state.buy = false;
  menu.sync();
  assert.deepEqual(ids(menu), ["align"]);
});

test("Choosing a replacement leaves unrelated work in the estimate", () => {
  for (const group of [
    ["balance", "fit"],
    ["oil", "minor", "major"],
    ["battFit", "battCode", "battery"],
    ["pads", "discs"],
    ["scan", "deep"],
    ["r134", "r1234"],
  ]) {
    const menu = createMenu();
    menu.add("pressure");
    for (const id of [...group, group[0]]) {
      menu.add(id);
      assert.deepEqual(ids(menu), ["pressure", id]);
    }
  }
});

test("Battery supply needs a quote while own-battery fitting and oil prices cover labour only", () => {
  const menu = createMenu();
  menu.add("battery");
  assert.equal(menu.summary().items[0].price, null);
  assert.equal(menu.summary().hasValue, false);
  assert.ok(menu.summary().partial);
  menu.add("oil");
  for (const [vehicle, labour] of [65, 85, 125].entries()) {
    menu.state.vehicle = vehicle;
    const { items, n, partial, starts } = menu.summary();
    assert.equal(n, labour);
    assert.ok(items.find((row) => row.id === "oil").lab && partial);
    assert.equal(starts, vehicle === 2);
  }
  menu.add("battFit");
  assert.deepEqual(ids(menu), ["oil", "battFit"]);
  assert.equal(menu.summary().n, 125 + 60);
  assert.ok(menu.summary().items.every((row) => row.lab));
});

test("One call-out per visit depends on zone, with unknown areas left unpriced", () => {
  const menu = createMenu();
  menu.add("van");
  for (const [zone, price] of [99, 149, 199, null].entries()) {
    menu.state.zone = zone;
    const { items, n, partial, starts, hasValue } = menu.summary();
    assert.equal(items[0].price, price);
    assert.equal(n, price ?? 0);
    assert.equal(hasValue, price !== null);
    assert.equal(starts, zone === 2);
    assert.ok(partial);
  }
});

test("The prices route stays in Dubai when switching languages", () => {
  const en = "/car-service-dubai/prices/",
    ar = "/ar" + en;
  assert.equal(localizePath(en, true), ar);
  assert.equal(localizePath(ar, false), en);
  for (const path of [en, ar]) {
    assert.ok(dubaiService(path));
    assert.equal(getLocalizedRoutes(path.slice(0, -1)).current, path);
    const other = path.replace("dubai", "sharjah");
    assert.equal(getLocalizedRoutes(other), null);
    assert.equal(dubaiService(other), false);
  }
});
