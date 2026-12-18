import assert from "node:assert/strict";
import test from "node:test";
import { sportContact6 } from "../src/utils/sportContact6.ts";

test("SportContact 6 catalogue data is bound to the 24-inch (110Y) variant", () => {
  const slug = "continental-sportcontact-6-295-35zr24-110y-xl-fr-2026";
  const spec = sportContact6(slug, "295/35ZR24", "110", "(Y)");
  assert.equal(spec.part, "0358706");
  assert.equal(spec.gtin13, "4019238007763");
  assert.deepEqual([spec.label, spec.grip, spec.fuel, spec.noise, spec.noiseClass], ["481428","A","D",75,"B"]);
  assert.equal(sportContact6(slug, "295/35ZR24", "110", "Y"), undefined);
  assert.equal(sportContact6(slug, "295/35ZR24", "109", "(Y)"), undefined);
  assert.equal(sportContact6(slug, "295/35ZR23", "110", "(Y)"), undefined);
  assert.equal(sportContact6("other", "295/35ZR24", "110", "(Y)"), undefined);
});
