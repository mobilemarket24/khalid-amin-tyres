import test from "node:test";
import assert from "node:assert/strict";
import { sharjahTyreExample, marketMeta } from "../src/data/localMarket.ts";
const item = (qty, status = "in_stock", branch = "sharjah") => ({
  slug:"pirelli-cinturato-p7-225-40r19-93y-xl-2026", product_type:"tyre", title:"P7", price:"300.50", price_visible:true,
  product_branch_availability:[{branch_id:branch,availability_status:status,quantity:qty}]
});
test("Sharjah price example uses the branch quantity and multiplies the public unit price once",()=>{
  const p = item(4);
  assert.deepEqual(sharjahTyreExample([p]), {title:p.title,slug:p.slug,each:300.5,four:1202});
  assert.equal(sharjahTyreExample([{...p,price:null,price_aed:"128.10"}]).four,512.4);
  for (const r of [item(0),item(3), item(4,"order_only"),item(4,"limited"),item(4,"in_stock","dubai"),item(null),item(4.1),
    {...p,slug:"other"}, {...p,price_visible:false},{...p,price_visible:null},{...p,product_type:"rim"}, ...[null,0,-1,"NaN","12.001"].map(price=>({...p,price}))])
    assert.equal(sharjahTyreExample([r]),null);
  assert.equal(sharjahTyreExample([]),null);
});
test("Sharjah buyer can identify both the shop area and the price basis",()=>{
 const en=marketMeta("/tyres-sharjah/",false), ar=marketMeta("/tyres-sharjah/",true);
 assert.match(en.title,/Tyre Shop in Sharjah Industrial Area 4/);
 assert.match(en.description,/one tyre or four/);
 assert.match(ar.title,/الحبة والطقم/);
 assert.match(ar.description,/الشارقة/);
});

import {fourRimTotal} from "../src/utils/wheelStock.ts";
test("Rim comparison requires an explicit unit price and four in this branch",()=>{
  const rim = {...item(4,"in_stock","dubai"),slug:"rim-1", product_type:"rim",price:"420.25"};
  assert.equal(fourRimTotal(rim,"dubai"),1681);
  assert.equal(fourRimTotal(rim,"sharjah"),null);
  for (const r of [item(4,"in_stock","dubai"),{...rim,price_visible:false}, {...rim,price_visible:null},
    ...[0,null,-1,1.222,1e35].map(price=>({...rim,price})),
    ...[item(null,"in_stock","dubai"),item(3,"in_stock","dubai"),item(4,"limited","dubai"),item(4,"order_only","dubai")]
      .map(d=>({...rim,product_branch_availability:d.product_branch_availability}))])
    assert.equal(fourRimTotal(r,"dubai"),null);
});
