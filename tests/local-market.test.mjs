import test from "node:test";
import assert from "node:assert/strict";
import { market, marketMeta, localServices, markets, branchItems, tyreRange, brandMeta } from "../src/data/localMarket.ts";
import { getLocalizedRoutes } from "../src/utils/localizedRoutes.ts";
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
