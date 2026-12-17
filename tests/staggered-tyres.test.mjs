import {test} from "node:test";
import assert from "node:assert/strict";
import {buildTyreSizeIndex} from "../src/lib/tyreSizes.ts";
import {sizeGroup} from "../src/utils/sizePages.ts";
import {compareGroups} from "../src/utils/tyreComparison.ts";
import {tyreRange} from "../src/data/localMarket.ts";
import {tyreStock} from "../src/utils/tyreStock.ts";
import {orderQuantities, orderQuote} from "../src/utils/tabbyEstimate.ts";

const slug = "yokohama-bluearth-gt-ae51-225-40r19-255-35r19-set-2026";
const row = {slug, product_type:"tyre", title:"BluEarth-GT AE51", status:"active",
  price:2590, price_visible:true, size_display:"225/40R19 + 255/35R19",
  product_branch_availability:["dubai","sharjah"].map(branch_id=>({branch_id,availability_status:"in_stock",quantity:1}))};

test("One kit SKU appears for both axles without creating individual tyre prices",()=>{
 const {matches}=buildTyreSizeIndex([row]);
 assert.deepEqual(Object.keys(matches),["225/40R19","255/35R19"]);
 for (const [size,rating] of [["225/40R19","93W"],["255/35R19","96W"]]) {
   const group=sizeGroup(size,matches[size],new Map([[slug,row]]));
   const [p]=group.items;
   assert.equal(p.slug,slug);
   assert.equal(p.rating,rating);
   assert.equal(p.kit.total,2590);
   assert.equal(group.indexable,true);
   assert.deepEqual([p.each,p.price,p.pair,p.set,group.low],[null,null,null,null,undefined]);
   assert.deepEqual(p.stock,{sharjah:"set",dubai:"set"});
   assert.deepEqual(orderQuantities(1,false),[1]);
   const branch={stock:1,tabby:true};
   assert.equal(orderQuote(259000,1,branch,false).total,259000);
   assert.equal(orderQuote(259000,4,branch,false),null);
 }
 assert.equal(tyreRange([row]),undefined);
 assert.equal(compareGroups(matches).has(slug),false);
});
test("Check quantity and hidden prices without inflating regular tyre stock",()=>{
 const item={...row,price_visible:false,product_branch_availability:[{branch_id:"dubai",availability_status:"in_stock",quantity:0},{branch_id:"sharjah",availability_status:"limited",quantity:null}]};
 assert.deepEqual(tyreStock(item),{sharjah:"check",dubai:null});
 assert.equal(buildTyreSizeIndex([item]).matches["255/35R19"][0].kit.total,null);
 assert.deepEqual(tyreStock({...row,slug:"single-tyre"}),{dubai:"limited",sharjah:"limited"});
 assert.deepEqual(buildTyreSizeIndex([{...row,status:"draft"}]).matches,{});
});

import { urus, urusSingles, axleMark, suggestedUnits } from "../src/data/staggeredTyres.ts";
test("Urus search links both sizes to one kit without replacing axle offers",()=>{
  const kit={...row,slug:urus.slug,price:13200,title:"Pirelli Urus",size_display:"285/35R23 + 325/30R23",
    product_branch_availability:row.product_branch_availability.map(s=>({...s,quantity:2}))};
  const singles=urus.axles.map((a,i)=>({...row,slug:urusSingles[i],title:axleMark(a),size_display:a.size,
    load_index:a.load,speed_rating:a.speed,price:i?3500:3100,
    product_branch_availability:row.product_branch_availability.map(s=>({...s,quantity:4}))}));
  const catalog=[kit,...singles];
  const {tree,matches}=buildTyreSizeIndex(catalog);
  assert.ok(tree["325"]["30"].includes(23) && tree["285"]["35"].includes(23));
  for (const [i,a] of urus.axles.entries()) {
    const group=sizeGroup(a.size,matches[a.size],new Map(catalog.map(p=>[p.slug,p])));
    assert.equal(group.indexable,true);
    assert.equal(group.items.length,2);
    const offer=group.items.find(p=>p.kit);
    const tyre=group.items.find(p=>!p.kit);
    assert.equal(offer.rating,i?"(109Y)":"(107Y)");
    assert.equal(axleMark(a),i?"325/30ZR23 (109Y) XL":"285/35ZR23 (107Y) XL");
    assert.deepEqual([offer.each,offer.pair,offer.set,offer.kit.total],[null,null,null,13200]);
    assert.equal(tyre.pair,i?7000:6200);
    assert.equal(suggestedUnits(tyre.slug),"2");
    assert.equal(suggestedUnits(offer.slug),"1");
  }
  assert.equal(tyreRange([kit]),undefined);
  const branch={stock:2,tabby:true};
  assert.deepEqual(orderQuote(1320000,1,branch,false).payments,[330000,330000,330000,330000]);
  assert.equal(orderQuote(1320000,2,branch,false).total,2640000);
  assert.equal(orderQuote(1320000,4,branch,false),null);
});
