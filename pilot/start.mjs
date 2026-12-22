import {mountDesk, examples} from "./desk.mjs";
const samples = ["sales-en","sales-ar","alignment"];
const catalogue = [
  ["Example A","114T",42000,true], ["Example B","115V",51000,true], ["Example C","115H",64000,false]
].map(([title,rating,fils,setListed])=>({title,rating,size:"275/60R20",fils,setListed,pairListed:setListed}));

async function request(task, input) {
  let sample;
  if (task === "status") sample = "status";
  if (task === "sales") sample = samples[examples.findIndex(([lang,text]) => lang === input.language && text === input.message)];
  if (task === "seo" && !input.target) sample = "seo";
  if (!sample) throw Error("Choose a fixed example");
  const result = await fetch("/.netlify/functions/pilot-desk", {
    method:"POST", credentials:"same-origin", redirect:"error", cache:"no-store",
    signal:AbortSignal.timeout(18000),
    headers:{"x-kat":"sharjah-pilot","Content-Type":"application/json"},
    body:JSON.stringify({sample})
  });
  if (result.status === 409) throw Error("Sample already used");
  if (!result.ok || !result.headers.get("content-type")?.includes("application/json")) throw Error("Unavailable");
  return result.json();
}

import { mountDubaiSEO } from "./dubai-view.mjs";
const settings=new URLSearchParams(location.search);
const city=settings.get("branch")==="dubai"?"dubai":"sharjah";
const switcher=document.createElement("nav");
switcher.className="kat-switch";
switcher.setAttribute("aria-label","Choose branch");
for(const [value,label] of [["sharjah","Sharjah"],["dubai","Dubai"]]){
  const link=document.createElement("a");
  link.href=value==="dubai"?"/?branch=dubai&view=seo":"/";
  link.textContent=label;
  if(value===city)link.setAttribute("aria-current","page");
  switcher.append(link);
}
document.querySelector(".sd-intro").append(switcher);
if(city==="sharjah"){
mountDesk(document.body,{catalogue,request,catalogueNote:"Synthetic prices for testing only. These are not offers."});
// The preview has no importer, editable fields, lead storage or contact actions.
const get = id => document.getElementById("sd-"+id);
get("file").closest("details").hidden = true;
get("target").closest("label").hidden = true;

} else {
  document.title="Dubai desk · Khalid Amin Tyres";
  document.querySelector(".sd-over").textContent="Al Quoz Industrial Area 1 / Dubai";
  document.querySelector(".sd h1").textContent="Dubai desk";
  for(const id of ["sd-sales-tab","sd-sales","sd-note","sd-footer"])document.getElementById(id)?.remove();
  document.querySelector(".sd-status")?.remove();
  document.querySelector(".sd").classList.add("is-dubai");
  mountDubaiSEO();
}
import { mountStockDesk } from "./stock-view.mjs";
mountStockDesk(city,city==="dubai" && settings.get("view")==="seo");
