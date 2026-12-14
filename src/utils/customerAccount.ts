import { uaePhone, type Fitting } from "./fitting";
import { pendingReceipt, rememberReceipt } from "./customerReceipt";
import { arabicWarranty } from "./productArabic";
import type {PublicKeyCredentialCreationOptionsJSON,PublicKeyCredentialRequestOptionsJSON} from "@simplewebauthn/browser";

type Profile={id:string;name:string;phone:string;offers:boolean};
type Order={ref:string;created_at:string;branch_id:string;status:string;product:string;units:number;
  unit_aed:number;total_aed:number;customer_name:string;warranty:string|null;months:number|null;fitting_request:Fitting|null};

export function setupAccounts(){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<T>(s)!;
 const modal=q<HTMLDialogElement>("#kat-account"), open=q<HTMLButtonElement>("[data-kat-account]");
 if(!modal||!open||!modal.showModal||open.dataset.ready) return;
 open.dataset.ready="true";
 const ar=modal.lang==="ar";
 const t=(en:string,arabic:string)=>ar?arabic:en;
 const field=(key:string)=>q<HTMLInputElement>("[data-ka-"+key+"]");
 const btn=(key:string)=>q<HTMLButtonElement>("[data-ka-"+key+"]");
 const put=(key:string,text:string)=>{q("[data-ka-"+key+"]").textContent=text};
 const title=q("#kat-account-title"), info=q("[data-ka-status]"), list=q("[data-ka-orders]");
 const form=q<HTMLFormElement>("[data-ka-form]"), details=q<HTMLFieldSetElement>("[data-ka-details]");
 const order=q<HTMLElement>("[data-website-order]"),review=order?.querySelector<HTMLDetailsElement>("[data-review]");
 const contact=order?.querySelector<HTMLInputElement>('[name="phone"]'),customer=order?.querySelector<HTMLInputElement>('[name="name"]');
 const before=q("[data-member-before]"),after=q("[data-member-after]");
 const saveCTA=q<HTMLButtonElement>('[data-customer-action="save"]'), checkoutCTA=q<HTMLButtonElement>('[data-customer-action="checkout"]');
 const label=open.title;
 const guestText=q("[data-guest-label]")?.textContent??"";
 const unavailable=t("Account unavailable. You can still order as a guest.","الحساب غير متاح حالياً. يمكنك إتمام الطلب كزائر.");
 const unsupported=t("Passkeys are unavailable. Try a supported browser or continue as a guest.","مفاتيح المرور غير متاحة. جرّب متصفحاً يدعمها أو تابع كزائر.");
 const supports=!!(window.isSecureContext && window.PublicKeyCredential && navigator.credentials);
 const sessionHint="kat-customer-present";
 let user:Profile|null=null,join=true,saving=false,offset=0,stamp=0,attempt=0,checking=0,checkingSession:Promise<void>|undefined;
 let intent:"account"|"checkout"|"save"="account",saved=false,autofill:Profile|null=null;
 const channel=typeof BroadcastChannel!=="undefined"?new BroadcastChannel("kat-consumer-session"):null;
 let abort:undefined|(()=>void);
 function status(text=""){info.textContent=text;if(text&&modal.open) info.scrollIntoView({block:"nearest"})}
 function busy(b:boolean){btn("go").disabled=b;btn("switch").disabled=b;details.disabled=b||!join}
 function sync(){
  const text=user?t("My account","حسابي"):label;
  open.title=text;open.setAttribute("aria-label",text);
  open.querySelector("span")!.textContent=user?text:t("Sign in / Join","دخول / تسجيل");
  if(before){
   before.hidden=false;
   q("[data-guest-label]").textContent=user?t("Orders with your contact number are saved to your account.","تُحفظ الطلبات التي تحمل رقم تواصلك في حسابك."):guestText;
   checkoutCTA.textContent=user?text:t("Sign in or register","الدخول أو التسجيل");
  }
  const r=pendingReceipt();
  btn("claim").hidden=!user||!r||r.phone!==user.phone||saving;
  if(after){
   after.hidden=!r&&!saved;
   q("[data-save-label]").textContent=saved?t("Order saved.","تم حفظ الطلب."):
     saving?t("Saving your order…","جارٍ حفظ الطلب…"):
     user && user.phone!==r?.phone?t("Use an account with this order’s mobile number.","استخدم حساباً برقم هذا الطلب."):
     t("Keep your pro forma invoice and any warranty details. Save before leaving this page, within one hour.","احتفظ بالفاتورة الأولية ومعلومات الضمان إن وجدت. احفظ الطلب قبل مغادرة الصفحة خلال ساعة.");
   saveCTA.disabled=saving;
   saveCTA.textContent=saved?t("My orders","طلباتي"):user?(user.phone===r?.phone?t("Save order","احفظ الطلب"):text):t("Create account & save","أنشئ حساباً واحفظ الطلب");
  }
 }
 function identify(p:Profile|null){
  checking++;stamp++;user=p;
  try{if(p)sessionStorage.setItem(sessionHint,"1");else sessionStorage.removeItem(sessionHint)}catch{}
  if(!p){
   if(autofill && customer?.value===autofill.name)customer.value="";
   if(autofill && contact && uaePhone(contact.value)===autofill.phone)contact.value="";
   autofill=null;list.replaceChildren();saved=false;title.textContent="";put("number","");field("preference").checked=false;
  }
  sync();
 }
 function prefill(){
  if(!user||!review?.open||!customer||!contact||pendingReceipt()||order?.querySelector("form")?.hidden)return;
  if(!contact.value&&!customer.value){customer.value=user.name;contact.value="+"+user.phone;autofill=user}
 }
 async function api<T>(action:string,fields:Record<string,unknown>={}):Promise<T>{
  const r=await fetch("/.netlify/functions/customer",{method:"POST",credentials:"same-origin",cache:"no-store",
   headers:{"Content-Type":"application/json","X-Kat":"account"},
   body:JSON.stringify({action,...fields}),signal:AbortSignal.timeout(19000)});
  const result=await r.json();
  if(!r.ok || result.error)throw Error(result.error||"request");
  return result;
 }
 function lookup(){
  if(checkingSession)return checkingSession;
  const seq=++checking;
  checkingSession=api<Profile|{guest:true}>("me").then(x=>{
   if(seq!==checking)return;
   identify("guest" in x?null:x);prefill();
  }).catch(()=>{if(seq===checking&&user)identify(null)}).finally(()=>{checkingSession=undefined});
  return checkingSession;
 }
 function show(){
  if(!modal.open)modal.showModal();
  title.focus({preventScroll:true});modal.scrollTop=0;
 }
 function auth(create:boolean){
  join=create;
  q("[data-ka-auth]").hidden=false;q("[data-ka-profile]").hidden=true;
  details.hidden=!join;
  const save=intent==="save"&&pendingReceipt();
  title.textContent=join?t("Create your account","أنشئ حسابك"):t("Welcome back","أهلاً بعودتك");
  put("intro",save?t("Save this order and its pro forma invoice to your account.","احفظ هذا الطلب وفاتورته الأولية في حسابك."):
    join?t("Keep your orders, pro forma invoices and warranty details together.","احتفظ بطلباتك وفواتيرك الأولية وتفاصيل الضمان في مكان واحد."):
         t("Use the passkey you saved for Khalid Amin Tyres.","استخدم مفتاح المرور الذي حفظته لحساب خالد أمين تايرز."));
  put("notice",join?t("We save your name and mobile for orders. Sign in with your device passkey. Your number is for contact only. Keep the passkey for future access.","نحفظ اسمك ورقمك للطلبات. رقمك للتواصل فقط. احتفظ بمفتاح المرور على جهازك للدخول لاحقاً."):
    t("Choose your saved passkey and confirm on your device.","اختر مفتاح المرور المحفوظ وأكّد الدخول على جهازك."));
  put("go",join?t("Create account with passkey","إنشاء حساب بمفتاح مرور"):t("Sign in with passkey","الدخول بمفتاح المرور"));
  put("switch",join?t("Already registered? Sign in","لديك حساب؟ سجّل الدخول"):t("New here? Create an account","عميل جديد؟ أنشئ حساباً"));
  busy(false);show();status(supports?"":unsupported);
 }
 function failed(err:unknown){
  const m=(err as Error)?.message;
  if(m==="session"){
   identify(null);form.reset();auth(false);status(t("Sign in again to continue.","سجّل الدخول مجدداً للمتابعة."));return;
  }
  status(m==="limit"?t("Try again in a minute or continue as a guest.","حاول بعد دقيقة أو تابع كزائر."):
   m==="not_saved"?t("Could not save this order. Download your PDF on the order page.","تعذّر حفظ الطلب. نزّل الفاتورة من صفحة الطلب."):
   m==="passkey"||m==="expired"||(err as Error)?.name==="NotAllowedError"||m?.includes("cancel")?
   t("Passkey not confirmed. Try again or continue as a guest.","لم يتم تأكيد مفتاح المرور. حاول مجدداً أو تابع كزائر."):unavailable);
 }
 async function download(o:Order){
  try{
   const {websiteOrderPdf}=await import("./websiteOrderPdf");
   const file=await websiteOrderPdf({ref:o.ref,product:o.product,customer:o.customer_name,branch:city(o),units:o.units,
    unit:Number(o.unit_aed),total:Number(o.total_aed),fitting:o.fitting_request,ar,original:true});
   const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=o.ref+"-proforma.pdf";a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }catch{status(t("Could not generate the PDF. Please try again.","تعذّر تجهيز الفاتورة. حاول مرة أخرى."))}
 }
 function city(o:Order){return o.branch_id==="dubai"?t("Dubai","دبي"):t("Sharjah","الشارقة")}
 function card(o:Order){
  const el=document.createElement("article");
  function add(tag:string,text:string){
   const node=document.createElement(tag);node.textContent=text;el.append(node);return node;
  }
  add("strong",o.product).dir="auto";
  const state=o.status==="paid"?t("Paid","مدفوع"):o.status==="cancelled"?t("Cancelled","ملغي"):t("Unpaid","غير مدفوع");
  const date=new Date(o.created_at).toLocaleDateString(ar?"ar-AE":"en-GB",{timeZone:"Asia/Dubai",dateStyle:"medium"});
  add("p",[city(o),date,state].join(" · "));
  add("p",o.units+" × AED "+o.unit_aed+"  ·  AED "+Number(o.total_aed).toLocaleString("en-AE")).dir="ltr";
  add("small",o.ref).dir="ltr";
  const coverage=ar?arabicWarranty(o.warranty,o.months):(o.warranty||(o.months?o.months+" months warranty":""));
  add("p",coverage?t("Warranty terms","شروط الضمان")+" · "+coverage+" · "+t("Confirm coverage with your invoice at the branch.","أكّد التغطية مع الفرع بفاتورتك."):
   t("Ask the branch about warranty coverage.","استفسر من الفرع عن الضمان."));
  const pdf=add("button",t("Original pro forma PDF","الفاتورة الأولية الأصلية PDF"));
  pdf.onclick=()=>void download(o);
  return el;
 }
 async function history(start=0){
  if(!user)return;
  const rev=++stamp;
  btn("prev").hidden=btn("next").hidden=true;
  list.textContent=t("Loading…","جارٍ التحميل…");
  try{
   const {orders}=await api<{orders:Order[]}>("orders",{offset:start,account:user.id});
   if(rev!==stamp)return;
   offset=start;
   list.replaceChildren(...orders.slice(0,10).map(card));
   if(!orders.length)list.textContent=t("No saved orders yet.","لا توجد طلبات محفوظة بعد.");
   btn("prev").hidden=!start;btn("next").hidden=orders.length<=10;
  }catch(e){if(rev===stamp){list.textContent="";failed(e)}}
 }
 function profile(){
  if(!user)return;
  q("[data-ka-auth]").hidden=true;q("[data-ka-profile]").hidden=false;
  title.textContent=t("Welcome, ","أهلاً ")+user.name;
  put("number","+971 "+user.phone.slice(3,5)+" ••• "+user.phone.slice(-4));
  field("preference").checked=user.offers;sync();show();void history();
 }
 async function saveOrder(){
  const r=pendingReceipt();
  if(!r||!user||saving)return;
  if(r.phone!==user.phone){
   status(t("Your account number differs from the order. Sign in with the matching account.","رقم الحساب مختلف. سجّل الدخول بالحساب المطابق للطلب."));return;
  }
  saving=true;sync();
  const id=user.id;
  try{
   await api("save",{proof:r.proof,account:id});
   if(user?.id!==id)return;
   saved=true;rememberReceipt();status(t("Order saved to your account.","تم حفظ الطلب في حسابك."));
   if(modal.open)void history();
  }catch(e){if(modal.open)failed(e);else if((e as Error).message==="session")identify(null)}
  finally{saving=false;sync()}
 }
 async function enter(source:typeof intent){
  if(modal.open)return;
  intent=source;status();
  const seq=++attempt;
  await lookup();
  if(seq!==attempt)return;
  if(user){
   profile();
   if(source==="save")void saveOrder();
   return;
  }
  form.reset();
  const r=pendingReceipt();
  field("name").value=r?.name||customer?.value||"";
  field("phone").value=r?"+"+r.phone:contact?.value||"";
  field("phone").readOnly=!!r;
  auth(true);
 }
 open.addEventListener("click",()=>void enter("account"));
 checkoutCTA?.addEventListener("click",()=>void enter("checkout"));
 saveCTA?.addEventListener("click",()=>void enter(saved?"account":"save"));
 btn("claim").onclick=()=>void saveOrder();
 btn("switch").onclick=()=>auth(!join);
 btn("prev").onclick=()=>void history(Math.max(0,offset-10));
 btn("next").onclick=()=>void history(offset+10);
 modal.querySelectorAll<HTMLButtonElement>("[data-ka-close]").forEach(b=>b.onclick=()=>modal.close());
 modal.addEventListener("close",()=>{
  attempt++;stamp++;abort?.();abort=undefined;form.reset();list.replaceChildren();
  title.textContent="";put("number","");status();
 });
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!supports){status(unsupported);return}
  if(btn("go").disabled)return;
  const name=field("name").value.trim().replace(/\s+/g," "),phone=uaePhone(field("phone").value);
  if(join&&(!/^[\p{L}\p{M} .’'-]{2,80}$/u.test(name)||!/[\p{L}]/u.test(name))){
   status(t("Enter your name using letters.","أدخل اسمك بالحروف."));field("name").focus();return;
  }
  if(join&&!phone){status(t("Check your UAE mobile number.","تحقّق من رقم الهاتف الإماراتي."));field("phone").focus();return}
  const purpose=join?"register":"login",seq=++attempt;
  const fields=join?{name,phone,offers:field("promos").checked}:{};
  busy(true);status(t("Confirm on your device…","أكّد على جهازك…"));
  try{
   const [keys,{options}]=await Promise.all([import("@simplewebauthn/browser"),api<{options:PublicKeyCredentialCreationOptionsJSON|PublicKeyCredentialRequestOptionsJSON}>("begin",{purpose})]);
   if(seq!==attempt)return;
   abort=()=>keys.WebAuthnAbortService.cancelCeremony();
   const response=join?await keys.startRegistration({optionsJSON:options as PublicKeyCredentialCreationOptionsJSON}):
    await keys.startAuthentication({optionsJSON:options as PublicKeyCredentialRequestOptionsJSON});
   if(seq!==attempt)return;
   abort=undefined;
   const p=await api<Profile>("finish",{purpose,challenge:options.challenge,response,...fields});
   channel?.postMessage("changed");
   if(seq!==attempt){void lookup();return}
   identify(p);prefill();form.reset();profile();
   status(join?t("Your account is ready.","حسابك جاهز."):t("You’re signed in.","تم تسجيل الدخول."));
   if(intent==="save")await saveOrder();
  }catch(e){if(seq===attempt)failed(e)}
  finally{if(seq===attempt){busy(false);abort=undefined}}
 });
 field("preference").addEventListener("change",async()=>{
  if(!user)return;
  const f=field("preference"),id=user.id;f.disabled=true;
  try{
   const p=await api<Profile>("offers",{offers:f.checked,account:id});
   if(id===user?.id){user=p;status(t("Preference saved.","تم حفظ التفضيل."))}
  }catch(e){f.checked=!f.checked;failed(e)}finally{f.disabled=false}
 });
 btn("logout").onclick=async()=>{
  btn("logout").disabled=true;
  try{
   await api("logout");identify(null);channel?.postMessage("changed");modal.close();
  }catch{status(t("Sign out failed. Please retry.","تعذّر تسجيل الخروج. حاول مجدداً."))}
  finally{btn("logout").disabled=false}
 };
 review?.addEventListener("toggle",()=>{if(review.open)void lookup()});
 document.addEventListener("kat:receipt",()=>{
  const r=pendingReceipt();sync();
  if(r&&user?.phone===r.phone)void saveOrder();
 });
 function reset(){modal.close();identify(null)}
 if(channel)channel.onmessage=reset;
 window.addEventListener("pagehide",()=>{modal.close();stamp++;checking++});
 window.addEventListener("pageshow",e=>{if(e.persisted){reset();if(review?.open)void lookup()}});
 open.hidden=false;sync();
 try{if(review?.open||sessionStorage.getItem(sessionHint))void lookup()}catch{}
}
