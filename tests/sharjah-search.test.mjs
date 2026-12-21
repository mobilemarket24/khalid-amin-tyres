import test from "node:test";
import assert from "node:assert/strict";
import { sharjahSearch } from "../scripts/sharjah-search.mjs";
const site = "https://khalidamintyres.com";
const row = { page: site+"/tyres-sharjah/", country:"United Arab Emirates", search_type:"web", impressions:50, clicks:0, position:18 };
const run = (...data) => sharjahSearch({data,total_rows:data.length});
test("report has UAE Web pages only, preserves languages and separates missing pages", () => {
  const result=run(row,{...row,page:site+"/ar/tyres-sharjah/",clicks:1},{...row,country:"Oman"},{...row,search_type:"image"},
    ...["/tyres-dubai/","/tyres-sharjah/?units=4","/admin/sharjah/"].map(p=>({...row,page:site+p})),{...row,page:"https://example.org/tyres-sharjah/"});
  assert.deepEqual(result.pageTotals,{impressions:100,clicks:1,ctrPercent:1});
  assert.deepEqual(result.review,["/tyres-sharjah/"]);
  assert.ok(result.missing.includes("/ar/rims-sharjah/"));
  assert.equal(run().pageTotals.ctrPercent,null);
});
test("reject incomplete, duplicated or wrongly grouped data",()=>{
  assert.throws(()=>sharjahSearch({data:[row],total_rows:2}));
  assert.throws(()=>run(row,row));
  assert.throws(()=>run({...row,query:"example"}));
  assert.throws(()=>run({...row,clicks:-1}));
});
