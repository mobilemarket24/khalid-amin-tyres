import test from "node:test";
import assert from "node:assert/strict";
import {wheelStock} from "../src/utils/wheelStock.ts";
const row=(branch_id,quantity,availability_status="in_stock")=>({branch_id,quantity,availability_status});
const stock=(...rs)=>({product_branch_availability:rs});
test("Each 24 inch wheel finish shows only the quantity at the selected store",()=>{
 const a=stock(row("dubai",4),row("sharjah",2,"limited"));
 const b=stock(row("dubai",null,"unknown"),row("sharjah",4,"out_of_stock"));
 assert.equal(wheelStock(a,"dubai",false).label,"4 in stock");
 assert.equal(wheelStock(a,"sharjah",true).label,"المتوفر 2");
 assert.equal(wheelStock(a,"dubai",true).full,true);
 assert.equal(wheelStock(a,"sharjah",false).full,false);
 assert.equal(wheelStock(b,"dubai",false).confirmed,false);
 assert.equal(wheelStock(b,"sharjah",false).label,"Sold out");
 assert.equal(wheelStock(stock(row("dubai",2),row("sharjah",2)),"dubai",false).full,false);
});
test("No unconfirmed set of wheels is promoted",()=>{
 for (const rs of [[],[row("dubai",4,"order_only")],[row("dubai",4,"unknown")],[row("dubai",null)],[row("dubai",0)]]) {
   assert.equal(wheelStock(stock(...rs),"dubai",true).full,false);
   assert.equal(wheelStock(stock(...rs),"dubai",false).confirmed,false);
 }
});
