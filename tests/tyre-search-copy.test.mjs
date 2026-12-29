import test from "node:test";
import assert from "node:assert/strict";
import { tyreSearchCopy } from "../src/utils/tyreSearchCopy.ts";
import { vehicleCheck, vehicleExamples } from "../src/utils/tyreVehicles.ts";
import { urus } from "../src/data/staggeredTyres.ts";

const stock = (branch_id, quantity) => ({branch_id,quantity,availability_status:"in_stock"});
const fresh = {
  slug:"new-tyre", title:"Example Test 275/60R20 115H", brands:{name:"Example",slug:"example"},
  model:"Test", size_display:"275/60R20", load_index:"115", speed_rating:"H",
  manufacture_year:2026, price:"735.50", product_branch_availability:[stock("sharjah",2),stock("dubai",0)],
};
for (const ar of [false,true]) {
  const copy = data => tyreSearchCopy({...fresh,...data},ar);
  test("brand, size, car, current branch and public price at publish "+ar,()=>{
    const page=copy({});
    assert.match(page.title,/Example Test 275\/60R20 115H/);
    assert.match(page.description,ar?/735\.5 درهم للإطار الواحد في الشارقة/:/AED 735\.5 per tyre in Sharjah/);
    assert.doesNotMatch(page.description,/Dubai|دبي/);
    assert.match(page.description,ar?/نيسان باترول/:/Nissan Patrol/);
    assert.match(page.vehicle.version,/Y63/);
    const changed=copy({price:1000,product_branch_availability:[stock("dubai",4)]});
    assert.match(changed.description,/1,000/);
    assert.doesNotMatch(changed.description,/735|الشارقة|Sharjah/);
    assert.notEqual(page.title,copy({manufacture_year:2025}).title);
  });
  test("unconfirmed stock, private prices and missing year "+ar,()=>{
    const listing=copy({price_visible:false,manufacture_year:null});
    assert.doesNotMatch(listing.title+listing.description,/735|درهم|AED|2026/);
    assert.match(copy({product_branch_availability:[stock("dubai",null)]}).description,ar?/تأكّد من التوفر/:/Confirm stock/);
    assert.doesNotMatch(copy({product_branch_availability:[]}).description,/Dubai|دبي|Sharjah|الشارقة/);
  });
  test("axle sets are priced once, no generic fitment "+ar,()=>{
    const page=tyreSearchCopy({...fresh,slug:urus.slug,price:13200},ar,"urus");
    assert.match(page.description,/13,200/);
    assert.match(page.description,ar?/للطقم/:/per set of 4/);
    assert.doesNotMatch(page.description,/52,800|per tyre|للإطار الواحد/);
    assert.match(page.description,/285\/35ZR23/);
    assert.match(page.description,/325\/30ZR23/);
    assert.match(page.description,/SE/);
  });
}
test("no unrelated cars for generic, unreviewed, LT, non-XL or conflicting OE products",()=>{
  assert.equal(vehicleCheck({size:"295/28R26",cars:["May fit selected models"]},false),undefined);
  assert.equal(vehicleCheck({size:"LT275/60R20"},false),undefined);
  assert.equal(vehicleCheck({size:"235/35ZR20",title:"Tyre Porsche N0"},false),undefined);
  assert.equal(vehicleCheck({size:"255/45R19",title:"Tyre 104W"},false),undefined);
  assert.equal(vehicleCheck({size:"295/28R26",cars:["BMW X5"]},false).name,"BMW X5");
  assert.ok(vehicleExamples("235/35R20",false).some(row=>row.version.includes("front")));
  assert.ok(vehicleExamples("275/30R20",true).some(row=>row.version.includes("خلفي")));
});
test("keep the variant, approval and service description intact",()=>{
  const copy=tyreSearchCopy({...fresh,title:"Test 235/35ZR20 (92Y) XL N0",size_display:"235/35ZR20",load_index:92,speed_rating:"(Y)"},false);
  assert.match(copy.title,/235\/35ZR20 \(92Y\) XL N0/);
  assert.equal(copy.vehicle,undefined);
});

import { scorpionLRSlug, isScorpionLR } from "../src/utils/scorpionZeroLR.ts";
import { oeStock } from "../src/data/pirelliOE.ts";
test("The Land Rover Scorpion has a plain Y, PNCS, and a live per-tyre offer in both languages", () => {
  const p = {...fresh,slug:scorpionLRSlug, title:"Pirelli Scorpion Zero All Season 285/40R23 111Y XL LR PNCS · 2026",
    size_display:"285/40R23", model:"Scorpion Zero All Season LR PNCS", brands:{name:"Pirelli",slug:"pirelli"},
    load_index:"111",speed_rating:"Y",price:2150,price_visible:true,
    product_branch_availability:[stock("sharjah",6),stock("dubai",6)]};
  assert.equal(isScorpionLR(p),true);
  assert.equal(isScorpionLR({...p,speed_rating:"(Y)"}),false);
  assert.equal(isScorpionLR({...p,title:p.title.replace("PNCS","NCS")}),false);
  assert.equal(isScorpionLR({...p,manufacture_year:2025}),false);
  assert.equal(oeStock.filter(r=>r[0]==="landrover" && r[1]==="LR" && r[4]===p.slug).length,1);
  for (const ar of [false,true]) {
    const {title,description}=tyreSearchCopy(p,ar);
    for(const field of [title,description]) {
      assert.match(field,/285\/40R23 111Y XL LR PNCS/);
      assert.match(field,/2,150/);
      assert.doesNotMatch(field,/\bNCS\b/);
    }
    assert.match(description,ar?/دبي والشارقة/:/Dubai and Sharjah/);
    assert.match(tyreSearchCopy({...p,price:2240},ar).description,/2,240/);
    assert.doesNotMatch(tyreSearchCopy({...p,price_visible:false},ar).description,/2,150/);
  }
});

test("ROX 21-inch size references are scoped to the specified ELECT tyre", () => {
  const p = {...fresh, slug:"pirelli-scorpion-ms-elect-275-45r21-110y-xl-2026",
    title:"Pirelli Scorpion MS ELECT 275/45R21 110Y XL", model:"Scorpion MS ELECT",
    brands:{slug:"pirelli",name:"Pirelli"}, size_display:"275/45R21", load_index:"110",speed_rating:"Y"};
  for (const ar of [false,true]) {
    const result = tyreSearchCopy(p, ar);
    assert.match(result.description,ar ? /روكس 01 أو أداماس/ : /ROX 01 or ROX ADAMAS/);
    assert.equal(result.vehicle.roxReferences.length,2);
    assert.match(result.vehicle.note,/110Y XL/);
    assert.match(result.title,/735[.]5/);
    assert.equal(result.title.match(/ELECT/g)?.length,1);
    const repriced=tyreSearchCopy({...p,price:1111},ar);
    assert.match(repriced.description,/1,111/);
    for (const other of [{title:p.title+" PNCS"},{size_display:"275/45R20"},{model:"Scorpion Zero"}]) {
      assert.ok(!tyreSearchCopy({...p,...other},ar).vehicle?.roxReferences);
    }
  }
});
