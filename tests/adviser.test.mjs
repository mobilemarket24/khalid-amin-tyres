import test from "node:test";
import assert from "node:assert/strict";
import { normalise, shortlist, formatDraft, choose } from "../pilot/adviser.mjs";
import { advise, quota } from "../pilot/functions/sales-adviser.mjs";
import { toCatalogue } from "../pilot/site-rows.mjs";

const now=Date.parse("2026-12-22T11:00:00Z");
const origin="https://example.invalid";
const env={KAT_SHARJAH_AI_ORIGIN:origin,KAT_PILOT_SITE_ID:"site",KAT_PILOT_OWNER_ID:"owner",
 KAT_CATALOGUE_PUBLISHABLE:"sb_publishable_fixture",KAT_SHARJAH_OPENAI_KEY:"fixture",KAT_ADVISER_LIMIT:"4",CONTEXT:"production"};
const ctx={site:{id:"site"},user:{id:"owner"}};
const input={kind:"tyre",size:"215/55R17",city:"dubai",qty:4,lang:"en",brand:"",rating:"",preference:"compare",budget:null,useAI:false};
const product={id:"a",slug:"sample-a",status:"active",title:"Example A",product_type:"tyre",brands:{name:"Example"},price_visible:true,
 price:"120.25",price_aed:120.25,size_display:"215/55R17",load_index:"94",speed_rating:"V",manufacture_year:2026,
 product_branch_availability:["sharjah","dubai"].map(branch_id=>({branch_id,quantity:4,availability_status:"in_stock"}))};
const request=(body,extra={},method="POST")=>new Request(origin+"/adviser",{method,body:method==="POST"?JSON.stringify(body):undefined,
  headers:{"x-kat":"sales-adviser","Content-Type":"application/json",origin,...extra}});
const memory=()=>{
  const used=new Set();
  return ()=>({list:async()=>({blobs:Array.from(used,key=>({key}))}),
    set:async(key,value,opts)=>{
      assert.equal(opts.onlyIfNew,true);assert.equal(value,"used");
      if(used.has(key))return {modified:false};
      used.add(key);return {modified:true};
    }});
};
const db=async(url,init)=>{
  assert.equal(init.method,"GET");assert.equal(init.headers.Authorization,undefined);
  assert.match(url,/product_branch_availability.branch_id=eq.(dubai|sharjah)/);
  return Response.json([product],{headers:{"content-range":"0-0/1"}});
};
const endpoint=(q,send=db,store=memory(),settings=env)=>advise(request(q),ctx,settings,send,store,()=>now);
const ai=plan=>Response.json({status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(plan)}]}]});
const rows=toCatalogue([product],now,"dubai").rows;
test("tyre aliases and rating distinctions",()=>{
  for(const size of ["٢١٥/٥٥R١٧","۲۱۵/۵۵/۱۷","215-55-17"])assert.equal(normalise({...input,size}).size,"215/55R17");
  assert.equal(normalise({...input,rating:"(103Y)"}).rating,"103(Y)");
  for(const size of ["HL215/55R17","LT215/55R17","215/55ZR17"])assert.equal(shortlist(rows,normalise({...input,size}),now).choices.length,0);
  assert.equal(shortlist(rows,normalise({...input,rating:"94W"}),now).reason,"spec");
});
test("strict schema and no customer text",()=>{
  for(const changes of [{customer:"Name"},{qty:0},{qty:5},{budget:1.1},{size:"a"},{size:"215/55R17 call me"},{brand:"050 123 4567"},{useAI:1},{lang:"fr"},{city:"other"},{kind:"kit"}])assert.throws(()=>normalise({...input,...changes}));
});
test("only the authenticated owner can preview or spend",async()=>{
  const bad=async()=>{throw Error("Unexpected call")};
  for(const [req,context] of [[request(input),{}],[request(input),{...ctx,site:{id:"wrong"}}],[request(input,{origin:"https://other.invalid"}),ctx],
    [request(null,{"x-kat":"other"},"GET"),ctx],[request(input,{"sec-fetch-site":"cross-site"}),ctx],[request(input,{origin:""}),ctx]]){
    assert.equal((await advise(req,context,env,bad,bad)).status,403);
  }
  assert.equal((await endpoint({...input,message:"help"},bad)).status,400);
  assert.equal((await advise(request(input,{"content-type":"text/plain"}),ctx,env,bad,bad)).status,415);
});
test("read-only free estimate respects both languages and keeps the allowance",async()=>{
  for(const city of ["sharjah","dubai"])for(const lang of ["en","ar"]){
    const response=await endpoint({...input,city,lang});
    const out=await response.json();assert.equal(out.mode,"rules");assert.equal(out.remaining,4);
    assert.match(response.headers.get("cache-control"),/no-store/);
    assert.equal(out.options[0].totalFils,48100);assert.match(out.draft,/481/);
    assert.match(out.draft,city==="dubai"?(/Dubai|دبي/):(/Sharjah|الشارقة/));
  }
});
test("no claim for unaffordable, missing or insufficient listings",async()=>{
  const store=memory();
  for(const changes of [{budget:480},{brand:"Other"},{size:"245/45R19"}]){
    const out=await (await endpoint({...input,...changes,useAI:true},db,store)).json();
    assert.equal(out.options.length,0);assert.equal(out.remaining,4);assert.doesNotMatch(out.draft,/120.25/);
  }
  for(const changes of [{siteQty:null},{siteQty:3},{priceConflict:true},{siteStatus:"order_only"},{readAt:now-300000}]){
    assert.equal(shortlist([{...rows[0],...changes}],input,now).reason,"check");
  }
});
test("rim-only sets, pressure to mix products and contradictory prices never get through",()=>{
  const row={...rows[0],kind:"rim",size:"17×8.5",fourOnly:true};
  const q={...input,kind:"rim",size:"17"};
  assert.equal(shortlist([row],q,now).choices.length,1);
  assert.equal(shortlist([row],{...q,qty:2},now).choices.length,0);
  assert.equal(shortlist([{...row,kind:"kit"}],q,now).choices.length,0);
  const selection=shortlist(rows,input,now);
  for(const plan of [{order:[42],question:"vehicle"},{order:[0,0],question:"rating"},{order:[0],question:"bolt"}])assert.throws(()=>choose(input,selection,plan));
  assert.doesNotMatch(formatDraft(input,selection),/guarantee|free fitting/i);
});
test("shared create-only markers enforce concurrency, expiry and default-off",async()=>{
  for(const limit of ["4","20"]){
    const store=memory();
    const requests=await Promise.all(Array.from({length:36},()=>quota({...env,KAT_ADVISER_LIMIT:limit},store,true,now)));
    assert.equal(requests.filter(x=>x.claimed).length,Number(limit));
  }
  for(const changes of [{CONTEXT:"deploy-preview"},{KAT_ADVISER_LIMIT:""},{KAT_ADVISER_LIMIT:"21"},{KAT_SHARJAH_OPENAI_KEY:""}])
    assert.equal((await quota({...env,...changes},memory(),true,now)).claimed,false);
  assert.equal((await quota(env,memory(),true,Date.parse("2026-12-28T20:00:00Z"))).claimed,false);
});
test("provider sees public choices only, with model arithmetic excluded",async()=>{
  const store=memory();let sent=0;
  const send=async(u,o)=>{
    if(o.method==="GET")return db(u,o);
    sent++;assert.equal(u,"https://api.openai.com/v1/responses");
    const task=JSON.parse(o.body);assert.equal(task.store,false);assert.equal(task.text.format.strict,true);
    assert.doesNotMatch(task.input,/owner|fixture|updated_at|example.invalid|SKU|siteQty|catalogueKey/);
    return ai({order:[0],question:"rating"});
  };
  for(let i=0;i<6;i++){
    const out=await (await endpoint({...input,city:i%2?"sharjah":"dubai",useAI:true},send,store)).json();
    assert.equal(out.mode,i<4?"ai":"rules");assert.equal(out.options[0].totalFils,48100);
  }
  assert.equal(sent,4);
});
test("fail closed on counter failure, no refunds or retries on unsafe output",async()=>{
  const unavailable=()=>{throw Error("Offline")};
  const q={...input,useAI:true};
  const out=await (await endpoint(q,db,unavailable)).json();
  assert.equal(out.enabled,false);assert.equal(out.mode,"rules");
  const store=memory();let count=0;
  for(const plan of [{order:[0],question:"rating",price:1},{order:[0],question:"malicious"},{order:[3],question:"rating"},null]){
    const result=await (await endpoint(q,async(u,o)=>{
      if(o.method==="GET")return db(u,o);
      count++;if(!plan)throw Error("Timeout");return ai(plan);
    },store)).json();
    assert.equal(result.mode,"rules");assert.equal(result.remaining,4-count);assert.equal(result.options[0].totalFils,48100);
    assert.doesNotMatch(result.draft,/malicious/);
  }
  assert.equal(count,4);
});
