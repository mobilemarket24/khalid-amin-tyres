import assert from "node:assert/strict";
import test from "node:test";
import { startingOffers } from "../src/utils/sizeOffers.ts";
import { sizeGroup } from "../src/utils/sizePages.ts";
import { brandComparison } from "../src/utils/brandComparison.ts";
import { brandTips } from "../src/data/brandTips.ts";
import { readCatalogueUrl } from "../src/utils/catalogueState.mjs";
import { urusSingles, urus } from "../src/data/staggeredTyres.ts";
import { rimGuide } from "../src/data/rimGuides.ts";

const rows = (dubai,sharjah) => ({product_branch_availability:[
  {branch_id:"dubai",quantity:dubai,availability_status:"in_stock"},
  {branch_id:"sharjah",quantity:sharjah,availability_status:"in_stock"},
]});
const tyre = (slug, brandName, model, year, price) => ({
  slug, brandSlug:brandName.toLowerCase(),brandName,model,year,title:brandName+" "+model,priceVisible:true,price,load:115,speed:"H"
});
test("Directory binds both amounts to the original listings when cheapest stock does not cover a set",()=>{
  const a=tyre("a","Michelin","Primacy",2025,250.25);
  const b=tyre("b","Bridgestone","Dueler",2026,315.50);
  const group=sizeGroup("275/60R20",[a,b],new Map([["a",rows(null,2)],["b",rows(4,1)]]));
  const en=startingOffers(group.items,false),ar=startingOffers(group.items,true);
  for(const v of [en,ar]){
    assert.equal(v.unit.each,250.25);
    assert.equal(v.set.set,1262);
    assert.equal(v.different,true);
    assert.match(v.unitLabel,/Primacy 115H 2025/);
    assert.match(v.setLabel,/Dueler 115H 2026/);
  }
  assert.match(en.unitLabel,/Michelin/);
  assert.match(ar.unitLabel,/ميشلان/);
  assert.match(ar.setLabel,/بريدجستون/);
  assert.equal(en.setBranch,"Dubai only");
  assert.equal(ar.setBranch,"دبي فقط");
});
test("Identical prices still distinguish two years and hidden prices never supply a label",()=>{
  const a=tyre("a","Bridgestone","Dueler",2026,500);
  const b={...a,slug:"b",year:2025};
  const get=()=>startingOffers(sizeGroup("275/60R20",[a,b],new Map([["a",rows(null,null)],["b",rows(4,4)]])).items,false);
  assert.match(get().unitLabel,/2026/);
  assert.match(get().setLabel,/2025/);
  a.priceVisible=false;
  assert.equal(get().different,false);
  assert.equal(get().unit.slug,"b");
  b.priceVisible=false;
  assert.equal(get().unit,undefined);
  assert.equal(get().set,undefined);
  assert.equal(get().unitLabel,"");
});
test("Axle pairs and staggered kits cannot be quoted as four identical tyres",()=>{
  const a=tyre(urusSingles[0],"Pirelli","P ZERO",2025,2000);
  const kit={...a,slug:urus.slug,kit:{...urus,total:9000},stock:{dubai:"set",sharjah:"check"}};
  const group=sizeGroup("285/35R23",[kit,a],new Map([[a.slug,rows(4,4)],[kit.slug,rows(1,null)]]));
  const quotes=startingOffers(group.items,true);
  assert.equal(quotes.set,undefined);
  assert.equal(quotes.pair.pair,4000);
  assert.equal(quotes.unit.slug,a.slug);
  assert.equal(group.items.find(x=>x.kit).kit.total,9000);
});
test("Reviewed brand comparisons pick only live matching variants and keep selections out of query strings",()=>{
  for(const slug of ["bridgestone","michelin"]){
    const slugs=brandTips[slug].slugs;
    const size=slug==="bridgestone"?"275/60R20":"255/30R19";
    const items=slugs.map((key,i)=>tyre(key,slug,slug==="bridgestone"?"Dueler H/T D684":i?"Pilot Sport 4 S Run Flat":"Pilot Sport 4 S",2025+i,500));
    const group=sizeGroup(size,items,new Map(slugs.map(key=>[key,rows(4,null)])));
    for(const ar of [true,false]){
      const comparison=brandComparison([group],slug,ar);
      assert.ok(comparison.href.startsWith(ar?"/ar/tyres/size/":"/tyres/size/"));
      assert.ok(!comparison.href.includes("?"));
      assert.equal(readCatalogueUrl(comparison.href).searchParams.get("compare"),slugs.join(","));
    }
    assert.equal(brandComparison([{...group,indexable:false}],slug,false),undefined);
    group.items[0].stock.sharjah=null;
    assert.equal(brandComparison([group],slug,true),undefined);
    group.items.shift();
    assert.equal(brandComparison([group],slug,false),undefined);
  }
});
test("Lexus UAE examples remain tied to their respective trims",()=>{
  const guide=rimGuide("rim","lexus");
  assert.deepEqual(guide.specs.map(s=>[s.label[0].split(" ")[0],s.wheel]),[["Overtrail","18″"],["Prestige","20″"],["F","22″"]]);
});
