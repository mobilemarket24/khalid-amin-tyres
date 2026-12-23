import { branchTopics, destination, domain, briefFor } from "./dubai-topics.mjs";

const node=(tag,text,cls)=>{
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  return n;
};
function link(path,label){
  const a=node("a",label);
  a.href=domain+path;
  a.target="_blank"; a.rel="noopener noreferrer";
  return a;
}
const date=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\d$/.test(x)&&
  Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
// Optional owner report stays in memory. Treat all imported content as text.
export function readReport(text,city="dubai"){
  const topics=branchTopics(city);
  if(typeof text!=="string"||text.length>350000)throw Error();
  const match=text.match(new RegExp('<script type="application/json" id="'+city+'-data">([^<]+)</script>'));
  if(!match)throw Error();
  const data=JSON.parse(match[1]);
  if(data.v!==1||!Array.isArray(data.pages)||data.pages.length!==6||!date(data.date))
    throw Error();
  const other=city==="dubai"?/sharjah|الشارقة/i:/dubai|دبي/i;
  const valid=s=>typeof s==="string"&&s.trim()&&s.length<=1600&&!other.test(s);
  for(const topic of topics){
    for(const lang of ["en","ar"]){
      const p=data.pages.find(x=>x.key===topic.key)?.[lang];
      if(!p||p.url!==destination(topic,lang)||!["title","description","h1","intro","question","answer","cta"].every(k=>valid(p[k])))throw Error();
      if(!Array.isArray(p.links)||p.links.length!==2||!p.links.every(l=>valid(l.label)&&typeof l.url==="string"&&
        (topics.some(t=>t!==topic&&destination(t,lang)===l.url)||(city==="dubai"&&l.url===(lang==="ar"?"/ar/":"/")+"car-service-dubai/"))))throw Error();
    }
  }
  if(data.stats!=null) {
    const r=data.stats;
    if(r.city!==city||![r.from,r.to,r.checked].every(date)||r.checked<r.to||
      Date.parse(r.to)-Date.parse(r.from)!==27*86400000||!Array.isArray(r.rows)||r.rows.length!==12)throw Error();
    for(const topic of topics)for(const lang of ["en","ar"]){
      const rows=r.rows.filter(row=>row[0]===(destination(topic,lang).slice(1)));
      if(rows.length!==1||!Array.isArray(rows[0])||rows[0].length!==6)throw Error();
      const [,total,prior,recent,state,crawled]=rows[0];
      if(!["indexed","unknown","check"].includes(state) || !(crawled===null||(date(crawled)&&crawled<=r.checked)))throw Error();
      for(const a of [total,prior,recent]){
        if(a!==null&&(!Array.isArray(a)||a.length!==3||a.some(n=>!Number.isSafeInteger(n)||n<0)||
          (!a[0]&&(a[1]||a[2]))))throw Error();
      }
    }
  }
  return data;
}
// A snapshot contains [impressions, clicks, average position in hundredths].
// Compare the two halves directly. Never average their CTRs or infer missing values.
export function changeSummary(row){
  const [,total,prior,recent]=row;
  if(!prior||!recent)return "Change unavailable. A 14-day row is missing.";
  if(total&&[0,1].some(i=>prior[i]+recent[i]!==total[i]))
    return "Check dates, filters and coverage. Period counts disagree with the 28-day totals.";
  const signed=(v,digits=0)=>Number(v.toFixed(digits)).toLocaleString("en-GB",{
    signDisplay:"exceptZero",minimumFractionDigits:digits,maximumFractionDigits:digits
  });
  const ctr=prior[0]&&recent[0]?signed(100*(recent[1]/recent[0]-prior[1]/prior[0]),2)+" percentage points":"unavailable";
  const position=prior[2]&&recent[2]?signed((recent[2]-prior[2])/100,2)+" (lower is better)":"unavailable";
  return "Last 14 vs first 14 days · Impressions "+signed(recent[0]-prior[0])+
    " · Clicks "+signed(recent[1]-prior[1])+" · CTR "+ctr+" · Avg. position "+position;
}

export function reviewPriority(row,checks,topic){
  if(checks?.["No noindex directive"]===false||checks?.["Self canonical"]===false)
    return "Verify index intent, headers and the selected canonical in URL Inspection before editing copy.";
  if(checks&&Object.keys(checks).some(k=>k.startsWith("Area example")&&!checks[k]))
    return "Open the mobile quote in both languages. Check the area, quantity, call-out charge and selected branch without submitting.";
  if(checks?.["Reciprocal HTML language links"]===false)
    return "Compare EN and AR return links, including language codes. Check HTTP headers and sitemap alternates before changing HTML.";
  if(!row)return "Check the exact URL in Search Console. Page HTML alone cannot establish indexing.";
  if(row[4]!=="indexed")return "Refresh URL Inspection and check links to the selected language before judging the copy.";
  const [,total,prior,recent]=row;
  if(!total||!prior||!recent||[0,1].some(i=>prior[i]+recent[i]!==total[i]))
    return "Verify the reporting window, coverage and filters before drawing a trend.";
  if(!recent[0])return "Check current discovery and relevant searches. No recent impressions to calculate CTR.";
  if(!recent[1])return "Review the actual UAE mobile queries and result text for this URL. Zero clicks alone cannot diagnose a title issue.";
  return "Check the mobile enquiry path. "+topic.brief+" Measure accepted enquiries separately from clicks and sales.";
}
export function mountSEO(city){
  const topics=branchTopics(city),place=city==="dubai"?"Dubai":"Sharjah";
  const tab=document.querySelector("#sd-seo-tab"),panel=document.querySelector("#sd-seo");
  tab.textContent="SEO & content";
  panel.setAttribute("aria-label",place+" SEO and content");
  panel.innerHTML=`
    <div class="dx-head">
      <div><h2>${place} SEO &amp; content</h2><p>Six topics · English and Arabic · Owner approval required</p></div>
      <label class="dx-file">Open private report<input type="file" id="dx-import" accept=".html,text/html"></label>
    </div>
    <p id="dx-mode" role="status">Review live pages here. Open a KAT ${place} report for full editorial drafts. The file stays on this device.</p>
    <div class="sd-card dx-filters">
      <label>${place} page<select id="dx-page"></select></label>
      <label>Language<select id="dx-lang"><option value="en">English</option><option value="ar">Arabic</option></select></label>
      <button type="button" id="dx-read" class="sd-primary">Check both live pages</button>
    </div>
    <section class="sd-card dx-report" aria-label="Search performance">
      <div class="sd-head"><h2>Google Search Console</h2><span id="dx-date"></span></div>
      <div id="dx-metrics" role="status"></div>
      <p id="dx-trend"></p><p id="dx-change"></p><p id="dx-index"></p>
      <p id="dx-priority"></p>
      <p id="dx-scope">Web search · All countries and devices · Selected URL only. Average position is historical. Confirm UAE and device segments separately.</p>
    </section>
    <div class="dx-grid">
      <section class="sd-card"><div class="sd-head"><h2>Live page</h2><span id="dx-link"></span></div>
        <div id="dx-checks" role="status"></div></section>
      <section class="sd-card"><div class="sd-head"><h2 id="dx-title">Content brief</h2>
        <button id="dx-copy" type="button">Copy text</button></div>
        <div id="dx-draft"></div><p id="dx-status" role="status"></p>
      </section>
    </div>`;
  const get=id=>panel.querySelector("#dx-"+id);
  const page=get("page"),locale=get("lang"),audit=get("checks"),read=get("read"),draft=get("draft");
  for(const t of topics){
    const option=node("option",t.en);option.value=t.key;page.append(option);
  }
  page.value=city==="sharjah"?"tyres":"rims";
  const results=new Map();
  function showStats(t,lang){
    const m=get("metrics"),d=get("date"),trend=get("trend"),ix=get("index");
    m.replaceChildren();trend.textContent=ix.textContent=d.textContent="";
    const stats=report?.stats;
    const row=stats?.rows.find(x=>x[0]===destination(t,lang).slice(1));
    get("change").textContent=row?changeSummary(row):"";
    get("priority").textContent="Next check · "+reviewPriority(row,results.get(t.key)?.[lang]?.checks,t);
    if(!row){
      trend.textContent="Open the private search report to see dated metrics and inspection results on this device.";
      return;
    }
    const [,total,prior,recent,state,crawled]=row;
    const fmt=n=>n.toLocaleString("en-GB");
    const ctr=x=>x[0]?(100*x[1]/x[0]).toFixed(2)+"%":"—";
    d.textContent="Snapshot · "+stats.from+" to "+stats.to;
    if(total){
      const x=total;
      for(const [label,value] of [["Impressions",fmt(x[0])],["Clicks",fmt(x[1])],["CTR",ctr(x)],["Avg. position",x[2]?(x[2]/100).toFixed(2):"—"]]){
        const part=node("div");part.append(node("span",label,"sv-label"),node("strong",value));m.append(part);
      }
    }else m.append(node("p","No performance row for this URL."));
    const pair=x=>x?fmt(x[0])+" impressions, "+x[1]+" clicks, "+ctr(x)+" CTR, position "+(x[2]/100||"—"):"No row";
    trend.textContent="First 14 days · "+pair(prior)+"   /   Last 14 days · "+pair(recent);
    ix.className=state==="indexed"?"dx-ok":"dx-warn";
    ix.textContent=({indexed:"Indexed",unknown:"URL unknown to Google",check:"Review index status"})[state]+" · Inspected "+stats.checked+(crawled?" · Last crawled "+crawled:"");
  }
  let report=null, loading=false, importId=0;
  function block(parent,label,value,lang="en"){
    parent.append(node("span",label,"sv-label"));
    const body=node("p",value,"dx-body");
    body.lang=lang;body.dir=lang==="ar"?"rtl":"ltr";parent.append(body);
  }
  function render(){
    const t=topics.find(x=>x.key===page.value),lang=locale.value;
    const p=report?.pages.find(x=>x.key===t.key)?.[lang]??briefFor(t,lang);
    const result=results.get(t.key);
    showStats(t,lang);
    get("link").replaceChildren(link(destination(t,lang),"View website ↗"));
    get("status").textContent="";
    audit.replaceChildren();draft.replaceChildren();
    block(audit,"Buyer intent",t.brief);
    if(loading) audit.append(node("p","Checking the published English and Arabic HTML…"));
    else if(!result)audit.append(node("p",result===null?"Page checks unavailable. Try again later.":"Check both pages to compare titles, headings, language links and canonical URLs."));
    else{
      const actual=result[lang];
      const when=new Date(result.at).toLocaleString("en-GB",{timeZone:"Asia/Dubai",dateStyle:"medium",timeStyle:"short"});
      for(const [key,value] of Object.entries(actual.checks)){
        audit.append(node("div",(value?"✓  ":"Review · ")+key,value?"dx-ok":"dx-warn"));
      }
      if(t.key==="mobile"){
        const present=result.map?.[lang==="en"?0:1];
        audit.append(node("div",present?"✓  Listed in sitemap-0.xml":present===false?"Review · Not found in sitemap-0.xml":"Sitemap not verified",present?"dx-ok":"dx-warn"));
      }
      audit.append(node("p",when+" UAE · Index status requires Search Console."));
      block(audit,"Current title",actual.title||"—",lang);
      block(audit,"Current description",actual.description||"—",lang);
      block(audit,"Current H1",actual.h1||"—",lang);
      block(audit,"Related "+place+" links in HTML",actual.linked.map(id=>topics.find(t=>t.key===id)?.en).join(" · ")||"None detected");
    }
    get("title").textContent=report?"Draft · Pending approval":"Content brief";
    for(const [key,label] of [["title","Proposed title"],["description","Meta description"],["h1","Heading"],["intro","Introduction"],["question","Buyer question"],["answer","Answer"],["cta","Call to action"]]){
      if(p[key])block(draft,label,p[key],lang);
    }
    draft.append(node("span","Internal links","sv-label"));
    for(const l of p.links){
      const item=node("div",null,"dx-link");item.dir=lang==="ar"?"rtl":"ltr";item.lang=lang;
      item.append(link(l.url,l.label));draft.append(item);
    }
  }
  get("copy").addEventListener("click",async()=>{
    try{
      const lines=Array.from(draft.querySelectorAll("p,a"),n=>n.textContent+(n.tagName==="A"?" "+n.href:""));
      await navigator.clipboard.writeText(lines.join("\n\n"));
      get("status").textContent="Copied. Nothing was published.";
    }catch{get("status").textContent="Select the draft text to copy it.";}
  });
  get("import").addEventListener("change",async e=>{
    const file=e.target.files[0];if(!file)return;
    const id=++importId;
    report=null;render();
    try{
      if(file.size>350000)throw Error();
      const text=await file.text();
      if(id!==importId)return;
      report=readReport(text,city);
      get("mode").textContent="Private drafts · "+report.date+" · Loaded locally for this session.";
    }catch{if(id!==importId)return;get("mode").textContent="Choose a valid KAT "+place+" SEO HTML report.";}
    e.target.value="";render();
  });
  read.addEventListener("click",async()=>{
    if(loading)return;
    const key=page.value;
    read.disabled=page.disabled=loading=true;render();
    try{
      const response=await fetch("/.netlify/functions/"+city+"-review",{method:"GET",cache:"no-store",credentials:"same-origin",
        redirect:"error",headers:{"x-kat":city+"-review","x-topic":key},signal:AbortSignal.timeout(17000)});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(data.city!==city||data.key!==key||!data.en?.checks||!data.ar?.checks)throw Error();
      results.set(key,data);
    }catch{results.set(key,null);}
    finally{read.disabled=page.disabled=loading=false;render();}
  });
  page.addEventListener("change",render);locale.addEventListener("change",render);
  tab.addEventListener("click",()=>{panel.hidden=false;tab.setAttribute("aria-pressed","true");render();});
  render();
}
