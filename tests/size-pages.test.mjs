import test from "node:test";
import assert from "node:assert/strict";
import { reviewedSizes, sizePath, sizeGroup, branchStock } from "../src/utils/sizePages.ts";
import { getLocalizedRoutes } from "../src/utils/localizedRoutes.ts";
import { normalizeTyreSize } from "../src/utils/tyreResultsRoute.ts";

test("One stable URL per reviewed dimension and locale",()=>{
  assert.equal(new Set(reviewedSizes).size,25);
  for(const s of ["",...reviewedSizes]){
    assert.equal(normalizeTyreSize(s),s);
    assert.equal(getLocalizedRoutes(sizePath(true,s)).en,sizePath(false,s));
    assert.equal(getLocalizedRoutes(sizePath(false,s)).ar,sizePath(true,s));
  }
  assert.equal(sizePath(false,normalizeTyreSize("275/60 ZR20")),"/tyres/size/275-60r20/");
  assert.equal(getLocalizedRoutes("/tyres/size/garbage/"),null);
});

const row=(branch_id,quantity,availability_status="in_stock")=>({branch_id,quantity,availability_status});
const stock=(...rows)=>({product_branch_availability:rows});
test("A set must be available from one branch, never pooled across cities",()=>{
  const both=stock(row("sharjah",2),row("dubai",2));
  const sku={slug:"one",priceVisible:true,price:"199.99"};
  const group=data=>sizeGroup("275/60R20",[sku],new Map([["one",data]])).items[0];
  assert.equal(group(both).set,null);
  const split=group(stock(row("dubai",4),row("sharjah",null)));
  assert.equal(split.stock.dubai,"set");
  assert.equal(split.stock.sharjah,"check");
  assert.equal(split.set,799.96);
  assert.equal(group(stock(row("dubai",0))),undefined);
  for (const bad of [row("dubai",4,"out_of_stock"),row("dubai",-1),row("dubai",1.5)]) {
    assert.equal(branchStock(stock(bad),"dubai"),null);
  }
});

test("Private prices, repeated listings and missing products cannot create a size page for search",()=>{
  const skus=["a","b","c","d"].map((slug,i)=>({slug,price:500-i,brandSlug:slug,priceVisible:true}));
  const data=new Map(skus.slice(0,3).map(p=>[p.slug,stock(row("sharjah",4))]));
  const get=()=>sizeGroup("275/60R20",[...skus,skus[0]],data);
  assert.equal(get().indexable,true);
  assert.deepEqual(get().items.map(p=>p.slug),["c","b","a"]);
  skus[2].brandSlug="b";
  assert.equal(get().indexable,false);
  skus[2].brandSlug="c";
  skus[2].priceVisible=false;
  assert.equal(get().indexable,false);
  assert.equal(get().items.at(-1).set,null);
  assert.equal(get().low,499);
  assert.equal(sizeGroup("275/60R20",[],data).indexable,false);
});
