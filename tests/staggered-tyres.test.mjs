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

import { axleInfo, isAxleSingle, isUrusSet, urus2026, urusSingles2026 } from "../src/data/staggeredTyres.ts";
import { branchSizeQuotes } from "../src/utils/sizePages.ts";
test("Urus axle cards never quote four identical tyres or cross production years",()=>{
  const catalogue = [];
  for(const [year,kit,singles,front,rear] of [[2025,urus,urusSingles,3100,3500],[2026,urus2026,urusSingles2026,3300,3800]]){
    const common = {...row,manufacture_year:year,product_branch_availability:row.product_branch_availability.map(a=>({...a,quantity:4}))};
    catalogue.push({...common,slug:kit.slug,price:2*(front+rear),title:"Urus set "+year,size_display:"285/35R23 + 325/30R23",
      product_branch_availability:row.product_branch_availability.map(a=>({...a,quantity:2}))});
    assert.ok(isUrusSet(kit.slug) && !isAxleSingle(kit.slug));
    for(const [i,axle] of kit.axles.entries()){
      const info=axleInfo(singles[i]);
      assert.deepEqual([info.side,info.year,info.kitSlug,info.mate],[i?"rear":"front",year,kit.slug,singles[1-i]]);
      catalogue.push({...common,slug:singles[i],title:axleMark(axle),size_display:axle.size,load_index:axle.load,speed_rating:axle.speed,price:i?rear:front});
    }
  }
  const {matches}=buildTyreSizeIndex(catalogue);
  for(const [i,{size}] of urus.axles.entries()){
    const group=sizeGroup(size,matches[size],new Map(catalogue.map(p=>[p.slug,p])));
    assert.equal(group.items.length,4);
    assert.ok(group.items.every(p=>p.set===null));
    for(const city of ["sharjah","dubai"]){
      const quotes=branchSizeQuotes(group.items,city,"axle");
      assert.deepEqual(quotes.map(q=>[q.item.slug,q.qty,q.total]).sort(),[
        [urusSingles[i],2,i?7000:6200],[urusSingles2026[i],2,i?7600:6600],
        [urus.slug,1,13200],[urus2026.slug,1,14200]
      ].sort());
    }
  }
});
test("Only identified singles default to a pair; other tyres of the same size are unaffected",()=>{
  for (const sku of [
    "pirelli-p-zero-pz4-275-35r22-104y-bmw-star-2025",
    "pirelli-p-zero-pz4-hl315-30r23-111y-xl-bmw-star-2026",
    "continental-ecocontact-6-q-285-40r23-107y-mo-contisilent-fr-2026",
    "pirelli-p-zero-285-35r22-106y-xl-porsche-n0-2025",
  ]) {
    assert.equal(suggestedUnits(sku),"2");
    assert.equal(axleInfo(axleInfo(sku).mate).mate,sku);
    assert.equal(axleInfo(sku).kitSlug,axleInfo(axleInfo(sku).mate).kitSlug);
  }
  assert.equal(isAxleSingle("continental-sportcontact-7-285-40zr23-111y-xl-fr-2026"),false);
});

import { matchedKits } from "../src/data/matchedKits.ts";
import { axleSet, matchedKit } from "../src/data/staggeredTyres.ts";
import { tyreSearchCopy } from "../src/utils/tyreSearchCopy.ts";
test("BMW, Mercedes and Porsche sets keep their own production year, OE mark, price and stock on both axles", () => {
  const expected = [
    ["bmw",2025,1475,1500,5950,["275/35R22 104Y","315/30R22 107Y"]],
    ["bmw",2026,2675,2990,11330,["HL275/35R23 108Y XL","HL315/30R23 111Y XL"]],
    ["gls",2026,3250,3300,13100,["285/40R23 107Y","325/35R23 111Y"]],
    ["porsche",2025,1300,1300,5200,["285/35R22 106Y XL","315/30R22 107Y"]],
  ];
  assert.equal(new Set(matchedKits.flatMap(k=>k.singles)).size,8);
  for (const [family,year,front,rear,total,marks] of expected) {
    const kit=matchedKits.find(k=>k.family===family && k.year===year);
    const {slug,axles,singles}=kit;
    assert.equal(matchedKit(slug),kit);
    assert.equal(suggestedUnits(slug),"1");
    assert.deepEqual(axleSet(slug).axles.map(axleMark),marks);
    const product={...row,slug,price:2*(front+rear),title:kit.name,manufacture_year:year,
      size_display:axles.map(a=>a.size).join(" + "),
      product_branch_availability:row.product_branch_availability.map(a=>({...a,quantity:year===2025?null:2}))};
    const {matches}=buildTyreSizeIndex([product]);
    for(const [i,axle] of axles.entries()){
      assert.equal(matchedKit(singles[i]),undefined);
      assert.deepEqual(axleInfo(singles[i]),{family,year,side:i?"rear":"front",mate:singles[1-i],kitSlug:slug});
      const group=sizeGroup(axle.size,matches[axle.size],new Map([[slug,product]]));
      const [entry]=group.items;
      assert.equal(Boolean(entry.xl),marks[i].endsWith(" XL"));
      assert.equal(entry.each,null);
      assert.equal(entry.kit.total,total);
      for(const branch of ["sharjah","dubai"]){
        const [quote]=branchSizeQuotes(group.items,branch,"axle");
        assert.deepEqual([quote.qty,quote.total,!!quote.check],[1,total,year===2025]);
      }
    }
    for(const ar of [true,false]){
      const copy=tyreSearchCopy(product,ar);
      assert.ok(copy.title.includes(String(year)) && copy.title.includes(kit.mark));
      for(const a of axles) assert.ok(copy.description.includes(a.size));
      assert.ok(copy.description.includes(total.toLocaleString("en-US")));
      assert.equal(!!copy.checkStock,year===2025);
    }
  }
});
