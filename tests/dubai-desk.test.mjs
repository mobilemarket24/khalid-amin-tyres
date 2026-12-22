import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serveCatalogue } from '../pilot/functions/sharjah-stock.mjs';
import { toCatalogue } from '../pilot/site-rows.mjs';
import { offer, productDraft } from '../pilot/sell.mjs';
import { inspect, review } from '../pilot/functions/dubai-review.mjs';
import { topics, destination, domain } from '../pilot/dubai-topics.mjs';
import { readReport } from '../pilot/dubai-view.mjs';
const at=Date.now();
const sh={branch_id:"sharjah",quantity:4,availability_status:"in_stock"};
const db={...sh,branch_id:"dubai",quantity:null};
const p={id:"a",sku:"DU1",slug:"sample",title:"Display tyre",product_type:"tyre",price_visible:true,price:102.25,price_aed:"102.25",status:"active",product_branch_availability:[sh,db]};
const env={KAT_SHARJAH_AI_ORIGIN:"https://example.invalid",KAT_PILOT_OWNER_ID:"xx",KAT_PILOT_SITE_ID:"yy",KAT_CATALOGUE_PUBLISHABLE:"sb_publishable_fixture"};
const ctx={user:{id:"xx"},site:{id:"yy"}};
const req=(mode="dubai-catalogue",topic="rims",method="GET")=>new Request(env.KAT_SHARJAH_AI_ORIGIN,{headers:{"x-kat":mode,"x-topic":topic},method});
test("Dubai never fills a missing count from another branch",()=>{
  const r=toCatalogue([p],at,"dubai").rows[0];
  assert.equal(r.siteQty,null);assert.equal(offer(r,4,at).canQuote,false);
  assert.match(productDraft(r,4,"en",at),/Dubai/);assert.match(productDraft(r,4,"ar",at),/دبي/);
  assert.equal(toCatalogue([p],at,"sharjah").rows.length,0);
  assert.throws(()=>toCatalogue([p],at,"other"));
  assert.equal(toCatalogue([{...p,product_branch_availability:[sh]}],at,"dubai").rows.length,0);
  assert.equal(toCatalogue([{...p,product_branch_availability:[db,db]}],at,"dubai").rows.length,0);
});
test("Dubai estimates state their own city in both languages",()=>{
  const row=toCatalogue([{...p,product_branch_availability:[sh,{...db,quantity:2}]}],at,"dubai").rows[0];
  assert.match(productDraft(row,2,"en",at),/Dubai website lists AED 102.25.*204.5/);
  assert.match(productDraft(row,2,"ar",at),/دبي.*204.5/);
  assert.doesNotMatch(productDraft(row,4,"en",at),/AED|Sharjah/);
});
test("Dubai endpoint constrains branch and request mode",async()=>{
  let seen;
  const upstream=async(u,o)=>{seen=[new URL(u),o.method];return Response.json([p],{headers:{"Content-Range":"0-0/1"}})};
  assert.equal((await serveCatalogue(req(),ctx,env,upstream)).status,403);
  assert.equal((await serveCatalogue(req("sharjah-catalogue"),ctx,env,upstream,"dubai")).status,403);
  assert.equal((await serveCatalogue(req(),{},env,upstream,"dubai")).status,403);
  assert.equal((await serveCatalogue(req("dubai-catalogue","rims","POST"),ctx,env,upstream,"dubai")).status,405);
  assert.equal(seen,undefined);
  const data=await (await serveCatalogue(req(),ctx,env,upstream,"dubai")).json();
  assert.equal(data.city,"dubai");assert.equal(data.rows[0].siteQty,null);
  assert.equal(seen[0].searchParams.get("product_branch_availability.branch_id"),"eq.dubai");
  assert.equal(seen[1],"GET");
});
function markup(t,lang){
  const path=l=>domain+destination(t,l);
  return '<html lang="'+lang+'-AE" dir="'+(lang==="ar"?"rtl":"ltr")+'"><head><title>Wheels &amp; tyres</title>'+
   '<meta name="description" content="Dubai"><link rel="canonical" href="'+path(lang)+'">'+
   ["en","ar"].map(code=>'<link rel="alternate" hreflang="'+code+'" href="'+path(code)+'">').join("")+
   '</head><body><h1>Sample</h1><script>ignore()</script></body></html>';
}
test("audit detects duplicate headings, wrong canonical and noindex",()=>{
  for (const t of topics)for (const lang of ["en","ar"]){
    const html=markup(t,lang);const data=inspect(html,"",t,lang);
    assert(Object.values(data.checks).every(Boolean));assert.equal(data.title,"Wheels & tyres");
    const bad=inspect(html.replace("canonical","other").replace("<h1>","<h1>Title</h1><h1>"),"noindex",t,lang);
    assert.equal(Object.values(bad.checks).filter(x=>!x).length,3);
  }
});
test("SEO checks only known page pairs, no proxy requests or writes",async()=>{
  const calls=[];const send=async (u,o)=>{calls.push([u,o.method,o.redirect]);return new Response(markup(topics[0],u.includes("/ar/")?"ar":"en"),{headers:{"Content-Type":"text/html"}})};
  for(const [r,c,status] of [[req("dubai-review","https://example.org"),ctx,400],[req("dubai-review","rims","POST"),ctx,405],[req("dubai-review"),{},403],[req(),ctx,403]]){
    assert.equal((await review(r,c,env,send)).status,status);
  }
  assert.equal(calls.length,0);
  const res=await review(req("dubai-review"),ctx,env,send);
  assert.equal(res.status,200);assert.deepEqual(calls,["/rims-dubai/","/ar/rims-dubai/"].map(path=>[domain+path,"GET","error"]));
  assert.doesNotMatch(await res.text(),/ignore|<script/);
  assert.equal((await review(req("dubai-review"),ctx,env,()=>new Response("not found",{status:404}))).status,503);
});
test("rejects incomplete or non-Dubai report inputs",()=>{
  assert.throws(()=>readReport("hello"));
  assert.throws(()=>readReport('<script type="application/json" id="dubai-data">{"v":1,"pages":[]}</script>'));
});
