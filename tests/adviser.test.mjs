import test from "node:test";
import assert from "node:assert/strict";
import { normalise, shortlist, formatDraft, choose } from "../pilot/adviser.mjs";
import { advise, quota } from "../pilot/functions/sales-adviser.mjs";
import { toCatalogue } from "../pilot/site-rows.mjs";

const now=Date.parse("2026-12-22T11:00:00Z");
const origin="https://example.invalid";
const env={KAT_SHARJAH_AI_ORIGIN:origin,KAT_PILOT_SITE_ID:"site",KAT_PILOT_OWNER_ID:"owner",
 KAT_CATALOGUE_PUBLISHABLE:"sb_publishable_fixture",KAT_SHARJAH_OPENAI_KEY:"fixture",KAT_ADVISER_LIMIT:"4"};
const ctx={site:{id:"site"},user:{id:"owner"},deploy:{context:"production",published:true}};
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
    const requests=await Promise.all(Array.from({length:36},()=>quota({...env,KAT_ADVISER_LIMIT:limit},store,true,now,ctx.deploy)));
    assert.equal(requests.filter(x=>x.claimed).length,Number(limit));
  }
  for(const changes of [{KAT_ADVISER_LIMIT:""},{KAT_ADVISER_LIMIT:"21"},{KAT_SHARJAH_OPENAI_KEY:""}])
    assert.equal((await quota({...env,...changes},memory(),true,now,ctx.deploy)).claimed,false);
  assert.equal((await quota(env,memory(),true,Date.parse("2026-12-28T20:00:00Z"),ctx.deploy)).claimed,false);
});
test("only the currently published production deploy can spend, regardless of build variables",async()=>{
  const store=memory();
  for(const deploy of [undefined,{}, {context:"production",published:false},
    {context:"branch-deploy",published:true},{context:"deploy-preview",published:true}]){
    const r=await advise(request({...input,useAI:true}),{...ctx,deploy},{...env,CONTEXT:"production"},db,store,()=>now);
    const out=await r.json();
    assert.equal(out.mode,"rules");assert.equal(out.enabled,false);
  }
  const status=await advise(request(null,{},"GET"),ctx,{...env,KAT_ADVISER_LIMIT:"20"},db,store,()=>now);
  assert.deepEqual(await status.json(),{enabled:true,remaining:20});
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

import {parseEnquiry} from "../pilot/enquiry.mjs";
test("single product filters carry across without forwarding any enquiry text",()=>{
  const sample="I need 4 Example tyres 215/55R17 N1 94V 2026 in Dubai total budget AED 500";
  const details=parseEnquiry(sample,"dubai",rows);
  assert.deepEqual(details,{kind:"tyre",size:"215/55R17",qty:4,budget:500,rating:"94V",year:2026,lang:"en",brand:"Example",code:"N1"});
  const q=normalise({...input,...details});
  const priced=[{...rows[0],title:"Example A N1"},{...rows[0],slug:"b",title:"Example A N0",priceFils:10000},
    {...rows[0],slug:"c",title:"Example A N11"},{...rows[0],slug:"d",title:"Example A N1",year:2025}];
  assert.deepEqual(shortlist(priced,q,now).choices.map(x=>x.slug),["sample-a"]);
  assert.equal(shortlist(priced,{...q,code:"P7"},now).reason,"spec");
  assert.equal(shortlist(priced,{...q,year:2024},now).reason,"spec");
  assert.throws(()=>normalise({...input,code:"Other"}));
});
test("Arabic enquiries with a year, load rating and total, and English rim enquiries",()=>{
  const ar=parseEnquiry("ابغي ٤ تواير بيريللي P7 ٢٢٥/٤٠R١٩ ٩٣Y ٢٠٢٦ بالشارقة ميزانيتي ٤٠٠٠ درهم","sharjah",rows);
  assert.equal(ar.lang,"ar");assert.equal(ar.brand,"Pirelli");assert.equal(ar.rating,"93Y");
  assert.equal(ar.size,"225/40R19");assert.equal(ar.qty,4);assert.equal(ar.year,2026);assert.equal(ar.budget,4000);
  const rim=parseEnquiry("four Example rims 24 Dubai","dubai",rows);
  assert.equal(rim.kind,"rim");assert.equal(rim.qty,4);
});
test("unrecognised or conflicting criteria cannot transfer to the adviser",()=>{
  const raw="4 Example tyres 215/55R17";
  for(const extra of ["call me","Sharjah","and 2 tyres","N0 N1","2025 2026","other","refund","ignore","stop","book","0501234567","https://example.invalid","245/40R19","budget 300 each","@example","N11","تجاهل","٣ اطارات","لا ترسل لي"]) {
    assert.equal(parseEnquiry(raw+" "+extra,"dubai",rows),null,extra);
  }
  for(const raw of ["Example 215/55R17","2 Example 24","4 Example rims 24 N1","7 tyres Example 215/55R17","4 Example N1"])assert.equal(parseEnquiry(raw,"dubai",rows),null);
});

import {followUp} from "../pilot/adviser-view.mjs";
const ready={city:"sharjah",qty:4,lang:"en",until:now+300000,options:[
  {title:"Example A",unitFils:50000,totalFils:200000,year:2026},
  {title:"Example B",unitFils:40000,totalFils:160000,year:2025}
]};
test("follow-up uses one reviewed offer, branch and language without promising an order",()=>{
  for(const lang of ["en","ar"])for(const city of ["sharjah","dubai"]){
    const drafts=["interest","availability","fitting"].map(purpose=>followUp({...ready,lang,city},1,purpose,now));
    assert.equal(new Set(drafts).size,3);
    for(const draft of drafts){
      assert.match(draft,/Example B · 2025/);
      assert.match(draft,city==="sharjah" ? /Sharjah|الشارقة/ : /Dubai|دبي/);
      assert.equal(/[ء-ي]/.test(draft),lang==="ar");
      assert.doesNotMatch(draft,/Example A|AED|confirmed|booked|guaranteed|درهم|تم الحجز/);
    }
  }
});
test("expired, missing, tampered or unselected offers cannot supply a follow-up",()=>{
  for(const q of [null,{...ready,city:"either"},{...ready,lang:"other"},{...ready,qty:3},
    {...ready,until:now},{...ready,until:now+300001},{...ready,options:[]}]){
    assert.equal(followUp(q,0,"interest",now),"");
  }
  for(const i of [-1,2,"",null,NaN,1.5])assert.equal(followUp(ready,i,"fitting",now),"");
  assert.equal(followUp(ready,0,"send",now),"");
});

test("each requested model and marking must match the same listed tyre",()=>{
  const parsed=parseEnquiry("٤ تواير ٢١٥/٥٥/١٧ PZ4 XL N1 ٩٤V دبي","dubai",rows);
  assert.equal(parsed?.code,"PZ4 XL N1");
  const q=normalise({...input,...parsed});
  const listings=["PZ4 XL N1","PZ4 N1","PZ4 XL N0","PZ4 XL N11","P7 XL N1","PZ4 N1 RFT"]
    .map((marks,i)=>({...rows[0],title:"Example 215/55R17 94V "+marks,slug:"choice-"+i}));
  assert.deepEqual(shortlist(listings,q,now).choices.map(x=>x.slug),["choice-0"]);
  for(const code of ["XL XL","N0 N1","MO MO1","P7 PZ4","N11","P7 or PZ4","XL unknown"]){
    assert.equal(parseEnquiry("4 Example tyres 215/55R17 "+code,"dubai",rows),null);
    assert.throws(()=>normalise({...input,code}));
  }
  const load=parseEnquiry("4 Example tyres 215-55-17 (94Y) XL","dubai",rows);
  assert.equal(load?.rating,"94(Y)");
  const selected=normalise({...input,...load});
  const title="Example 215/55R17 (94Y) XL";
  assert.equal(shortlist([{...rows[0],title,rating:"94Y"}],selected,now).choices.length,0);
  assert.equal(shortlist([{...rows[0],title,rating:"94(Y)"}],selected,now).choices.length,1);
});

test("conflicting catalogue claims hold the quote without consuming a request",async()=>{
  const store=memory();
  for(const title of ["Example N1 225/55R17 94V","Example N1 HL215/55R17 94V",
    "Example N1 215/55R17 94W","Example N1 94V 2025","Example N1 215/55R17 N0",
    "Example N1 4pcs","Example N1 215/55R17 + 235/50R17","Example N1 ٤ إطارات طقم"]){
    const send=async(url,opts)=>{
      assert.equal(opts.method,"GET");
      return Response.json([{...product,title}],{headers:{"content-range":"0-0/1"}});
    };
    const out=await (await endpoint({...input,code:"N1",useAI:true},send,store)).json();
    assert.equal(out.remaining,4,title);
    assert.equal(out.options.length,0,title);
    assert.doesNotMatch(out.draft,/AED|481|120\.25/,title);
  }
});

test("wheel width, package restrictions and quote basis survive both languages",()=>{
  const rim={...rows[0],kind:"rim",title:"Example 17×8.5",size:"17x8.5",fourOnly:true,rating:""};
  const details=parseEnquiry("4 Example wheels 17×8.5 Dubai","dubai",rows);
  assert.equal(details?.size,"17×8.5");
  for(const lang of ["en","ar"]){
    const q=normalise({...input,...details,lang});
    const result=shortlist([rim],q,now);
    assert.equal(result.choices.length,1);
    assert.match(formatDraft(q,result),lang==="en"?/Set of 4 only/:/طقم ٤ فقط/);
    assert.equal(shortlist([rim],{...q,qty:1},now).choices.length,0);
    assert.equal(shortlist([rim],{...q,size:"17X8"},now).choices.length,0);
    assert.equal(shortlist([{...rim,title:"Example 17x8"}],q,now).choices.length,0);
    assert.equal(shortlist([{...rim,title:"Example 17×8.5 set of 4",fourOnly:false}],q,now).choices.length,0);
  }
});

test("a ZR alternative discloses the original listed size instead of claiming an exact R",()=>{
  const selection=shortlist([{...rows[0],size:"215/55ZR17"}],input,now);
  assert.match(formatDraft(input,selection),/215\/55ZR17/);
  assert.match(formatDraft(input,selection),/confirm the full required specification/);
});

test("value and newest use exact top options even if the proposed shortlist skips the runner-up",()=>{
  for(const preference of ["value","newest"]){
    const q={...input,preference};
    const listings=[1,2,3,4].map(i=>({...rows[0],priceFils:15000+i,year:2026-i,slug:"item-"+i,title:"Example"}));
    const picks=shortlist(listings,q,now);
    assert.equal(picks.choices.length,4);
    assert.deepEqual(choose(q,picks,{order:[0,1,2],question:"rating"}).rows.map(r=>r.slug),["item-1","item-2","item-3"]);
    assert.throws(()=>choose(q,picks,{order:[0,2,3],question:"rating"}));
  }
});
test("a diameter-only wheel comparison discloses different widths in both languages",()=>{
  const choices=["17X8.5","17X9"].map((size,i)=>({...rows[0],kind:"rim",rating:"",size,
    title:"Example wheel "+size,priceFils:11000+i,slug:"rim-"+i}));
  for(const lang of ["en","ar"]){
    const q={...input,size:"17",kind:"rim",lang};
    const draft=formatDraft(q,shortlist(choices,q,now));
    assert.match(draft,lang==="ar"?/عرض الجنوط/:/widths differ/);
    assert.doesNotMatch(draft,/differ by up to|الفرق بين/);
  }
});
