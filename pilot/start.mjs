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

mountDesk(document.body,{catalogue,request,catalogueNote:"Synthetic prices for testing only. These are not offers."});
// The preview has no importer, editable fields, lead storage or contact actions.
const get = id => document.getElementById("sd-"+id);
get("file").closest("details").hidden = true;
get("target").closest("label").hidden = true;

import { mountStockDesk } from "./stock-view.mjs";
mountStockDesk();
