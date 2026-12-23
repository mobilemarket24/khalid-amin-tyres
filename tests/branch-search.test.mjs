import {test} from "node:test";
import assert from "node:assert/strict";
import {domain,branchTopics,destination,briefFor} from "../pilot/dubai-topics.mjs";
import {readReport,changeSummary,reviewPriority} from "../pilot/dubai-view.mjs";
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

test("report uses equal periods, CTR points, position direction and explicit missingness",()=>{
  const row=["path/",[150,4,832],[100,2,980],[50,2,536],"indexed",null];
  assert.match(changeSummary(row),/Impressions -50 .*Clicks 0 .*CTR \+2\.00 percentage points .*position -4\.44/);
  row[1]=null;row[2]=[0,0,0];
  assert.match(changeSummary(row),/CTR unavailable .*position unavailable/);
  row[2]=null;
  assert.match(changeSummary(row),/missing/);
  row[2]=[50,1,1230];row[1]=[150,4,832];
  assert.match(changeSummary(row),/counts disagree/);
  assert.match(reviewPriority(row,{},branchTopics("sharjah")[0]),/coverage/);
});

test("invalid calendar dates, crawl chronology and impossible zero denominators are refused",()=>{
  for(const change of [
    r=>r.date="2026-02-29",r=>r.stats.checked="2026-05-40",r=>r.stats.rows[0][5]="2026-05-02",
    r=>r.stats.rows[0][2]=[0,2,0],r=>r.stats.rows[0][2]=[0,0,3],r=>r.stats.rows[0].push("extra")
  ]){
    const r=fixture("dubai");change(r);
    assert.throws(()=>readReport(file(r,"dubai"),"dubai"));
  }
  const r=fixture("dubai");r.stats.rows[0][2]=[0,0,0];
  assert.ok(readReport(file(r,"dubai"),"dubai"));
});

test("technical issues take priority over CTR and unverified causes",()=>{
  const topic=branchTopics("dubai")[0];
  const row=["path/",[60,1,824],[28,1,744],[32,0,894],"indexed",null];
  assert.match(reviewPriority(row,{"Self canonical":false},topic),/canonical/);
  assert.match(reviewPriority(row,{"No noindex directive":false},topic),/intent/);
  assert.match(reviewPriority(row,{},topic),/cannot diagnose/);
  assert.match(reviewPriority(null,{},topic),/cannot establish/);
});

for(const city of ["sharjah","dubai"]){
  test(city+" local EN and AR buyer briefs cover all six topics without cross-city claims",()=>{
    for(const topic of branchTopics(city))for(const lang of ["en","ar"]){
      const p=briefFor(topic,lang);
      assert.ok(p.question&&p.answer&&p.cta);
      assert.match(p.cta,city==="dubai"?/Dubai|دبي/:/Sharjah|الشارقة/);
      assert.equal(p.links.length,2);
      assert.equal(new Set(p.links.map(l=>l.url)).size,2);
      assert.doesNotMatch(p.answer,/AED|درهم/);
    }
  });
  test(city+" mobile pages flag wrong area hints without returning input data",async()=>{
    const topic=branchTopics(city).find(t=>t.key==="mobile");
    const req=new Request(origin+"/test",{headers:{"x-kat":city+"-review","x-topic":"mobile"}});
    const simulate=async(hint,mode="normal")=>{
      const send=async url=>{
        if(url.endsWith(".xml"))return new Response("<sitemapindex/>");
        const lang=url.includes("/ar/")?"ar":"en";
        const alt=(l,href=domain+destination(topic,l))=>'<link rel="ALTERNATE" hreflang="'+l+(mode==="different"&&lang==="ar"?"":"-AE")+'" href="'+href+'">';
        const extra=mode==="duplicate"?alt("en","https://other.invalid/"):"";
        const links=alt("ar")+alt("en",mode==="relative"?destination(topic,"en"):undefined)+extra;
        const html='<html lang="'+lang+'" dir="'+(lang==="en"?"ltr":"rtl")+'"><title>Test</title>'+links+
          '<link rel="canonical" href="'+url+'"><h1>Sample</h1><input value="sensitive" placeholder="'+hint[lang]+'">';
        return new Response(html,{headers:{"Content-Type":"text/html"}});
      };
      return (await review(req,ctx,env,send,city)).json();
    };
    const hints={dubai:{en:"e.g. Al Quoz",ar:"مثلاً القوز"},sharjah:{en:"e.g. Al Majaz",ar:"مثلاً المجاز"}};
    const good=await simulate(hints[city]),bad=await simulate(hints[city==="dubai"?"sharjah":"dubai"]);
    for(const lang of ["en","ar"]){
      assert.equal(good[lang].checks["Reciprocal HTML language links"],true);
      assert.doesNotMatch(JSON.stringify(good[lang]),/Area example|sensitive|alternateCodes/);
      assert.match(reviewPriority(null,bad[lang].checks,topic),/Open the mobile quote/);
    }
    for(const mode of ["relative","different","duplicate"]){
      const x=await simulate(hints[city],mode);
      for(const lang of ["en","ar"])assert.equal(x[lang].checks["Reciprocal HTML language links"],false);
    }
  });
}
