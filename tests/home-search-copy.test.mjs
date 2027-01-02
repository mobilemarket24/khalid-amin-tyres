import assert from "node:assert/strict";
import test from "node:test";
import { marketMeta } from "../src/data/localMarket.ts";

test("Home and shop searches distinguish both cities from a single branch", () => {
  for (const ar of [false, true]) {
    const both = marketMeta("/", ar);
    const dubai = marketMeta("/tyres-dubai/", ar);
    const sharjah = marketMeta("/tyres-sharjah/", ar);
    for (const field of ["title", "description"]) {
      const d = ar ? "دبي" : "Dubai";
      const s = ar ? "الشارقة" : "Sharjah";
      assert.ok(both[field].includes(d) && both[field].includes(s));
      assert.ok(dubai[field].includes(d) && !dubai[field].includes(s));
      assert.ok(sharjah[field].includes(s) && !sharjah[field].includes(d));
    }
    assert.match(both.description, ar ? /المقاس/ : /by size/);
    assert.match(both.description, ar ? /الجنوط/ : /alloy wheels/);
  }
});
