import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "smol-toml";

const { redirects } = parse(readFileSync(new URL("../netlify.toml", import.meta.url), "utf8"));
const rulesFor = path => redirects.filter(rule => rule.from === path);

for (const prefix of ["", "/ar"]) {
  test("Legacy D684 links reach the 2025 product in one permanent hop in " + (prefix ? "Arabic" : "English"), () => {
    const from = prefix + "/products/bridgestone-dueler-h-t-d684-275-60r20-115h/";
    const to = prefix + "/products/bridgestone-dueler-h-t-d684-275-60r20-115h-2025/";
    const rules = rulesFor(from);
    assert.equal(rules.length, 1, from);
    assert.equal(rules[0].status, 301);
    assert.equal(rules[0].to, to);
    assert.notEqual(rules[0].force, true);
    assert.deepEqual(rulesFor(to), []);
  });
}
