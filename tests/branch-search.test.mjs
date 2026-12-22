import {test} from "node:test";
import assert from "node:assert/strict";
import {domain,branchTopics,destination,briefFor} from "../pilot/dubai-topics.mjs";
import {readReport} from "../pilot/dubai-view.mjs";
import {review} from "../pilot/functions/dubai-review.mjs";
const origin="https://internal.invalid",ctx={user:{id:"u"},site:{id:"s"}};
const env={KAT_SHARJAH_AI_ORIGIN:origin,KAT_PILOT_SITE_ID:"s",KAT_PILOT_OWNER_ID:"u"};
function fixture(city){
  const topics=branchTopics(city);
  const pages=topics.map(t=>{
    const page=lang=>({...briefFor(t,lang),url:destination(t,lang),intro:"A",description:"B",question:"C",answer:"D",cta:"E"});
    return {key:t.key,en:page("en"),ar:page("ar")};
  });
  return {v:1,date:"2026-05-01",pages,stats:{from:"2026-04-01",to:"2026-04-28",checked:"2026-05-01",city,
    rows:pages.flatMap(p=>[p.en,p.ar].map(a=>[a.url.slice(1),[10,1,524],null,[10,1,524],"indexed",null]))}};
}
const file=(data,city)=>'<script type="application/json" id="'+city+'-data">'+JSON.stringify(data)+'</script>';
for(const city of ["sharjah","dubai"]){
  test(city+" private drafts and performance imports reject cross-city or malformed data",()=>{
    const other=city==="dubai"?"sharjah":"dubai";
    const r=fixture(city);
    assert.equal(readReport(file(r,city),city).stats.rows[0][2],null);
    assert.throws(()=>readReport(file(r,city),other));
    for(const change of [x=>x.pages[0].en.links[0].url="https://other.invalid/",x=>x.stats.city=other,
      x=>x.stats.rows[0][0]="tyres-other/",x=>x.stats.rows[0][1][1]=-1,x=>x.stats.rows.pop(),
      x=>x.pages[0].ar.title="Dubai Sharjah",x=>x.pages[0].en.links[0].url=x.pages[0].ar.links[0].url]){
      const x=structuredClone(r);change(x);assert.throws(()=>readReport(file(x,city),city));
    }
  });
  test(city+" live audit allows only the twelve known URLs, reads and uses owner identity",async()=>{
    const seen=new Set();
    const request=(key,branch=city)=>new Request(origin+"/test",{headers:{"x-kat":branch+"-review","x-topic":key}});
    const send=async(url,init)=>{
      assert.equal(init.method,"GET");assert.equal(init.redirect,"error");
      if(url.endsWith(".xml"))return new Response("<sitemapindex/>");
      seen.add(url);const lang=url.includes("/ar/")?"ar":"en";
      return new Response('<html lang="'+lang+'" dir="'+(lang==="ar"?"rtl":"ltr")+'"><title>Title</title><link rel="canonical" href="'+url+'"><h1>Example</h1></html>',{headers:{"Content-Type":"text/html"}});
    };
    for(const t of branchTopics(city)){
      const r=await review(request(t.key),ctx,env,send,city);
      const x=await r.json();assert.equal(x.city,city);assert.equal(x.key,t.key);
      for(const lang of ["en","ar"]){assert.ok(seen.has(domain+destination(t,lang)));assert.ok(x[lang].checks["Self canonical"]);}
    }
    assert.equal(seen.size,12);
    assert.equal((await review(request("rims"),{},env,send,city)).status,403);
    assert.equal((await review(request("tyres",city==="dubai"?"sharjah":"dubai"),ctx,env,send,city)).status,403);
    assert.equal((await review(request("../other"),ctx,env,send,city)).status,400);
  });
}
