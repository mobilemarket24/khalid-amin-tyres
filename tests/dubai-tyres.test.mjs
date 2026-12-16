import test from "node:test";
import assert from "node:assert/strict";
import { sizeGroup } from "../src/utils/sizePages.ts";
import { dubaiPrices, dubaiGuide, dubaiExamples, dubaiBrandSets } from "../src/utils/dubaiTyres.ts";
import { brandTips } from "../src/data/brandTips.ts";

function make(slug,brandSlug,price,qty,visible=true) {
  return { slug,brandSlug,brandName:brandSlug,title:brandSlug+" test",model:"Test",price,
    priceVisible:visible,qty };
}
function group(...rows) {
  const sources = new Map(rows.map(p=>[p.slug,{product_branch_availability:[
    {branch_id:"dubai",availability_status:"in_stock",quantity:p.qty},
    {branch_id:"sharjah",availability_status:"in_stock",quantity:4}
  ]}]));
  return sizeGroup("215/55R17",rows,sources);
}
test("Dubai prices exclude hidden, invalid and Sharjah-only items. Four needs local stock",()=>{
  const sizes=[group(make("a","x",1,0),make("b","x",2,4,false),make("c","x",-1,4),
    make("d","x",220,null),make("e","x",230,2),make("f","x",249.99,4))];
  assert.deepEqual(dubaiPrices(sizes).map(x=>[x.each,x.four]),[[220,null],[230,null],[249.99,999.96]]);
  assert.equal(dubaiGuide(sizes,"absent","Absent",false),null);
  const guide=dubaiGuide(sizes,"x","Example",false);
  assert.match(guide.meta.title,/AED 220/);
  assert.doesNotMatch(guide.meta.description,/880/);
  assert.match(dubaiGuide(sizes,"x","Example",true).meta.description,/القوز/);
});
test("Hub examples need two different active brands with four in Dubai",()=>{
  const data = dubaiPrices([group(make("a","zeetex",225,4), make("b","yokohama",315,4),
    make("c","yokohama",340,4),make("d","other",202,3))]);
  assert.deepEqual(dubaiExamples(data,new Set(["zeetex","yokohama"])).map(p=>p.four),[900,1260]);
  assert.equal(dubaiExamples(data,new Set(["yokohama","other"])).length,0);
});
test("Brand comparisons only appear with all required products at this branch",()=>{
  const [a,b] = brandTips.michelin.slugs;
  const guide = (qty,ar=false) => dubaiGuide([group(make(a,"michelin",322,4),make(b,"michelin",500,qty))],"michelin","Michelin",ar);
  assert.equal(guide(0).tip,"");
  assert.equal(guide(null).tip,brandTips.michelin.en);
  assert.equal(guide(4,true).tip,brandTips.michelin.ar);
  assert.equal(guide(4).order.length,2);
});
test("Bilingual editorial references are complete and never mix brands",()=>{
  for (const [brand, tip] of Object.entries(brandTips)) {
    assert.ok(tip.en && tip.ar && tip.slugs.length);
    assert.ok(tip.slugs.every(s=>s.startsWith(brand+"-")));
    assert.equal(new Set(tip.slugs).size,tip.slugs.length);
  }
});

test("Dubai set links pair an exact model and size with its own local total", () => {
  const groups = [
    group(make("sharjah-only", "x", 110, 0), make("limited", "x", 130, 3),
      make("unconfirmed", "x", 140, null), make("other", "y", 220, 4),
      make("bulk", "x", 460, 8), make("hidden", "z", 200, 4, false)),
    {...group({...make("new", "x", 300.25, 4), year:2026, model:"New"},
      {...make("old", "x", 300.25, 4), year:2025}), size:"275/60R20"}
  ];
  const rows = dubaiPrices(groups);
  const sets = dubaiBrandSets([...rows].reverse());
  assert.equal(sets.size, 2);
  assert.equal(sets.get("y").four, 880);
  assert.ok(!sets.has("z"));
  const x = sets.get("x");
  assert.deepEqual([x.item.slug,x.item.model,x.size,x.four],["new","New","275/60R20",1201]);
  for (const ar of [false, true]) assert.deepEqual(dubaiGuide(groups,"x","X",ar).offer, x);
});
test("No set shortcut for kits, hidden prices, missing models, partial stock or unknown quantities", () => {
  const groups = [group(make("partial","x",150,2),make("check","x",180,null),
    {...make("unknown","x",175,4),model:" "},make("hidden","x",200,4,false))];
  assert.equal(dubaiGuide(groups,"x","X",false).offer, undefined);
  const [single] = dubaiPrices([group(make("a","x",400,4))]);
  assert.equal(dubaiBrandSets([{...single,item:{...single.item,kit:{total:2590}}}]).size,0);
});
