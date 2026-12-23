import test from 'node:test';
import assert from 'node:assert/strict';
import {serveCatalogue} from '../pilot/functions/sharjah-stock.mjs';
import {toCatalogue} from '../pilot/site-rows.mjs';
import {selectOffers,offer,productDraft,siteTTL} from '../pilot/sell.mjs';

const now=Date.now(), origin="https://sandbox.invalid";
const env={KAT_SHARJAH_AI_ORIGIN:origin,KAT_PILOT_OWNER_ID:"owner",KAT_PILOT_SITE_ID:"sandbox",KAT_CATALOGUE_PUBLISHABLE:"sb_publishable_fixture"};
const context={user:{id:"owner"},site:{id:"sandbox"}};
const req=(method="GET",extra={},q="")=>new Request(origin+"/stock"+q,{method,headers:{"x-kat":"sharjah-catalogue",...extra}});
const sharjah={branch_id:"sharjah",quantity:4,availability_status:"in_stock"};
const other={...sharjah,branch_id:"dubai",quantity:20};
const raw={id:"sample",sku:"EXAMPLE",status:"active",title:"Example 265/55R19 2026",model:"Example",
  slug:"sample-2026",product_type:"tyre",size_display:"265/55R19",manufacture_year:2026,private_note:"never return this",
  price:"112.25000",price_aed:"112.25",price_visible:true,product_branch_availability:[other,sharjah]};
const row=toCatalogue([raw],now).rows[0];

test("restricted to one site, user, origin and purpose",async()=>{
  for(const [r,c] of [[req(),{}],[req(),{...context,user:{id:"other"}}],[req(),{...context,site:{id:"other"}}],
     [req("GET",{Origin:"https://foreign.invalid"}),context],[req("GET",{"sec-fetch-site":"cross-site"}),context],
     [req("GET",{"x-kat":"different"}),context],[req("GET",{},"?branch=dubai"),context]]) {
    assert.equal((await serveCatalogue(r,c,env,assert.fail)).status,403);
  }
});
test("all writes denied before network access",async()=>{
  for(const verb of ["POST","PATCH","PUT","DELETE"])assert.equal((await serveCatalogue(req(verb),context,env,assert.fail)).status,405);
});
test("only a public scoped GET, no client headers, no private fields in response",async()=>{
  let upstream;
  const result=await serveCatalogue(req("GET",{"Authorization":"test","cookie":"secret"}),context,env,async(url,o)=>{
    upstream=[new URL(url),o];
    return Response.json([raw],{headers:{"Content-Range":"0-0/1"}});
  });
  const [url,o]=upstream;
  assert.equal(o.method,"GET");assert.equal(o.redirect,"error");assert.equal(o.body,undefined);
  assert.equal(url.searchParams.get("product_branch_availability.branch_id"),"eq.sharjah");
  assert.equal(url.searchParams.get("price_visible"),"eq.true");
  assert.equal(url.searchParams.get("status"),"eq.active");
  assert.equal(o.headers.apikey,env.KAT_CATALOGUE_PUBLISHABLE);
  assert.doesNotMatch(JSON.stringify(o),/secret|Authorization/);
  assert.equal(result.status,200);assert.match(result.headers.get("cache-control"),/no-store/);
  const payload=await result.json();assert.equal(payload.rows[0].siteQty,4);
  assert.doesNotMatch(JSON.stringify(payload),/never return|publishable|other|dubai/);
});
test("reject privileged keys and partial or invalid feeds",async()=>{
  let calls=0;
  const blocked=await serveCatalogue(req(),context,{...env,KAT_CATALOGUE_PUBLISHABLE:"invalid"},()=>{calls++});
  assert.equal(blocked.status,503);assert.equal(calls,0);
  for(const res of [Response.json([raw],{headers:{"Content-Range":"0-0/2"}}),new Response("Login"),Response.json({},{status:403})])
    assert.equal((await serveCatalogue(req(),context,env,()=>res)).status,503);
});
test("other branches, duplicate branch rows, inactive, hidden and DU excluded",()=>{
  for(const delta of [{product_branch_availability:[other]},{product_branch_availability:[sharjah,sharjah]},
     {status:"draft"},{price_visible:false},{sku:"du-100"}])assert.equal(toCatalogue([{...raw,...delta}],now).rows.length,0);
  assert.throws(()=>toCatalogue([raw,raw],now));
});
test("exact fils, mixed-script sizes, and limited stock",()=>{
  assert.equal(selectOffers([row],{query:"٢٦٥/٥٥/١٩",qty:3},now)[0].totalFils,33675);
  assert.equal(offer({...row,siteStatus:"limited",siteQty:2},2,now).totalFils,22450);
  assert.match(productDraft(row,4,"en",now),/AED 449\./);
  assert.match(productDraft(row,2,"ar",now),/224.5 درهم/);
});
test("never extrapolate an unknown, low or unavailable count",()=>{
  for(const delta of [{siteQty:null},{siteQty:0},{siteQty:3},{siteStatus:"order_only"},{siteStatus:"out_of_stock"},{siteQty:-1}]) {
    const r={...row,...delta};assert.equal(offer(r,4,now).totalFils,null);
    assert.doesNotMatch(productDraft(r,4,"ar",now),/درهم/);
  }
  for(const q of [0,5,1.5,null,"4"])assert.equal(offer(row,q,now).canQuote,false);
});
test("expired prices, partial sets and conflicting fields produce no quotation",()=>{
  const conflict=toCatalogue([{...raw,price:"120"}],now).rows[0];
  assert.equal(conflict.priceFils,null); assert.equal(conflict.priceConflict,true);
  assert.equal(offer({...row,fourOnly:true},2,now).canQuote,false);
  assert.equal(offer({...row,kind:"kit",unit:"check"},1,now).canQuote,false);
  for(const time of [now+siteTTL,now-61000])assert.doesNotMatch(productDraft(row,1,"en",time),/AED/);
});

import {parseEnquiry} from "../pilot/enquiry.mjs";
test("complete plain requests are accepted but unsupported qualifications cannot be stripped",()=>{
  assert.equal(parseEnquiry("I need 4 tyres 275/60R20 in Sharjah","sharjah",[row]).qty,4);
  assert.equal(parseEnquiry("ابغي ٢ تواير ٢٧٥/٦٠/٢٠ بالشارقة","sharjah",[row]).size,"275/60R20");
  for(const extra of ["only if foam","N1 N0","or 275/65R20","GMC","Dubai","run flat","XL XL"]){
    assert.equal(parseEnquiry("4 tyres 275/60R20 "+extra,"sharjah",[row]),null);
  }
});
test("conflicting source years cannot become customer claims, even with a matching title",()=>{
  for(const city of ["sharjah","dubai"]){
    const record=tire_year=>toCatalogue([{...raw,tire_year}],now,city).rows[0];
    assert.equal(offer(record("2026"),4,now).canQuote,true);
    assert.equal(offer(record("2025"),4,now).canQuote,false);
    for(const lang of ["en","ar"])assert.doesNotMatch(productDraft(record(2025),4,lang,now),/202[56]|AED|درهم/);
  }
});
