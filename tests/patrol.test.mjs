import { test } from "node:test";
import assert from "node:assert/strict";
import { patrolOptions } from "../src/utils/patrol.ts";
import { patrolRanges, patrolSizes } from "../src/data/patrol.ts";
import { getLocalizedRoutes } from "../src/utils/localizedRoutes.ts";

test("Patrol routes pair languages without changing branches or opening new paths",()=>{
 for(const branch of ["dubai","sharjah"]){
   const en="/tyres-"+branch+"/nissan-patrol/";
   assert.equal(getLocalizedRoutes(en).ar,"/ar"+en);
   assert.equal(getLocalizedRoutes("/ar"+en).en,en);
 }
 assert.equal(getLocalizedRoutes("/rims-dubai/nissan-patrol/"),null);
});

test("Do not infer an LE Platinum City tyre from the grade alone",()=>{
 const size=(family,grade)=>patrolSizes.find(s=>patrolRanges.find(r=>r.generation===family).grades[s]?.includes(grade));
 assert.equal(size("Y62","LE Platinum City"),"275/60R20");
 assert.equal(size("Y63","LE Platinum City"),"275/50R22");
 assert.equal(size("Y63","XE"),"265/70R18");
 for(const r of patrolRanges){
   const names=Object.values(r.grades).flat();
   assert.equal(new Set(names).size,names.length);
 }
});

test("Branch-specific prices, unknown stock, sets and invisible prices",()=>{
 const get=(quantity,availability_status="in_stock",priceVisible=true,price="499.95",branch="dubai")=>patrolOptions(
   [{slug:"example",priceVisible,price}],
   [{slug:"example",product_branch_availability:[{branch_id:"dubai",quantity,availability_status}]}],branch
 )[0];
 assert.equal(get(4).set,1999.8);
 assert.equal(get(1).set,null);
 assert.equal(get(4,"in_stock",false).each,null);
 assert.equal(get(4,"in_stock",false).set,null);
 assert.equal(get(4,"in_stock",true,0).set,null);
 assert.equal(get(null).verify,true);
 assert.equal(get(null).set,null);
 assert.equal(get(0),undefined);
 assert.equal(get(-1),undefined);
 assert.equal(get(4,"out_of_stock"),undefined);
 assert.equal(get(4,"in_stock",true,800,"sharjah"),undefined);
});
