import { topics, destination, domain, briefFor } from "./dubai-topics.mjs";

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
// Optional owner report stays in memory. Treat all imported content as text.
export function readReport(text){
  if(typeof text!=="string"||text.length>350000)throw Error();
  const match=text.match(/<script type="application\/json" id="dubai-data">([^<]+)<\/script>/);
  if(!match)throw Error();
  const data=JSON.parse(match[1]);
  if(data.v!==1||!Array.isArray(data.pages)||data.pages.length!==6||!/^\d{4}-\d\d-\d\d$/.test(data.date))
    throw Error();
  const valid=s=>typeof s==="string"&&s.trim()&&s.length<=1600&&!/sharjah|الشارقة/i.test(s);
  for(const topic of topics){
    for(const lang of ["en","ar"]){
      const p=data.pages.find(x=>x.key===topic.key)?.[lang];
      if(!p||p.url!==destination(topic,lang)||!["title","description","h1","intro","question","answer","cta"].every(k=>valid(p[k])))throw Error();
      if(!Array.isArray(p.links)||p.links.length!==2||!p.links.every(l=>valid(l.label)&&typeof l.url==="string"&&
        /^\/(?:ar\/)?[a-z-]+-dubai\/$/.test(l.url)&&l.url.startsWith("/ar/")===(lang==="ar")))throw Error();
    }
  }
  return data;
}
export function mountDubaiSEO(){
  const tab=document.querySelector("#sd-seo-tab"),panel=document.querySelector("#sd-seo");
  tab.textContent="SEO & content";
  panel.setAttribute("aria-label","Dubai SEO and content");
  panel.innerHTML=`
    <div class="dx-head">
      <div><h2>Dubai SEO &amp; content</h2><p>Six services · English and Arabic · Drafts only</p></div>
      <label class="dx-file">Open private report<input type="file" id="dx-import" accept=".html,text/html"></label>
    </div>
    <p id="dx-mode" role="status">Review live pages here. Open a KAT Dubai report for full editorial drafts. The file stays on this device.</p>
    <div class="sd-card dx-filters">
      <label>Dubai page<select id="dx-page"></select></label>
      <label>Language<select id="dx-lang"><option value="en">English</option><option value="ar">Arabic</option></select></label>
      <button type="button" id="dx-read" class="sd-primary">Check both live pages</button>
    </div>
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
  const results=new Map();
  let report=null, loading=false;
  function block(parent,label,value,lang="en"){
    parent.append(node("span",label,"sv-label"));
    const body=node("p",value,"dx-body");
    body.lang=lang;body.dir=lang==="ar"?"rtl":"ltr";parent.append(body);
  }
  function render(){
    const t=topics.find(x=>x.key===page.value),lang=locale.value;
    const p=report?.pages.find(x=>x.key===t.key)?.[lang]??briefFor(t,lang);
    const result=results.get(t.key);
    get("link").replaceChildren(link(destination(t,lang),"View website ↗"));
    get("status").textContent="";
    audit.replaceChildren();draft.replaceChildren();
    block(audit,"Buyer intent",t.brief);
    if(loading) audit.append(node("p","Checking the published English and Arabic HTML…"));
    else if(!result)audit.append(node("p",result===null?"Page checks unavailable. Try again later.":"Check the live pair to compare titles, headings, language links and canonical URLs."));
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
      block(audit,"Related Dubai links in HTML",actual.linked.map(id=>topics.find(t=>t.key===id)?.en).join(" · ")||"None detected");
    }
    get("title").textContent=report?"Editorial draft":"Content brief";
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
    report=null;
    try{
      if(file.size>350000)throw Error();
      report=readReport(await file.text());
      get("mode").textContent="Private drafts · "+report.date+" · Loaded locally for this session.";
    }catch{get("mode").textContent="Choose a valid KAT Dubai SEO HTML report.";}
    e.target.value="";render();
  });
  read.addEventListener("click",async()=>{
    if(loading)return;
    const key=page.value;
    read.disabled=page.disabled=loading=true;render();
    try{
      const response=await fetch("/.netlify/functions/dubai-review",{method:"GET",cache:"no-store",credentials:"same-origin",
        redirect:"error",headers:{"x-kat":"dubai-review","x-topic":key},signal:AbortSignal.timeout(17000)});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(data.key!==key||!data.en?.checks||!data.ar?.checks)throw Error();
      results.set(key,data);
    }catch{results.set(key,null);}
    finally{read.disabled=page.disabled=loading=false;render();}
  });
  page.addEventListener("change",render);locale.addEventListener("change",render);
  tab.addEventListener("click",()=>{panel.hidden=false;tab.setAttribute("aria-pressed","true");render();});
  render();
}
