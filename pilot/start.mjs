import { mountSEO } from "./dubai-view.mjs";
import { mountStockDesk } from "./stock-view.mjs";
import { mountCRM } from "./crm-view.mjs";

const settings=new URLSearchParams(location.search);
const city=settings.get("branch")==="dubai"?"dubai":"sharjah";
const place=city==="dubai"?"Dubai":"Sharjah";
const view=["seo","crm"].includes(settings.get("view"))?settings.get("view"):"stock";
const desk=document.querySelector(".sd");
document.title=place+" desk · Khalid Amin Tyres";
desk.querySelector(".sd-over").textContent=city==="dubai"?"Al Quoz Industrial Area 1 / Dubai":"Industrial Area 4 / Sharjah";
desk.querySelector("h1").textContent=place+" desk";
for(const id of ["sd-sales-tab","sd-sales","sd-note","sd-footer"])document.getElementById(id)?.remove();
desk.querySelector(".sd-status")?.remove();
const voice=document.createElement("a");
voice.className="kat-voice";
voice.href="/voice?branch="+city;
voice.textContent="Voice test";
desk.querySelector(".sd-top").append(voice);
const switcher=document.createElement("nav");
switcher.className="kat-switch";
switcher.setAttribute("aria-label","Choose branch");
const branchLinks=[];
for(const [value,label] of [["sharjah","Sharjah"],["dubai","Dubai"]]){
  const link=document.createElement("a");
  link.textContent=label;
  if(value===city)link.setAttribute("aria-current","page");
  switcher.append(link);
  branchLinks.push([link,value]);
}
desk.querySelector(".sd-intro").append(switcher);
const crmTab=document.createElement("button");
crmTab.type="button";crmTab.id="sd-crm-tab";crmTab.textContent="CRM";
crmTab.setAttribute("aria-controls","sd-crm");
desk.querySelector(".sd-nav").append(crmTab);
const panel=document.createElement("section");
panel.id="sd-crm";panel.setAttribute("aria-label",place+" enquiries");panel.hidden=true;
desk.querySelector("#sd-seo").after(panel);
const crm=mountCRM(panel,city);
mountSEO(city);
mountStockDesk(city,view,offer=>{crmTab.click();crm.prefill(offer);});
function coordinate(active){
  for(const [a,branch] of branchLinks)a.href="/?branch="+branch+"&view="+active;
  for(const tab of ["stock","seo","crm"]){
    const shown=tab===active;
    document.getElementById("sd-"+tab).hidden=!shown;
    document.getElementById("sd-"+tab+"-tab").setAttribute("aria-pressed",String(shown));
  }
  if(active==="crm")crm.activate();
}
for(const id of ["stock","seo","crm"]) {
  document.getElementById("sd-"+id+"-tab").addEventListener("click",()=>coordinate(id));
}
coordinate(view);
