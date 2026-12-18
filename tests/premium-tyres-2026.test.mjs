import test from "node:test";
import assert from "node:assert/strict";
import { premiumTyre } from "../src/utils/premiumTyres2026.ts";
import { premiumCopy } from "../src/utils/premiumTyreCopy.ts";
import { axleSet, suggestedUnits } from "../src/data/staggeredTyres.ts";
import { serviceRating } from "../src/utils/sizeSpecs.ts";

const cases = [
  ["continental-contisportcontact-5-suv-295-40r22-112y-xl-fr-2026",
    "295/40R22",112,"Y","FR","0315744","4019238310436","2077799","BB75B",""],
  ["pirelli-scorpion-zero-asimmetrico-mo1-295-40r22-112w-xl-2026",
    "295/40R22",112,"W","MO1","31369","8019227313697","595888","BB71A",""],
  ["pirelli-p-zero-pz4-hl275-35r23-108y-xl-bmw-star-2026",
    "HL275/35R23",108,"Y","(*)","39542","8019227395426","1069987","DA71B","39543"],
  ["pirelli-p-zero-pz4-hl315-30r23-111y-xl-bmw-star-2026",
    "HL315/30R23",111,"Y","(*)","39543","8019227395433","1069988","DA73B","39542"],
  ["pirelli-p-zero-pz4-285-35zr23-107y-xl-l-2026",
    "285/35ZR23",107,"(Y)","(L)","30569","8019227305692","595796","DB69A","30570"],
  ["pirelli-p-zero-pz4-325-30zr23-109y-xl-l-2026",
    "325/30ZR23",109,"(Y)","(L)","30570","8019227305708","595797","DB70A","30569"],
];

test("2026 tyre labels require the precise size, rating and individual listing", () => {
  for (const [slug,size,load,speed,mark,part,gtin,label,grades,mate] of cases) {
    const ref = premiumTyre(slug,size,load,speed);
    assert.deepEqual([ref.mark,ref.part,ref.gtin13,ref.label],[mark,part,gtin,label]);
    assert.equal(ref.fuel+ref.grip+ref.noise+ref.noiseClass,grades);
    assert.equal(serviceRating(load,speed).kg, Number(ref.kg.replace(",","")));
    assert.equal(premiumTyre(slug,size,String(load),speed).part,part);
    assert.equal(premiumTyre(slug,size,load+1,speed),undefined);
    assert.equal(premiumTyre(slug,size,load,speed==="Y"?"(Y)":"Y"),undefined);
    assert.equal(premiumTyre(slug.replace(/2026$/,"2025"),size,load,speed),undefined);
    if (mate) assert.equal(premiumTyre(slug,size.replace(/^HL/,"").replace("ZR","R"),load,speed),undefined);
    assert.equal(axleSet(slug),undefined);
    assert.equal(suggestedUnits(slug),mate ? "2" : undefined);
    assert.equal(premiumCopy(ref).faqAr.length,2);
    assert.equal(ref.other?.part ?? "",mate);
    if (mate) {
      assert.equal(ref.other.otherPart,part);
      assert.notEqual(ref.axle,ref.other.axle);
      assert.equal(ref.other.mark,mark);
    }
  }
});
