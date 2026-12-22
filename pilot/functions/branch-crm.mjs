import {getStore} from "@netlify/blobs";
import {ownerRequest,readCatalogue} from "./sharjah-stock.mjs";
import {offer} from "../sell.mjs";
import {readLead,readSheet,report,sameSpec} from "../crm-core.mjs";

const reply=(status,body)=>Response.json(body,{status,headers:{
  "Cache-Control":"private, no-store","Netlify-CDN-Cache-Control":"no-store",
  "X-Content-Type-Options":"nosniff","Vary":"Cookie, Origin, Authorization, X-Branch"
}});
const fail=(code,error)=>reply(code,{error});
const open=city=>getStore({name:"pilot-enquiries-v1-"+city,consistency:"strong"});
const key="worksheet";
const maxBytes=1024;

async function body(req,city) {
  const reader=req.body?.getReader();
  if(!reader)throw Error("empty");
  const bytes=new Uint8Array(maxBytes);
  let used=0;
  try {
    while(true){
      const chunk=await reader.read();
      if(chunk.done)break;
      if(used+chunk.value.byteLength>maxBytes){await reader.cancel();throw Error("size");}
      bytes.set(chunk.value,used);
      used+=chunk.value.byteLength;
    }
  } finally {reader.releaseLock();}
  const data=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(0,used)));
  if(data?.action!=="save" || Object.keys(data).length!==2)throw Error("command");
  return readLead(data.lead,city);
}

async function product(lead,prior,city,env,send,clock) {
  if(!lead.slug)return {title:"",spec:lead.spec};
  if(prior && ["slug","spec","qty","kind","quoteAed"].every(field=>lead[field]===prior[field]))
    return {title:prior.title,spec:prior.spec};
  // No lead fields or identifiers are sent to the public catalogue.
  const data=await readCatalogue(env,send,clock(),city);
  const row=data.rows.find(r=>r.slug===lead.slug && r.kind===lead.kind && r.city===city);
  if(!row || !row.title || !sameSpec(lead.kind,lead.spec,row.size))return null;
  if(lead.quoteAed!==null) {
    const match=offer(row,lead.qty,clock());
    if(!match.canQuote || match.totalFils!==Math.round(lead.quoteAed*100))return null;
  }
  // A link may have a nonstandard display size. Retain the reviewed reference
  // without trying to interpret an unfamiliar specification.
  let spec=lead.spec;
  if(!spec && row.size) {
    try {spec=readLead({...lead,spec:row.size},city).spec;}catch{spec="";}
  }
  return {title:row.title,spec};
}

export async function serveCRM(req,ctx,env,store=open,send=fetch,clock=Date.now) {
  const city=req.headers.get("x-branch");
  if(!["sharjah","dubai"].includes(city) || ctx?.deploy?.context!=="production" ||
     ctx.deploy.published!==true || !ownerRequest(req,ctx,env,"branch-crm") ||
     (req.method==="POST" && req.headers.get("origin")!==new URL(req.url).origin))
    return fail(403,"access");
  if(!["POST","GET"].includes(req.method))return fail(405,"method");
  let lead;
  if(req.method==="POST") {
    if(!/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers.get("content-type")||""))
      return fail(415,"format");
    if(Number(req.headers.get("content-length"))>maxBytes)return fail(413,"size");
    try{lead=await body(req,city);}catch{return fail(400,"invalid");}
  }
  try {
    const bucket=store(city);
    const current=await bucket.getWithMetadata(key,{type:"json",consistency:"strong"});
    const rows=current===null?[]:readSheet(current.data,city);
    if(!lead)return reply(200,report(city,rows,clock()));
    if(current && (typeof current.etag!=="string" || !current.etag.trim()))return fail(503,"unavailable");
    const idx=rows.findIndex(x=>x.ref===lead.ref),prior=rows[idx];
    if(lead.version!==(prior?.version??0))return fail(409,"conflict");
    if(prior?.optOut && !lead.optOut)return fail(409,"opt_out");
    const item=await product(lead,prior,city,env,send,clock);
    if(!item)return fail(409,"catalogue");
    const now=clock(),updatedAt=new Date(now).toISOString();
    rows[idx<0?rows.length:idx]={...lead,...item,version:lead.version+1,
      createdAt:prior?.createdAt??updatedAt,updatedAt};
    // One owner worksheet per branch. Reject a stale read or concurrent create.
    // Never fall back to an unconditional write, retry or remove a saved enquiry.
    const condition=current===null?{onlyIfNew:true}:{onlyIfMatch:current.etag};
    const result=await bucket.setJSON(key,{city,rows},condition);
    if(result?.modified===false)return fail(409,"conflict");
    if(result?.modified!==true)return fail(503,"unavailable");
    return reply(200,report(city,rows,now));
  }catch{return fail(503,"unavailable");}
}
export default (req,ctx)=>serveCRM(req,ctx,process.env);
