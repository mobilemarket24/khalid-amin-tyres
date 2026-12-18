import assert from "node:assert/strict";
import test from "node:test";
import { sportContact7 } from "../src/utils/sportContact7.ts";

const slug = "continental-sportcontact-7-285-40zr23-111y-xl-fr-2026";

test("SportContact 7 FR attaches the photographed 0314497 label to just the (111Y) variant", () => {
  const spec = sportContact7(slug, "285/40ZR23", "111", "(Y)");
  assert.equal(spec.sku, "KAT-CT-0314497-26");
  assert.equal(spec.part, "0314497");
  assert.equal(spec.gtin13, "4019238282603");
  assert.deepEqual([spec.label, spec.grip, spec.fuel, spec.noise, spec.noiseClass], ["1578083","A","C",75,"B"]);
  assert.equal(spec.source, "https://eprel.ec.europa.eu/fiches/tyres/Fiche_1578083_EN.pdf");
  assert.equal(sportContact7(slug, "285/40ZR23", 111, "(Y)"), spec);
  assert.equal(sportContact7(slug, "285/40ZR23", 111, "Y"), undefined);
  assert.equal(sportContact7(slug, "285/40ZR23", 107, "(Y)"), undefined);
  assert.equal(sportContact7(slug, "285/40ZR22", 111, "(Y)"), undefined);
  assert.equal(sportContact7("another-article", "285/40ZR23", 111, "(Y)"), undefined);
});
