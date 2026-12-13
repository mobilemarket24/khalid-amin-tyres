import { createClient } from "@supabase/supabase-js";
import { vehicleFitments, documents } from "../data/vehicleFitments";
import { rims } from "../data/labRims.mjs";
import { getWhatsAppUrl } from "./whatsapp";
import { normalizeTyreSize, tyreResultsUrl } from "./tyreResultsRoute";
import { sidePreview } from "./sidePreview";

type Item = {id:string; name:string; gen?:string};
type Spec = {tire:string; rim:string; spec:string};
type Pair = {oe:boolean|null; front:Spec|null; rear:Spec|null; single:boolean; xl?:boolean; runFlat?:boolean};
type Result = {name:string; pcd:string; rearPcd:string; generation:string; wheels:Pair[]};
type Stock = Record<string,{price:number|null; branches:string[]}[]>;
type Params = Record<string,string>;
class PreviewError extends Error{
  constructor(code:string,readonly status:number){super(code);}
}
const $ = <E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E;
const field = (id:string)=>$<HTMLSelectElement>(id);
const button = (id:string)=>$<HTMLButtonElement>(id);
const text = (id:string)=>$<HTMLInputElement>(id);
function add<K extends keyof HTMLElementTagNameMap>(target:HTMLElement,tag:K,copy="",cls=""){
  const n=document.createElement(tag);
  n.textContent=copy;
  if(cls)n.className=cls;
  target.append(n);
  return n;
}
function link(target:HTMLElement, label:string, url:string, cls=""){
  const a=add(target,"a",label,cls);
  a.href=url; a.rel="noopener noreferrer"; a.target="_blank";
}

export function boot(){
  const ar=document.documentElement.lang==="ar";
  const t=(en:string,arabic:string)=>ar?arabic:en;
  const local=sidePreview(t);
  const auth=createClient(import.meta.env.PUBLIC_SUPABASE_URL,import.meta.env.PUBLIC_SUPABASE_ANON_KEY,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
  }).auth;
  const stock:Stock=JSON.parse($("stock").textContent||"{}");
  const [make,model,year,version,body,color]=["make","model","year","version","body","color"].map(field);
  const fields=[make,model,year,version];
  const photos=[...document.querySelectorAll<HTMLButtonElement>("[data-wheel]")];
  let token="", selected="", imageUrl="", last:Result|undefined, timer=0;
  let noTemplate=false;
  let busy=false;
  const endpoint="/.netlify/functions/wheel-lab";
  const errors:Params={
    login:t("Email or password didn’t match. Check your saved shop admin login for khalidamintyres.com.","البريد أو كلمة المرور غير صحيحة. تحقق من بيانات دخول إدارة المتجر المحفوظة باسم khalidamintyres.com."),
    attempts:t("Too many sign-in attempts. Wait a few minutes before trying again.","محاولات دخول كثيرة. انتظر بضع دقائق قبل المحاولة مجدداً."),
    confirmEmail:t("Confirm the shop admin email before signing in.","أكّد بريد إدارة المتجر قبل تسجيل الدخول."),
    loginService:t("Shop sign-in is unavailable. Try again later.","تسجيل الدخول إلى المتجر غير متاح حالياً. حاول لاحقاً."),
    role:t("This account does not have shop admin access.","هذا الحساب غير مخوّل لإدارة المتجر."),
    signin:t("Session ended. Sign in again.","انتهت الجلسة. أعد تسجيل الدخول."),
    auth:t("Shop permissions could not be checked. Try again.","تعذر التحقق من صلاحياتك. حاول مجدداً."),
    key:t("Reconnect using your Sandbox API key.","أعد الاتصال بمفتاح Sandbox."),
    plan:t("Wheel-Size refused this request. Check the key, quota and API permissions.","رفض Wheel-Size الطلب. تحقق من المفتاح والحصة والصلاحيات."),
    quota:t("Wheel-Size limit reached. Try later.","اكتملت حصة Wheel-Size. حاول لاحقاً."),
    empty:t("No matching record. Check the vehicle details.","لا توجد بيانات مطابقة. تحقق من مواصفات السيارة."),
    photo:t("The browser could not display the returned photo.","تعذّر عرض الصورة في المتصفح."),
    photoFile:t("The rim photo could not be used. Try the shop link or a different rim.","تعذّر استخدام صورة الجنط. جرّب رابط المتجر أو جنطاً آخر."),
    photoRejected:t("Wheel-Size rejected the preview request. Try the original colour or switch image source.","رفض Wheel-Size طلب المعاينة. جرّب اللون الأصلي أو غيّر مصدر الصورة."),
    photoAccess:t("Wheel-Size denied the image request. Check Configurator access for this key.","رفض Wheel-Size طلب الصورة. تحقّق من صلاحية المفتاح لمعاينة الجنوط."),
    photoMissing:t("Wheel-Size could not find this vehicle template. Tyre results are unchanged.","لم يجد Wheel-Size قالب السيارة هذا. نتائج الإطارات لم تتغيّر."),
    photoColor:t("The selected paint colour was rejected. Choose Original colour.","تم رفض اللون المحدد. اختر اللون الأصلي."),
    photoTimeout:t("The wheel preview timed out. No second request was made.","انتهت مهلة معاينة الجنط. لم نرسل طلباً آخر."),
    photoService:t("No usable response from the wheel preview service. Try later.","تعذر الحصول على رد من خدمة معاينة الجنوط. حاول لاحقاً."),
    photoJson:t("The preview service returned data without an embedded photo.","أعادت خدمة المعاينة بيانات دون صورة مرفقة."),
    photoFormat:t("The preview service returned an unsupported image format.","أعادت خدمة المعاينة صورة بصيغة غير مدعومة."),
    photoLarge:t("The preview exceeds the image delivery limit.","تجاوز حجم صورة المعاينة الحد المسموح به."),
    provider:t("The provider did not return a usable result. Try again manually.","لم تصل نتيجة صالحة من الخدمة. أعد المحاولة يدوياً."),
    request:t("Check the selected vehicle, year and version.","تحقق من السيارة والسنة والفئة."),
    network:t("Could not complete the request. Check your connection and try again.","تعذر إكمال الطلب. تحقق من الاتصال وحاول مجدداً."),
  };
  function message(s="",bad=false){
    const m=$("status");m.hidden=!s;m.textContent=s;m.classList.toggle("bad",bad);
  }
  const password=text("password"),visibility=button("visibility");
  function reveal(show:boolean){
    password.type=show?"text":"password";
    visibility.textContent=show?t("Hide","إخفاء"):t("Show","إظهار");
    visibility.setAttribute("aria-label",show?t("Hide password","إخفاء كلمة المرور"):t("Show password","إظهار كلمة المرور"));
  }
  visibility.onclick=()=>reveal(password.type==="password");
  document.addEventListener("visibilitychange",()=>{if(document.hidden)reveal(false)});
  function rimStatus(s="",bad=false){
    const m=$("renderStatus");m.hidden=!s;m.textContent=s;m.classList.toggle("bad",bad);
  }
  async function run(job:()=>Promise<void>,stage:"photos"|"render"|"general"="general"){
    if(busy)return;
    busy=true;
    $("gate").inert=$("trial").inert=true;
    button("logout").disabled=true;
    message(t("Checking…","جارٍ التحقق…"));
    try{await job();}
    catch(e){
      const code=e instanceof Error?e.message:"network";
      if(code==="key" || code==="plan") $("keyPanel").hidden=false;
      if(code==="signin" && $("gate").hidden){void exit();return;}
      if(["photoRejected","photoFile","photoFormat","photoJson"].includes(code))$("photoFallback").hidden=false;
      const info=e instanceof PreviewError?" · "+code+" "+e.status+" · #"+body.value+" · "+(text("useUrl").checked?"URL":"JPEG"):"";
      const reason=(errors[code]||errors.network)+info;
      message(reason,true);
      if(stage==="render")rimStatus(reason,true);
      if(stage==="photos"){
        setRenderReady();
        $("photoNote").textContent=reason+" "+t("You can still open shop wheel photos below.","يمكنك فتح صور جنوط المتجر أدناه.");
        $("studio").scrollIntoView({block:"start"});
      }
    } finally{
      busy=false; $("gate").inert=$("trial").inert=false;
      button("logout").disabled=false;
    }
  }
  async function call(action:string,data:Params={}):Promise<Response>{
    const response=await fetch(endpoint,{
      method:"POST",credentials:"same-origin",cache:"no-store",redirect:"error",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+token,"X-Kat-Trial":"1"},
      body:JSON.stringify({action,...data}),
      signal:AbortSignal.timeout(32000)
    });
    if(!response.ok){
      const problem=await response.json().catch(()=>({}));
      const code=Object.hasOwn(errors,problem?.error)?problem.error:"network";
      if(action==="preview" && Number.isInteger(problem?.upstream))throw new PreviewError(code,problem.upstream);
      throw Error(code);
    }
    return response;
  }
  async function items(action:string,data:Params={}):Promise<Item[]>{
    return (await (await call(action,data)).json()).rows;
  }
  function forgetImage(){
    rimStatus();
    if(imageUrl)URL.revokeObjectURL(imageUrl);
    imageUrl="";
    $("output").hidden=true;
    $("composite").removeAttribute("src");
    $("caption").textContent="";
  }
  let ending=false;
  async function exit(){
    if(ending)return;
    ending=true;
    local.clean();
    window.clearTimeout(timer);
    $("gate").hidden=$("trial").hidden=$("logout").hidden=true;
    message(t("Ending session…","جارٍ إنهاء الجلسة…"));
    text("key").value=text("password").value="";
    forgetImage();
    token="";
    const clear=fetch(endpoint,{method:"POST",credentials:"same-origin",keepalive:true,
      headers:{"Content-Type":"application/json","X-Kat-Trial":"1"},body:JSON.stringify({action:"clear"})});
    await Promise.race([
      Promise.allSettled([clear,auth.signOut({scope:"local"})]),
      new Promise(resolve=>window.setTimeout(resolve,5500)),
    ]);
    location.reload();
  }
  $("logout").onclick=exit;
  window.addEventListener("pagehide",()=>{
    local.clean();
    forgetImage();token="";text("key").value=text("password").value="";$("trial").hidden=true;
  });
  window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
  $("login").onsubmit=e=>{
    e.preventDefault();
    void run(async()=>{
      const credentials={email:text("email").value.trim(),password:password.value};
      reveal(false);
      password.value="";
      const {data,error}=await auth.signInWithPassword(credentials);
      if(error){
        if(error.status===429 || error.code==="over_request_rate_limit")throw Error("attempts");
        if(error.code==="invalid_credentials" || error.message==="Invalid login credentials")throw Error("login");
        if(error.code==="email_not_confirmed")throw Error("confirmEmail");
        if(error.status===0 || error.name==="AuthRetryableFetchError")throw Error("network");
        throw Error("loginService");
      }
      if(!data.session)throw Error("loginService");
      token=data.session.access_token;
      let access;
      try{
        access=await (await call("access")).json();
      }catch(e){
        token="";
        await auth.signOut({scope:"local"}).catch(()=>{});
        throw e instanceof Error && e.message==="signin"?Error("auth"):e;
      }
      $("gate").hidden=$("language").hidden=true;
      $("trial").hidden=$("logout").hidden=false;
      $("keyLabel").hidden=text("key").disabled=!!access.preset;
      window.clearTimeout(timer);
      timer=window.setTimeout(exit,45*60*1000);
      message();
      if(location.hash==="#studio")$("studio").scrollIntoView({block:"start"});
    });
  };
  function fill(control:HTMLSelectElement, options:Item[],hint=t("Select","اختر")){
    control.replaceChildren(new Option(hint,""));
    for(const item of options){
      const option=new Option(item.name,item.id);
      if(item.gen)option.dataset.gen=item.gen;
      control.add(option);
    }
    control.disabled=!options.length;
  }
  const label=(f:HTMLSelectElement)=>f.value?f.selectedOptions[0].text:"";
  const identity=()=>[make,model,year].map(label).join(" ");
  const query=()=>({make:make.value,model:model.value,year:year.value});
  function generation(){
    const selectedGen=version.selectedOptions[0]?.dataset.gen;
    if(selectedGen && last?.generation && selectedGen!==last.generation)return "";
    return selectedGen || last?.generation || "";
  }
  function resetSource(){
    $("photoFallback").hidden=true;
    text("useUrl").checked=false;
  }
  function clearPhoto(keepWheel=false){
    forgetImage();
    resetSource();
    if(!keepWheel){
      local.clean();
      selected="";$("choice").textContent="";
      $("wheelDetail").hidden=true;
      $("wheelPhoto").removeAttribute("src");$("wheelLink").removeAttribute("href");
      photos.forEach(b=>b.setAttribute("aria-pressed","false"));
    }
    fill(color,[],t("Original colour","اللون الأصلي"));
    $("loadColours").hidden=$("nextStep").hidden=true;
    button("render").hidden=button("render").disabled=true;
  }
  function setRenderReady(){
    const ok=!!selected && !!body.value && !!generation() && !$("config").hidden &&
      body.selectedOptions[0]?.dataset.gen===generation();
    button("render").hidden=button("render").disabled=!ok;
    const next=button("nextStep");
    next.hidden=!selected || ok;
    next.textContent=noTemplate?t("Change vehicle for Wheel-Size","تغيير السيارة في Wheel-Size"):
      !version.value?t("Choose vehicle","اختر السيارة"):$("config").hidden?
      t("Check vehicle photos","تحقق من توفر صور السيارة"):t("Choose matching body","اختر الهيكل المطابق");
  }
  function reset(from:number){
    last=undefined;noTemplate=false;clearPhoto();fill(body,[]);
    for(let i=from+1;i<fields.length;i++)fill(fields[i],[]);
    $("byYear").hidden=$("result").hidden=$("config").hidden=true;
    $("photoNote").textContent=t("Choose a wheel to try it on your own photo or explore the Patrol Y63 illustration before choosing a vehicle.","اختر جنطاً لتجربته على صورتك أو استعرضه على نموذج باترول Y63 قبل اختيار السيارة.");
    $("result").replaceChildren();$("chosen").textContent="";
    button("search").disabled=!version.value;
    message();
  }
  $("reset").onclick=()=>{make.value="";reset(0);make.focus()};
  $("connect").onsubmit=e=>{
    e.preventDefault();
    void run(async()=>{
      const key=text("key").value.trim();text("key").value="";
      reset(-1);
      const rows=await items("connect",{key});
      if(!rows.length)throw Error("empty");
      fill(make,rows);$("keyPanel").hidden=$("tryPatrol").hidden=true;$("lookup").hidden=false;
      message();make.focus();
    });
  };
  fields.forEach((f,i)=>f.onchange=()=>{
    reset(i);
    if(!f.value)return;
    if(i===3){
      $("chosen").textContent=identity()+" · "+label(version);return;
    }
    void run(async()=>{
      const rows=await items(["models","years","versions"][i],query());
      if(i===1)rows.sort((a,b)=>Number(b.id)-Number(a.id));
      if(i===2){
        const labels=rows.map(o=>o.name);
        for(const row of rows)if(labels.filter(s=>s===row.name).length>1)row.name+=" · "+row.id;
      }
      fill(fields[i+1],rows);
      if(!rows.length){
        message(t("No Middle East entry for this selection. No other market was substituted.","لا تتوفر بيانات لهذا الاختيار في الشرق الأوسط. لم نستخدم سوقاً آخر."),true);
      }else message();
    });
  });

  function contact(target:HTMLElement, car:string, lines:string[]){
    const row=add(target,"div","","actions");
    const prompt=[t("Please verify the tyre sizes, fitting, stock and price.","يرجى التحقق من المقاس والتركيب والتوفر والسعر."),car,...lines].join("\n");
    link(row,t("WhatsApp Sharjah","واتساب الشارقة"),getWhatsAppUrl("sharjah",prompt));
    link(row,t("WhatsApp Dubai","واتساب دبي"),getWhatsAppUrl("dubai",prompt));
  }
  function displaySide(target:HTMLElement, title:string, side:Spec){
    const box=add(target,"div","","line");
    const tyre=add(box,"div");
    add(tyre,"span",title);
    add(tyre,"strong",side.tire).dir="ltr";
    add(tyre,"span",[side.spec,side.rim].filter(Boolean).join(" · ")).dir="ltr";
    const size=normalizeTyreSize(side.tire);
    const rows=stock[size]||[];
    if(!rows.length){
      add(box,"p",size?t("No stock listed online. Ask a branch.","غير متوفر على الموقع. استفسر من الفرع."):t("Ask a branch to match this format.","اطلب مطابقة المقاس من الفرع."));
      return;
    }
    const offer=add(box,"div");
    link(offer,t("Shop by size","تسوّق بالمقاس")+" ("+rows.length+")",tyreResultsUrl(ar,size),"buy");
    const prices=rows.flatMap(x=>x.price?[x.price]:[]);
    const branches=[["sharjah",t("Sharjah","الشارقة")],["dubai",t("Dubai","دبي")]]
      .filter(([id])=>rows.some(r=>r.branches.includes(id))).map(([,name])=>name);
    add(offer,"p",branches.join(" + ")+(prices.length?t(" · from AED "," · من ")+Math.min(...prices).toLocaleString("en-AE")+t(" each"," درهم للإطار"):""));
  }
  function displayPair(target:HTMLElement, p:Pair, car:string){
    const row=add(target,"div","","option");
    const flags=[p.xl&&"XL",p.runFlat&&"Run-flat"].filter(Boolean).join(" · ");
    if(flags)add(row,"b",flags);
    const lines:string[]=[];
    const side=(label:string,axle:Spec)=>{
      displaySide(row,label,axle);
      lines.push([label,axle.tire,axle.spec,axle.rim].filter(Boolean).join(" "));
    };
    if(p.front && !p.rear && p.single)side(t("Front & rear","أمام وخلف"),p.front);
    else{
      if(p.front)side(t("Front","أمام"),p.front);
      if(p.rear)side(t("Rear","خلف"),p.rear);
      if(!p.rear||!p.front)add(row,"p",t("One axle is missing. Confirm both before ordering.","بيانات أحد المحورين ناقصة. تحقق من الاثنين قبل الطلب."),"note");
    }
    contact(row,car,[p.oe===true?t("Factory listing","مقاس المصنع"):t("Possible alternative, verify first","بديل محتمل يحتاج إلى تأكيد"),...lines,flags]);
  }
  function review(target:HTMLElement,oe:Pair[]){
    const compact=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]/g,"");
    const refs=vehicleFitments.filter(c=>compact(c.make)===compact(make.value) &&
      compact(c.model)===compact(model.value) && c.years.includes(Number(year.value)));
    if(!refs.length)return;
    const box=add(target,"div","","option");
    const pick=add(box,"label",t("Cross-check your exact trim and original wheels","قارن مع الفئة والجنط الأصلي حسب مواصفات الوكيل"));
    const menu=add(pick,"select");menu.dir="ltr";menu.id="referenceTrim";
    fill(menu,refs.map(c=>({id:c.id,name:c.trim})),t("Choose a shop reference","اختر الفئة للمقارنة"));
    const note=add(box,"div");
    menu.onchange=()=>{
      note.replaceChildren();
      const c=refs.find(row=>row.id===menu.value);
      if(!c)return;
      const matched=oe.some(p=>{
        const front=normalizeTyreSize(p.front?.tire);
        const rear=p.rear?normalizeTyreSize(p.rear.tire):p.single?front:"";
        return front===c.front && rear===(c.rear||c.front);
      });
      add(note,"h3",c.rear?c.front+" / "+c.rear:c.front).dir="ltr";
      add(note,"p",matched?
        t("These dimensions appear among the factory options. Check the door label and ratings before fitting.","تظهر هذه الأبعاد ضمن خيارات المصنع. تحقق من ملصق الباب والحمولة والسرعة قبل التركيب."):
        t("No exact axle match in the factory results. Check the engine, trim and wheel size before relying on this result.","لم تتطابق مقاسات المحورين مع بيانات المصنع. تحقق من المحرك والفئة والجنط قبل اعتماد النتيجة."),matched?"":"note");
      link(note,t("Check the manufacturer specification ↗","راجع مواصفات المصنع ↗"),documents[c.source]);
    };
  }
  function display(target:HTMLElement,r:Result){
    const car=identity()+" · "+r.name;
    add(target,"small","Wheel-Size · MEDM");
    add(target,"h2",car).dir="auto";
    if(r.pcd)add(target,"p","PCD · "+[r.pcd,r.rearPcd].filter(Boolean).join(" / ")).dir="ltr";
    add(target,"p",t("Confirm the trim, original rim and door label. Shop links match dimensions only. Verify load and speed ratings before fitting.","تحقق من الفئة والجنط وملصق باب السائق. روابط المتجر تطابق الأبعاد فقط. تحقق من الحمولة والسرعة قبل التركيب."),"note");
    const oe=r.wheels.filter(p=>p.oe===true);
    review(target,oe);
    add(target,"h3",t("Factory sizes","المقاسات الأصلية")+" ("+oe.length+")");
    if(!oe.length){
      add(target,"p",t("No confirmed factory size for this version.","لا يوجد مقاس أصلي مؤكد لهذه الفئة."));
      contact(target,car,[]);
    }
    oe.forEach(p=>displayPair(target,p,car));
    const alternatives=r.wheels.filter(p=>p.oe!==true);
    if(alternatives.length){
      const block=add(target,"details");
      add(block,"summary",t("Other sizes to verify","مقاسات أخرى تحتاج إلى تأكيد")+" ("+alternatives.length+")");
      add(block,"p",t("These may need different wheels. They are not approved for this particular car without a fitment check.","قد تتطلب جنوطاً مختلفة. يلزم التحقق من الملاءمة لهذه السيارة قبل الاستخدام."),"note");
      alternatives.forEach(p=>displayPair(block,p,car));
    }
  }
  button("search").onclick=e=>{
    if(!e.isTrusted||!version.value||busy||ending)return;
    reset(3);
    $("chosen").textContent=identity()+" · "+label(version);
    void run(async()=>{
      const resp=await call("sizes",{...query(),modification:version.value,confirm:"sizes"});
      const rows:Result[]=(await resp.json()).rows;
      const section=$("result");section.hidden=false;
      if(rows.length===1){last=rows[0];display(section,last);}
      else{
        add(section,"h2",t("No unique match for this version","لا توجد نتيجة محددة لهذه الفئة"));
        add(section,"p",t("Check the modification or send the vehicle door label to a branch.","راجع الفئة أو أرسل صورة ملصق الباب للفرع."));
        contact(section,identity()+" · "+label(version),[]);
      }
      message();section.scrollIntoView({block:"start"});
    });
  };
  function guideVehicle(){
    const missing=fields.find(f=>!f.value && !f.disabled);
    const focus=$("lookup").hidden?(text("key").disabled?button("connectButton"):text("key")):(missing||make);
    message($("lookup").hidden?t("Connect your Sandbox key to check car photos.","اربط مفتاح Sandbox للتحقق من صور السيارات."):
      t("Select the make, model, year and exact engine first.","اختر الشركة والطراز والسنة والمحرك أولاً."),true);
    focus.focus({preventScroll:true});focus.scrollIntoView({block:"center"});
  }
  function checkPhotos(e:Event,byYear=false){
    if(!e.isTrusted||busy||ending)return;
    if(!version.value){guideVehicle();return;}
    noTemplate=false;
    clearPhoto(true);fill(body,[]);$("byYear").hidden=$("config").hidden=true;
    $("photoNote").textContent=t("Checking images for this generation…","جارٍ التحقق من صور هذا الجيل…");
    $("studio").scrollIntoView({block:"start"});
    void run(async()=>{
      const gen=generation();
      const report:{rows:Item[];returned:number}=gen?
        await (await call(byYear?"yearPhotos":"photos",{...query(),generation:gen})).json():{rows:[],returned:0};
      const {rows}=report;
      const options=rows.filter(r=>r.gen===gen);
      $("photoNote").textContent=identity()+" · "+label(version)+" · "+(!gen?
        t("Unable to confirm this generation. Check the exact modification and tyre sizes first.","تعذّر تأكيد الجيل. تحقّق من الفئة ومقاسات الإطارات أولاً."):options.length===1?
        t("One matching body selected. Check the body, then choose a wheel.","تم تحديد الهيكل الوحيد المطابق. تأكد من الهيكل ثم اختر جنطاً."):options.length?
        t("Choose a body for this generation.","اختر هيكل السيارة لهذا الجيل."):
        t("No matching car photo for this generation. ","لا توجد صورة سيارة مطابقة لهذا الجيل. ")+
        (report.returned?t("Wheel-Size returned other or unverified templates. ","أعاد Wheel-Size صوراً مختلفة أو غير مؤكدة. "):
          t("Wheel-Size returned no templates. ","لم يُرجع Wheel-Size أي صور. "))+
        t("Select a wheel for a local visualisation.","اختر جنطاً للمعاينة على جهازك."));
      fill(body,options);
      $("config").hidden=!options.length;
      noTemplate=!options.length;
      $("byYear").hidden=!gen||!noTemplate||byYear;
      if(options.length===1){
        body.value=options[0].id;
        $("loadColours").hidden=false;
      }
      setRenderReady();
      message();$("studio").scrollIntoView({block:"start"});
    },"photos");
  }
  button("templates").onclick=checkPhotos;
  button("byYear").onclick=e=>checkPhotos(e,true);
  button("nextStep").onclick=e=>{
    if(!e.isTrusted||busy||ending)return;
    if(!version.value || noTemplate){guideVehicle();return;}
    if($("config").hidden){checkPhotos(e);return;}
    body.focus({preventScroll:true});body.scrollIntoView({block:"center"});
    message(t("Choose the matching vehicle body.","اختر هيكل السيارة المطابق."));
  };
  function loadColours(e:Event){
    if(!e.isTrusted||busy||ending)return;
    clearPhoto(true);setRenderReady();message();
    if(!body.value)return;
    void run(async()=>{
      try{
        const colors=await items("colours",{template:body.value});
        fill(color,colors,t("Original colour","اللون الأصلي"));
        message();
      }catch{
        fill(color,[],t("Original colour","اللون الأصلي"));
        message(t("Colour list unavailable. You can try the default colour.","تعذّر تحميل الألوان. يمكنك تجربة اللون الأصلي."));
      }
    });
  }
  body.onchange=loadColours;
  button("loadColours").onclick=loadColours;
  color.onchange=()=>{forgetImage();message()};
  photos.forEach(photo=>photo.onclick=()=>{
    forgetImage();resetSource();message();
    selected=photo.dataset.wheel!;
    photos.forEach(b=>b.setAttribute("aria-pressed",String(b===photo)));
    const rim=rims.find(r=>r.file===selected)!;
    const img=$<HTMLImageElement>("wheelPhoto");
    img.alt=rim.name;img.src=rim.path;
    $<HTMLAnchorElement>("wheelLink").href=rim.path;
    $("wheelDetail").hidden=false;
    const pcd=rim.pcd.replace("×","x");
    const mismatch=[last?.pcd,last?.rearPcd].some(code=>code && /^\d+[x×][0-9.]+$/i.test(code) && code.toLowerCase().replace("×","x")!==pcd);
    $("choice").textContent=rim.name+" · "+rim.pcd+(mismatch?t(" · Different bolt pattern. Visual test only."," · نمط البراغي غير مطابق. تجربة شكل فقط."):"");
    setRenderReady();
    const patrol=!make.value||(make.value==="nissan"&&model.value==="patrol"&&year.value==="2025"&&/\bY63\b/i.test(label(version))&&!/\bY62\b/i.test(label(version)));
    local.select(rim,patrol);
    if(noTemplate)rimStatus(t("No matching Wheel-Size template. The shop visualisation is independent.","لا يوجد قالب مطابق في Wheel-Size. معاينة المتجر مستقلة."));
    else if(!$("config").hidden && !body.value)rimStatus(t("Choose the matching body above to see this wheel on the car.","اختر الهيكل المطابق أعلاه لمعاينة هذا الجنط على السيارة."));
    $("localStudio").scrollIntoView({block:"nearest"});
  });
  button("render").onclick=e=>{
    if(!e.isTrusted||busy||ending)return;
    if(!body.value||!selected||!generation()||body.selectedOptions[0]?.dataset.gen!==generation()){
      setRenderReady();
      rimStatus(t("Please confirm the vehicle and wheel again.","يرجى تأكيد السيارة والجنط مجدداً."),true);return;
    }
    forgetImage();
    void run(async()=>{
      rimStatus(t("Creating this preview. First use of a photo can take longer…","جارٍ إعداد الصورة. قد تستغرق المعاينة الأولى وقتاً أطول…"));
      $("renderStatus").scrollIntoView({block:"nearest"});
      const response=await call("preview",{template:body.value,rim:selected,color:color.value,
        source:text("useUrl").checked?"url":"file",confirm:"preview"});
      if(!response.headers.get("Content-Type")?.startsWith("image/"))throw Error("photo");
      imageUrl=URL.createObjectURL(await response.blob());
      const img=$<HTMLImageElement>("composite");img.src=imageUrl;
      try{await img.decode()}catch{forgetImage();throw Error("photo")}
      $("caption").textContent=[identity(),label(body),label(color),$("choice").textContent].filter(Boolean).join(" · ");
      $("output").hidden=false;resetSource();
      rimStatus();message();$("output").scrollIntoView({block:"nearest"});
    },"render");
  };
  for(const id of ["city","xe","px","gxr","performance","y21"]){
    const c=vehicleFitments.find(v=>v.id===id)!;
    const car=[c.make,c.model,c.years[0],c.trim].join(" · ");
    const b=add($("shortcuts"),"button",c.model+" "+c.years[0]+" · "+(c.trim.startsWith(c.model)?c.trim.split(" · ").at(-1):c.trim.split(" · ").at(-2)));
    b.dir="ltr";
    b.onclick=()=>{
      $("shortcuts").querySelectorAll("button").forEach(n=>n.setAttribute("aria-pressed",String(n===b)));
      const ex=$("example");ex.replaceChildren();
      add(ex,"h3",car).dir="ltr";
      link(ex,t("Manufacturer reference ↗","مواصفات الشركة ↗"),documents[c.source]);
      const spec=(tire:string,spec="")=>({tire,spec,rim:""});
      displayPair(ex,{oe:true,front:spec(c.front,c.frontSpec),rear:c.rear?spec(c.rear,c.rearSpec):null,single:!c.rear},car);
    };
  }
  reset(-1);
}
