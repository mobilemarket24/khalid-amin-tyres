import { parse } from "parse5";
import { topics, branchTopics, domain, destination } from "../dubai-topics.mjs";
import { ownerRequest } from "./sharjah-stock.mjs";

const json=(status,data)=>Response.json(data,{status,headers:{
  "Cache-Control":"private, no-store","Netlify-CDN-Cache-Control":"no-store",
  "X-Content-Type-Options":"nosniff","Vary":"Cookie, Origin, Authorization"
}});
async function read(path,send,xml=false) {
  const res=await send(domain+path,{method:"GET",redirect:"error",credentials:"omit",
    headers:{Accept:xml?"application/xml, text/xml":"text/html"},signal:AbortSignal.timeout(10000)});
  if(res.status!==200||!res.body||(!xml&&!res.headers.get("content-type")?.includes("text/html")))throw Error("Page unavailable");
  const stream=res.body.getReader(),decoder=new TextDecoder();
  let size=0,body="";
  while(true){
    const {done,value}=await stream.read();
    if(done) break;
    if((size+=value.length)>4000000){await stream.cancel();throw Error("Too large");}
    body+=decoder.decode(value,{stream:true});
  }
  return [body+decoder.decode(),res.headers.get("x-robots-tag")||""];
}
const tidy=text=>String(text||"").replace(/\s+/g," ").trim().slice(0,350);
const content=node=>node.nodeName==="#text"?node.value:(node.childNodes||[]).map(content).join("");
export function inspect(html,header,topic,lang){
  const target=domain+destination(topic,lang);
  const titles=[],heads=[],descriptions=[],canon=[],alts=[],links=new Set(),robots=[header];
  let locale="",dir="",areaHint=false;
  // Check placeholder copy only. A city hint cannot establish where a request goes.
  const otherArea=topics.includes(topic)?/\bAl[ -]?Majaz\b|المجاز/iu:/\bAl[ -]?Quoz\b|القوز/iu;
  function visit(node){
    const name=node.tagName;
    if(["script","style","template","svg","noscript"].includes(name))return;
    const a=Object.fromEntries((node.attrs||[]).map(x=>[x.name,x.value]));
    if(name==="html"){locale=a.lang||"";dir=a.dir||"";}
    if(name==="title")titles.push(tidy(content(node)));
    if(name==="h1")heads.push(tidy(content(node)));
    if(name==="meta"){
      const t=(a.name||"").toLowerCase();
      if(t==="description")descriptions.push(tidy(a.content));
      if(["robots","googlebot"].includes(t))robots.push(tidy(a.content));
    }
    if(name==="link"){
      const rel=(a.rel||"").toLowerCase().split(/\s+/);
      if(rel.includes("canonical"))canon.push(a.href);
      const code=a.hreflang?.trim().toLowerCase();
      if(rel.includes("alternate")&&/^(en|ar)(-ae)?$/.test(code))alts.push([code,a.href]);
    }
    if(topic.key==="mobile"&&["input","textarea"].includes(name)&&otherArea.test(a.placeholder||""))areaHint=true;
    if(name==="a"&&a.href){try{const u=new URL(a.href,target);if(u.origin===domain)links.add(u.pathname);}catch{}}
    for(const child of node.childNodes||[])visit(child);
  }
  visit(parse(html));
  if(!titles.length&&!heads.length)throw Error("No page data");
  const alternateCodes=alts.map(([code])=>code).sort();
  const checks={
    "Single title":titles.length===1&&!!titles[0],
    "Single description":descriptions.length===1&&!!descriptions[0],
    "Single H1":heads.length===1&&!!heads[0],
    "Self canonical":canon.length===1&&canon[0]===target,
    "Language and direction":locale.toLowerCase().split("-")[0]===lang&&
      (lang==="ar"?dir.toLowerCase()==="rtl":!dir||dir.toLowerCase()==="ltr"),
    "EN and AR alternates":new Set(alternateCodes).size===alts.length&&
      ["en","ar"].every(l=>alternateCodes.some(code=>code.split("-")[0]===l))&&
      alts.every(([code,href])=>href===domain+destination(topic,code.split("-")[0])),
    "No noindex directive":!robots.some(s=>/\b(noindex|none)\b/i.test(s))
  };
  if(areaHint)checks["Area example may belong to the other branch. Verify the selected city in the open form."]=false;
  return {lang,title:titles[0],description:descriptions[0],h1:heads[0],checks,alternateCodes,
    linked:(topics.includes(topic)?topics:branchTopics("sharjah")).filter(t=>t!==topic&&links.has(destination(t,lang))).map(t=>t.key)};
}
async function sitemap(topic,send){
  try{
    const [idx]=await read("/sitemap-index.xml",send,true);
    if(!idx.includes(domain+"/sitemap-0.xml"))return null;
    const [xml]=await read("/sitemap-0.xml",send,true);
    if(!xml.includes("<urlset"))return null;
    return ["en","ar"].map(lang=>xml.includes("<loc>"+domain+destination(topic,lang)+"</loc>"));
  }catch{return null;}
}
export async function review(req,ctx,env,send,city="dubai"){
  if(req.method!=="GET")return json(405,{error:"read_only"});
  if(!["dubai","sharjah"].includes(city)||!ownerRequest(req,ctx,env,city+"-review"))return json(403,{error:"access"});
  const topic=branchTopics(city).find(t=>t.key===req.headers.get("x-topic"));
  if(!topic)return json(400,{error:"unknown_topic"});
  try{
    const [en,ar,map]=await Promise.all([
      ...["en","ar"].map(async lang=>{
        const [html,header]=await read(destination(topic,lang),send);
        return inspect(html,header,topic,lang);
      }),
      topic.key==="mobile"?sitemap(topic,send):null
    ]);
    const reciprocal=en.checks["EN and AR alternates"]&&ar.checks["EN and AR alternates"]&&
      en.alternateCodes.join(",")===ar.alternateCodes.join(",");
    for(const page of [en,ar]){
      page.checks["Reciprocal HTML language links"]=reciprocal;
      delete page.alternateCodes;
    }
    return json(200,{city,key:topic.key,en,ar,map,at:new Date().toISOString()});
  }catch{return json(503,{error:"pair_unavailable"});}
}
export default (req,ctx)=>review(req,ctx,process.env,fetch);
