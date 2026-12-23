import test from "node:test";
import assert from "node:assert/strict";
import {serveCRM} from "../pilot/functions/branch-crm.mjs";

const url="https://private.example.invalid";
const env={KAT_PILOT_SITE_ID:"site",KAT_PILOT_OWNER_ID:"owner",KAT_SHARJAH_AI_ORIGIN:url,
  KAT_CATALOGUE_PUBLISHABLE:"sb_publishable_fixture"};
const ctx={user:{id:"owner"},site:{id:"site"},deploy:{context:"production",published:true}};
const fixed=Date.parse("2026-12-22T10:20:00Z");
const sh={ref:"SH-001",kind:"tyre",spec:"215/55R17",qty:4,stage:"new",quoteAed:null,wonAed:null,
  followUp:"2026-12-22T14:20",optOut:false,loss:"",version:0};
const du={...sh,ref:"DU-001",lang:"ar"};
const input=lead=>({action:"save",lead});
function request(data,city="sharjah",overrides={},method=data?"POST":"GET",query="") {
  const headers=new Headers({"x-kat":"branch-crm","x-branch":city,origin:url,"content-type":"application/json"});
  for(const [k,v] of Object.entries(overrides))v===null?headers.delete(k):headers.set(k,v);
  return new Request(url+"/branch-crm"+query,{method,headers,body:data?JSON.stringify(data):undefined});
}
function mock() {
  const sheets=new Map(),writes=[],calls=[];
  const store=city=>({
    async getWithMetadata(key,opts){
      assert.equal(key,"worksheet");
      assert.equal(opts.consistency,"strong");
      return structuredClone(sheets.get(city)??null);
    },
    async setJSON(key,data,condition){
      assert.equal(key,"worksheet");
      const old=sheets.get(city);
      assert.deepEqual(Object.keys(condition),[condition.onlyIfNew?"onlyIfNew":"onlyIfMatch"]);
      if(condition.onlyIfNew ? !!old : condition.onlyIfMatch!==old?.etag)return {modified:false};
      writes.push(condition);
      sheets.set(city,{data:structuredClone(data),etag:'"version-'+writes.length+'"'});
      return {modified:true};
    }
  });
  async function send(address,options){
    calls.push([address,options]);
    assert.equal(options.method,"GET");
    assert.equal(options.credentials,"omit");
    assert.equal(options.headers.Authorization,undefined);
    const branch=new URL(address).searchParams.get("product_branch_availability.branch_id").slice(3);
    const product={id:"row",title:"Sample tyre",slug:"sample-product",price_aed:120.25,price_visible:true,
      status:"active",size_display:"215/55R17",product_type:"tyre",
      product_branch_availability:[{branch_id:branch,quantity:4,availability_status:"in_stock"}]};
    return Response.json([product],{headers:{"content-range":"0-0/1"}});
  }
  async function run(req,context=ctx,clock=()=>fixed) {
    const response=await serveCRM(req,context,env,store,send,clock);
    const body=await response.json();
    assert.match(response.headers.get("Cache-Control"),/no-store/);
    assert.equal(response.headers.get("Netlify-CDN-Cache-Control"),"no-store");
    return {status:response.status,...body};
  }
  return {sheets,writes,calls,run,save:(lead,city)=>run(request(input(lead),city)),read:city=>run(request(null,city))};
}
test("only owner on the published private project with a matching origin can write",async()=>{
  const m=mock();
  for(const context of [null,{}, {...ctx,site:{id:"unknown"}},{...ctx,user:{id:"unknown"}},
    {...ctx,deploy:{context:"deploy-preview",published:true}},{...ctx,deploy:{context:"production",published:false}}]){
    assert.equal((await m.run(request(),context)).status,403);
    assert.equal((await m.run(request(input(sh)),context)).status,403);
  }
  for(const headers of [{"x-branch":null},{"x-branch":"all"},{"x-kat":"other"},{"origin":"https://other.invalid"},
    {"sec-fetch-site":"cross-site"},{origin:null}]){
    const result=await m.run(request(input(sh),"sharjah",headers));
    assert.equal(result.status,403);
  }
  assert.equal((await m.run(request(null,"dubai",{},"GET","?branch=sharjah"))).status,403);
  assert.equal((await m.run(request(null,"sharjah",{},"DELETE"))).status,405);
  assert.equal((await m.run(request(input(sh),"sharjah",{"content-type":"text/plain"}))).status,415);
  assert.equal((await m.run(request(input(sh),"sharjah",{"content-length":"3000"}))).status,413);
  assert.equal((await m.run(request(input({...sh,spec:"a".repeat(3000)})))).status,400);
  assert.equal(m.writes.length,0);
  assert.equal(m.calls.length,0);
});
test("structured input rejects contact details, invalid money, dates, outcomes and requests",async()=>{
  const m=mock();
  for(const change of [{name:"customer"},{notes:"hello"},{phone:"forbidden"},{title:"injected"},
    {ref:"SH-0099887766"},{kind:"else"},{kind:"battery"},{spec:"someone@example.invalid"},{qty:100},{qty:0},
    {quoteAed:0},{quoteAed:32.445},{quoteAed:1000000},{quoteAed:"399"},
    {stage:"quoted"},{wonAed:1},{stage:"won"},{stage:"lost"},{loss:"other"},{stage:"invoice"},
    {loss:"else",stage:"lost"},{followUp:"2026-02-30T09:00"},{followUp:"2026-12-22T24:00"},
    {optOut:"false"},{lang:"other"},{slug:"../private"},{version:-1},{version:1.1}]){
    assert.deepEqual(await m.save({...sh,...change}),{status:400,error:"invalid"});
  }
  for(const payload of [[],{action:"delete",lead:sh},{action:"save",lead:sh,contact:"hidden"}]){
    assert.equal((await m.run(request(payload))).status,400);
  }
  assert.equal(m.writes.length,0);
  assert.equal(m.calls.length,0);
});
test("branch references and data remain isolated, versions guard duplicate saves",async()=>{
  const m=mock();
  assert.equal((await m.read("dubai")).leads.length,0);
  assert.equal(m.writes.length,0);
  assert.equal((await m.save(sh,"dubai")).status,400);
  assert.equal((await m.save(du,"sharjah")).status,400);
  const first=await m.save(sh);
  assert.equal(first.city,"sharjah");assert.equal(first.leads[0].version,1);
  assert.equal(first.leads[0].lang,"en");
  assert.deepEqual(m.writes[0],{onlyIfNew:true});
  assert.equal((await m.save(sh)).status,409);
  const different=await m.save({...du,kind:"rim",spec:"24×10"},"dubai");
  assert.equal(different.leads.length,1);assert.equal(different.leads[0].lang,"ar");
  const next=await m.save({...sh,version:1,stage:"qualified"});
  assert.equal(next.leads[0].version,2);
  assert.deepEqual(m.writes[2],{onlyIfMatch:'"version-1"'});
  assert.equal((await m.save({...sh,version:1,stage:"qualified"})).status,409);
  assert.equal((await m.read("sharjah")).leads.length,1);
  assert.equal((await m.read("dubai")).leads[0].ref,du.ref);
  assert.equal(m.calls.length,0);
});
test("concurrent first saves and edits cannot overwrite each other",async()=>{
  const m=mock();
  const first=await Promise.all([m.save(sh),m.save(sh)]);
  assert.deepEqual(first.map(x=>x.status).sort(),[200,409]);
  const update=await Promise.all(["qualified","new"].map(stage=>m.save({...sh,stage,version:1})));
  assert.deepEqual(update.map(x=>x.status).sort(),[200,409]);
  assert.equal(m.writes.length,2);
});
test("Dubai local minutes, high priority and permanent contact suppression",async()=>{
  const m=mock();
  const res=await m.save(sh);
  assert.equal(res.leads[0].due,true);assert.equal(res.leads[0].priority,"high");
  const prior=await m.run(request(),ctx,()=>fixed-1);
  assert.equal(prior.leads[0].priority,"normal");assert.equal(prior.leads[0].due,false);
  const opted=await m.save({...sh,version:1,optOut:true,stage:"qualified"});
  assert.equal(opted.leads[0].followUp,"");
  assert.equal(opted.leads[0].priority,"blocked");
  assert.equal(opted.summary.due,0);assert.equal(opted.summary.optedOut,1);
  assert.equal(opted.summary.high,0);
  assert.deepEqual(await m.save({...sh,version:2,optOut:false}),{status:409,error:"opt_out"});
});
test("won and lost stop follow-up, values are added in fils, all service outcomes stay manual",async()=>{
  const m=mock();
  for(const [i,kind] of ["alignment","balancing","mobile","battery","service"].entries()){
    const outcome=[{stage:"won",wonAed:800.11},{stage:"won",wonAed:200.1},
      {stage:"lost",loss:"timing"},{stage:"quoted",quoteAed:50.42},{stage:"new",quoteAed:0.1}][i];
    const result=await m.save({...sh,ref:"SH-10"+i,spec:"",kind,...outcome});
    assert.equal(result.status,200);
  }
  const r=await m.read();
  assert.deepEqual(r.summary,{open:2,high:2,due:2,won:2,lost:1,wonAed:1000.21,openQuoteAed:50.52,optedOut:0});
  for(const row of r.leads.filter(x=>x.priority==="closed")){
    assert.equal(row.followUp,"");assert.equal(row.due,false);
  }
  assert.equal(m.calls.length,0);
});
test("linked estimates verify the branch website and never send enquiry identifiers",async()=>{
  const m=mock();
  const linked={...du,slug:"sample-product",stage:"quoted",quoteAed:481,spec:""};
  for(const change of [{quoteAed:480},{qty:2},{spec:"215/60R17"},{kind:"rim"},{slug:"other"}]){
    assert.deepEqual(await m.save({...linked,...change},"dubai"),{status:409,error:"catalogue"});
  }
  const saved=await m.save(linked,"dubai");
  assert.equal(saved.leads[0].title,"Sample tyre");assert.equal(saved.leads[0].spec,"215/55R17");
  for(const [address,options] of m.calls){
    assert.equal(options.method,"GET");assert.match(address,/branch_id=eq.dubai/);
    assert.doesNotMatch(JSON.stringify([address,options]),/DU-001|sample-product|followUp|quoteAed/);
  }
  const n=m.calls.length;
  const won=await m.save({...linked,version:1,spec:"215/55R17",stage:"won",wonAed:462},"dubai");
  assert.equal(won.leads[0].title,"Sample tyre");
  assert.equal(won.summary.wonAed,462);
  assert.equal(m.calls.length,n);
});
test("fail closed on unreadable data, missing ETag or blocked storage",async()=>{
  const m=mock();
  await m.save(sh);
  const before=m.sheets.get("sharjah");
  m.sheets.set("sharjah",{data:before.data});
  assert.equal((await m.save({...sh,version:1})).status,503);
  m.sheets.set("sharjah",{data:{...before.data,city:"dubai"},etag:"new"});
  assert.deepEqual(await m.read(),{status:503,error:"unavailable"});
  m.sheets.set("sharjah",{data:{city:"sharjah",rows:[{...before.data.rows[0],phone:"private"}]},etag:"new"});
  assert.deepEqual(await m.read(),{status:503,error:"unavailable"});
  assert.equal(m.writes.length,1);
  const res=await serveCRM(request(),ctx,env,()=>{throw Error("never returned")});
  assert.equal(res.status,503);assert.deepEqual(await res.json(),{error:"unavailable"});
});

import {pipelineReview} from "../pilot/crm-view.mjs";
test("follow-up plan excludes opt-outs, dated and closed cases and separates won from quoted",()=>{
  const q={...sh,stage:"quoted",followUp:"",quoteAed:110.16};
  const rows=[q,{...q,quoteAed:0.15},{...q,optOut:true},{...q,followUp:sh.followUp},
    {...q,stage:"qualified",quoteAed:null},{...q,stage:"new"},{...q,stage:"won",wonAed:102},
    {...q,stage:"lost",loss:"price"}];
  assert.deepEqual(pipelineReview(rows),{won:1,decided:2,winRate:50,unplanned:3,quoted:2,reviewAed:110.31});
  assert.deepEqual(pipelineReview([q]),{won:0,decided:0,winRate:null,unplanned:1,quoted:1,reviewAed:110.16});
  assert.equal(pipelineReview([]).winRate,null);
});
