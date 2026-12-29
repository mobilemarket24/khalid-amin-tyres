import test from "node:test";
import assert from "node:assert/strict";
import { market, marketMeta, localServices, markets, branchItems, tyreRange, brandMeta, sharjahAlignmentRates, alignmentFigures, sharjahAlignmentRequest, sharjahBalancingRequest } from "../src/data/localMarket.ts";
import { getLocalizedRoutes } from "../src/utils/localizedRoutes.ts";

test("Sharjah balancing quotes keep the workshop, wheel count and tax questions in each language", () => {
  for (const ar of [false, true]) {
    const {title, description} = marketMeta("/wheel-balancing-sharjah/", ar);
    const message = sharjahBalancingRequest[ar ? "ar" : "en"];
    assert.match(title, ar ? /الشارقة الصناعية ٤/ : /Sharjah Industrial Area 4/);
    assert.match(description, ar ? /وحدة أو أربع/ : /one or four/);
    assert.match(message, ar ? /الضريبة/ : /VAT/);
    assert.match(message, ar ? /مقاس الجنط/ : /Rim size/);
    assert.doesNotMatch([title, description, message].join(" "), /Dubai|دبي|Al Quoz|القوز/i);
    assert.ok([...title.normalize("NFC")].length <= 65);
    assert.ok([...description.normalize("NFC")].length <= 160);
  }
});
test("Local services have reciprocal language routes and distinct Dubai and Sharjah metadata",()=>{
 const titles=new Set(),descs=new Set();
 for(const ar of [false,true])for(const key of markets){
  const b=market(key,ar);
  assert.equal(b.links.length,key==="dubai"?8:5);
  if(key==="sharjah")assert.ok(!b.links.some(l=>/car-service|battery|dubai/.test(l.url)));
  for(const l of b.links)assert.equal(getLocalizedRoutes(l.url)[ar?"ar":"en"],l.url);
  for(const s of localServices){
   const meta=marketMeta(getLocalizedRoutes(b.path(s)).en,ar);
   assert.ok(meta.title.includes(b.name));
   assert.ok(meta.description.includes(b.name));
   titles.add(meta.title);descs.add(meta.description);
  }
 }
 assert.equal(titles.size,20);assert.equal(descs.size,20);
 assert.equal(marketMeta("/tyres/michelin/",false),null);
});
test("Local listings never promote hidden or cross-branch prices",()=>{
 const item=(price,branch_id,quantity,price_visible=true,availability_status="in_stock")=>({
   product_type:"tyre",price,price_visible,model:"Testing",product_branch_availability:[{branch_id,availability_status,quantity}]
 });
 const list=[item(200,"sharjah",4),item(1,"dubai",4,false),item(480,"dubai",null),item(40,"dubai",0),item(15,"dubai",4,true,"out_of_stock"),item(60,"dubai",3,true,"order_only"),item(799.99,"dubai",4)];
 const dubai=branchItems(list,"dubai");
 assert.deepEqual(tyreRange(dubai),{min:480,max:799.99});
 assert.deepEqual(tyreRange(branchItems(list,"sharjah")),{min:200,max:200});
 assert.match(brandMeta(dubai,"Example",false,true).title,/AED 480/);
 assert.equal(tyreRange([list[1],item(-2,"dubai",4),item(0,"dubai",1)]),undefined);
 assert.equal(tyreRange([{...list[0],product_type:"rim"}]),undefined);
});

test("Sharjah alignment totals include one check and the recheck window is seven days", () => {
  const { check, sedan, crossover, suv, recheckDays } = sharjahAlignmentRates;
  assert.deepEqual([check, sedan, crossover, suv, recheckDays], [39, 99, 119, 129, 7]);
  assert.deepEqual([sedan, crossover, suv].map(total => total - check), [60, 80, 90]);
  for (const ar of [false, true]) {
    const { title, description } = marketMeta("/wheel-alignment-sharjah/", ar);
    const message = sharjahAlignmentRequest[ar ? "ar" : "en"];
    const figures = alignmentFigures(ar);
    assert.equal(figures.sedanBalance, ar ? "٦٠" : "60");
    assert.equal(figures.days, ar ? "٧" : "7");
    for (const key of ["check", "sedan", "crossover", "suv"]) assert.ok(description.includes(figures[key]));
    for (const text of [description, message]) assert.match(text, ar ? /الضريبة/ : /VAT/);
    assert.match(message, ar ? /نفس الزيارة/ : /same visit/);
    assert.doesNotMatch([title, description, message].join(" "), /Dubai|دبي|Al Quoz|القوز/i);
    assert.ok([...description.normalize("NFC")].length <= 160);
    assert.ok([...title.normalize("NFC")].length <= 65);
  }
});
