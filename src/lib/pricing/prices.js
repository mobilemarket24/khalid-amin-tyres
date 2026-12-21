import { pricingPayload, pricingError } from './commit.js'
// Client-side proposals are isolated until a reviewed, explicitly confirmed admin transaction.
const paths = {
 plus:'M12 5v14M5 12h14', close:'m6 6 12 12M6 18 18 6',
 price:'m3 3 9 .5 9 9-8.5 8.5-9-9Z M8 8h.01',
 tag:'M3 6v12h18V6H3Z M8 6v2m0 3v2m0 3v2m4-3 5-6m-5 0h.1m5 6h.1',
 notes:'M8 4H5v17h14V4h-3m-8 0V2h8v4H8Zm0 7h8m-8 5h6',
 back:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
 search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 6 5 5',
 lock:'M5 10h14v11H5zm3 0V7a4 4 0 1 1 8 0v3m-4 4v3',
 time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-9-5v5l3 2',
 pen:'m15 5 4 4M3 21l4-1L21 6l-4-4L3 16z',
 down:'M12 3v13l5-5m-5 5-5-5M4 16v5h16v-5',
 up:'M12 16V3l5 5m-5-5L7 8M4 16v5h16v-5',
 arrow:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',check:'m4 12 5 5L20 6',
 group:'M5 3v9m0 4v5M2 12h6v4H2zm10-9v3m0 4v11M9 6h6v4H9zm10-7v11m0 4v3m-3-7h6v4h-6Z',
 alert:'M12 3 2 20h20ZM12 9v4m0 3h.01',
 rim:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM12 2v7m-3 2-6-2m7 5-4 6m8-6 4 6m-3-9 6-2',
 tyre:'M13 3H9a6 9 0 1 0 0 18h6a6 9 0 1 0 0-18ZM15 3a6 9 0 1 0 0 18m0-14a2 5 0 1 0 .01 0M4 7h4m-5 5h4m-3 5h4',
 eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'
}
const ic=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const h=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const n=x=>Number(x).toLocaleString('en-US',{maximumFractionDigits:2})
const fa=x=>Number(x).toLocaleString('fa-IR',{maximumFractionDigits:2})
const money=x=>`<bdi class="num" dir="ltr">${n(x)}</bdi>`
const aed=x=>money(x)+' درهم'
const pct=x=>`<bdi dir="ltr">${x>0?'+':''}${n(x)}%</bdi>`
const normalize=s=>String(s).replace(/[۰-۹٠-٩]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)>=0?'۰۱۲۳۴۵۶۷۸۹'.indexOf(c):'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).trim()
const key=s=>normalize(s).toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g,'')
const number=s=>{const t=normalize(s).replaceAll('٫','.'); return /^(?:\d{1,8}|\d{1,3}(?:[,٬]\d{3})+)(?:\.\d{1,2})?$/.test(t)?+t.replace(/[,٬]/g,''):NaN}
const round=x=>Math.round((x+1e-8)*100)/100
const local=ms=>new Date(ms+14400000).toISOString().slice(0,16)
const dubai=s=>Date.parse(s+':00+04:00')
const stamp=ms=>`<bdi dir="ltr">${local(ms).replace('T',' · ')}</bdi>`
const clock=ms=>{const t=Math.max(0,Math.floor(ms/1000));return Math.floor(t/86400)+' روز و '+`<bdi dir="ltr">${[t/3600%24,t/60%60,t%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':')}</bdi>`}
const btn=(a,t,icon='',cl='',v='',attrs='')=>`<button type="button" data-act="${a}" data-id="${h(v)}" class="${cl}" ${attrs}>${icon?ic(icon):''}${t}</button>`
const opt=(x,t,cur)=>`<option value="${h(x)}" ${x===cur?'selected':''}>${h(t)}</option>`
const ck=(id,t,on)=>`<label class="check"><input id="${id}" type="checkbox" ${on?'checked':''}>${t}</label>`
const branch=b=>b==='dubai'?'دبی':'شارجه'
const label=r=>r.unit==='set'?'ست ۴ عددی':r.type==='rim'?'هر رینگ':'هر حلقه'
const qty=(r,b)=>r[b]==='out'?'ناموجود':r[b]===null?'موجود':fa(r[b])+(r.unit==='set'&&!r.rim4?' ست':'')
const check=(r,p)=>!Number.isFinite(p)||p<=0||p>9999999?'قیمت باید عدد مثبت با حداکثر دو رقم اعشار باشد.':r.rim4&&Math.round(p*100)%4?'قیمت ست باید به چهار قیمت تکی با دقت یک فلس تقسیم شود.':''
const empty=(title,body,action='')=>`<div class="empty"><h3>${title}</h3><p>${body}</p>${action}</div>`
const product=r=>`<div class="product"><span class="symbol">${ic(r.type)}</span><div dir="ltr"><strong>${h(r.short)}</strong><small>${h([r.size,r.rating,r.year].filter(Boolean).join('  ·  '))}</small></div></div>`
const priority=['silver-1063-','continental-ecocontact-6-q-285-','zetum-ku39-245','pirelli-p-zero-n1-305','continental-sportcontact-7-285','pirelli-p-zero-pz4-l-lamborghini','yokohama-bluearth-gt-ae51-225-40','zetum-ku39-275']
function rank(r){const idx=priority.findIndex(x=>r.slug.startsWith(x));return idx===-1?999:idx}

export function startPrices(host,rows,{css,snapshot,tyre,startsAt,endsAt,sheet,state,commit,rebuild}){
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>${css}</style><main lang="fa" dir="rtl"><header></header><nav></nav><section id="body"></section><input id="file" hidden type="file" accept=".xlsx"><dialog aria-labelledby="dt"></dialog><aside role="status"></aside></main>`
 const $=s=>root.querySelector(s), all=s=>Array.from(root.querySelectorAll(s))
 const body=$('#body'),dlg=$('dialog')
 const catalog=rows.map(r=>Object.freeze({...r,token:key([r.name,r.brand,r.short,r.slug,r.year,r.rating,r.size].join(' ')),digits:key(r.size).replace(/\D/g,'')})).sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name))
 const by=id=>catalog.find(r=>r.id===id)
 const brands=[...new Set(catalog.map(r=>r.brand))].sort((a,b)=>a.localeCompare(b))
 const matches=(r,q)=>normalize(q).split(/\s+/).every(t=>r.token.includes(key(t))||r.digits.includes(key(t))||key(r.size).replaceAll('zr','r').includes(key(t).replaceAll('zr','r')))
 const mic={id:'michelin',name:'Michelin Primacy SUV+ 275/60R20 115H · 2025',short:'Michelin Primacy SUV+',size:'275/60R20',rating:'115H',year:'2025',price:3300,type:'tyre',unit:'set'}
 const original={uid:'original',id:mic.id,deal:2799,start:startsAt,end:endsAt,branches:['sharjah','dubai'],services:['نصب','بالانس','والف'],oil:20,factor:1}
 let draft=new Map(),selected=new Set(),offers=state.offers,changes=[],history=state.history,view='prices',page=1,kind='',brand='',q='',filter='',openId='',timer,bulkRows=[],formOffer,mode='during'
 const limit=8, base=r=>r.price, pending=r=>draft.get(r.id)?.price??base(r)
 const count=()=>draft.size+changes.length
 const getRow=o=>o.id===mic.id?mic:by(o.id)
 const offerBase=(o,proposed=true)=>round(o.factor*(proposed?pending:base)(getRow(o)))
 const offerQty=o=>o.factor===4?'ست ۴ عددی':label(getRow(o))
 const current=()=>[original,...offers].map(x=>changes.find(c=>c.uid===x.uid)??x).concat(changes.filter(c=>![original,...offers].some(x=>x.uid===c.uid)))
 const status=o=>o.stopped?'متوقف':Date.now()>=o.end?'پایان‌یافته':Date.now()<o.start?'زمان‌بندی شده':'فعال'
 const filterRows=()=>catalog.filter(r=>(!kind||r.type===kind)&&(!brand||brand===r.brand)&&(!filter||filter==='warn'&&r.alt!=null||filter==='draft'&&draft.has(r.id)||filter==='selected'&&selected.has(r.id))&&matches(r,q))
 const selection=()=>catalog.filter(r=>selected.has(r.id))
 function tell(msg){let t=$('aside');t.textContent=msg;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),4500)}
 function top(){
  $('header').innerHTML=`<div class="line context"><span>${ic('lock')} مدیریت سایت اصلی <i></i> موجودی فقط خواندنی است</span><span>دریافت از سایت به وقت دبی ${stamp(snapshot)}</span></div>
   <div class="line title"><div><h1>قیمت‌ها و آفرها</h1><div class="muted">${fa(catalog.filter(r=>r.type==='tyre').length)} مدل تایر <i></i> ${fa(catalog.filter(r=>r.type==='rim').length)} مدل رینگ <i></i> قیمت‌ها به درهم</div></div>
   <div class="actions">${count()?btn('reset','حذف پیش‌نویس‌ها','back','link'):''}${btn('new','آفر جدید','plus','primary')}</div></div>`
  $('nav').innerHTML=[['prices','قیمت‌ها','price',catalog.length],['offers','آفرها','tag',current().length],['review','مرور تغییرات','notes',count()],['history','سابقه','back',history.length]].map(([v,t,i,c])=>btn('view',t+(c?`<em>${fa(c)}</em>`:''),i,v===view?'active':'',v,`aria-pressed="${v===view}"`)).join('')
 }
 function promo(){
  return `<article class="promo"><img src="${tyre}" alt=""><div class="desc"><div class="mini"><span class="dot"></span> <span id="live">${status(original)}</span> <i></i> شارجه و دبی</div><strong dir="ltr">Michelin Primacy SUV+</strong><div dir="ltr">275/60R20 115H <i></i> 2025</div></div>
  <div class="offerprice"><div dir="ltr">${money(original.deal)} <small>AED</small> <s>${n(mic.price)}</s></div><span>۴ حلقه با مالیات</span></div><div class="countdown"><span>${ic('time')} زمان باقی‌مانده</span><b id="timer">${clock(endsAt-Date.now())}</b></div>${btn('view','جزئیات','arrow','glass','offers')}</article>`
 }
 function prices(){
  body.innerHTML=`${Date.now()<endsAt?promo():''}<section class="box">
  <div class="toolbar"><label class="search">${ic('search')}<input type="search" id="q" value="${h(q)}" placeholder="سایز، برند، مدل یا کد رینگ" aria-label="جستجوی محصول"></label>
  <select id="kind" aria-label="نوع محصول">${opt('','همه محصولات',kind)+opt('tyre','تایر',kind)+opt('rim','رینگ',kind)}</select>
  <select id="brand" aria-label="برند">${opt('','همه برندها',brand)+brands.map(b=>opt(b,b,brand)).join('')}</select>
  <select id="filter" aria-label="فیلتر وضعیت">${opt('','همه وضعیت‌ها',filter)+opt('warn','اختلاف قیمت',filter)+opt('draft','پیش‌نویس',filter)+opt('selected','انتخاب‌شده',filter)}</select>
  <div class="actions">${btn('excel','اکسل','down','soft')+btn('bulk','تغییر گروهی','group','dark')}</div></div>
  <div id="result"></div></section><footer>${ic('lock')} موجودی هر شعبه فقط خواندنی است. «موجود» یعنی تعداد دقیق در سایت ثبت نشده است.</footer>`
  results()
 }
 function results(){
  let list=filterRows(),pages=Math.max(1,Math.ceil(list.length/limit));page=Math.min(Math.max(1,page),pages)
  const start=(page-1)*limit,shown=list.slice(start,start+limit)
  let sel=list.filter(r=>selected.has(r.id)).length
  $('#result').innerHTML=`${selected.size?`<div class="line sel"><b>${fa(selected.size)} محصول انتخاب شد</b>${btn('clear','لغو انتخاب','close','link')}</div>`:''}
  ${list.length?`<table><thead><tr><th><input id="all" aria-label="انتخاب تمام نتایج فیلترشده، همه صفحات" type="checkbox" ${sel===list.length?'checked':''}></th><th>محصول و مشخصات</th><th>واحد فروش</th><th>قیمت فعلی</th><th>موجودی شارجه</th><th>موجودی دبی</th><th>پیشنهادی</th><th></th></tr></thead><tbody>
   ${shown.map(r=>`<tr class="${selected.has(r.id)?'sel':''}"><td><input class="pick" data-id="${r.id}" type="checkbox" aria-label="انتخاب ${h(r.name)}" ${selected.has(r.id)?'checked':''}></td>
   <td title="${h(r.name)}">${product(r)}</td><td><span class="unit">${label(r)}</span></td>
   <td class="now">${money(r.price)}${r.alt!=null?btn('edit','اختلاف قیمت','alert','warning',r.id):r.rim4?`<small>هر عدد ${money(r.price/4)}</small>`:''}</td>
   ${['sharjah','dubai'].map(b=>`<td><span class="stock" title="${branch(b)}">${qty(r,b)}</span></td>`).join('')}
   <td>${draft.has(r.id)?`<strong class="gold">${money(pending(r))}</strong><small>پیش‌نویس</small>`:'<span class="dim">—</span>'}</td>
   <td>${btn('edit','','pen','icon',r.id,'aria-label="ویرایش '+h(r.name)+'"')}</td></tr>`).join('')}
  </tbody></table>`:empty('محصولی پیدا نشد','یک سایز یا کد دیگر را جستجو کن.',btn('clearFilter','پاک کردن فیلترها'))}
  <div class="line pages"><span>${list.length?fa(start+1)+' تا '+fa(start+shown.length)+' از ':''}${fa(list.length)} محصول</span><div class="actions">${btn('prev','','right','icon','','aria-label="قبلی" '+(page===1?'disabled':''))} ${fa(page)} از ${fa(pages)} ${btn('next','','arrow','icon','','aria-label="بعدی" '+(page>=pages?'disabled':''))}</div></div>`
  if($('#all'))$('#all').indeterminate=sel>0&&sel!==list.length
 }


 function modal(title,content,wide=false){
  dlg.className=wide?'wide':''
  dlg.innerHTML=`<div class="line dialogTitle"><h2 id="dt">${title}</h2>${btn('close','','close','icon','','aria-label="بستن"')}</div>
   <div class="inner">${content}<div role="alert" id="error"></div></div>`
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
 }
 function err(msg){let el=$('#error');if(!el)return;el.textContent=msg;if(msg)el.scrollIntoView({block:'nearest'})}
 const priceInput=(id,title,v='',placeholder='مثلاً ۴۸۰')=>`<label>${title}<div class="money"><input dir="ltr" type="text" inputmode="decimal" id="${id}" value="${h(v)}" placeholder="${placeholder}" autocomplete="off"><span>AED</span></div></label>`
 const tip=(s,cl='')=>`<div class="tip ${cl}">${ic(cl==='amber'?'alert':'lock')}<span>${s}</span></div>`
 const flagged=r=>r.alt!=null?tip(`قیمت سایت ${aed(r.price)} است و فیلد دوم ${aed(r.alt)} دارد. این اختلاف تا بررسی شما باقی می‌ماند.`,'amber'):''
 const actions=(a,t,extra='')=>`<div class="actions bottom">${btn(a,t,'check','primary')}${extra}${btn('close','انصراف','','link')}</div>`
 function edit(id){
  openId=id
  const r=by(id)
  modal('ویرایش قیمت',`${product(r)}
  <div class="stats"><div>قیمت فعلی سایت<b>${aed(r.price)}</b></div><div>واحد فروش<b>${label(r)}</b></div><div>شارجه / دبی<b>${qty(r,'sharjah')} / ${qty(r,'dubai')}</b></div></div>
  ${flagged(r)}
  <div class="fields">${priceInput('price','قیمت جدید '+label(r),pending(r))}${priceInput('cost','هزینهٔ همین واحد (اختیاری)',draft.get(id)?.cost??'','وارد نشده')}</div>
  <p class="help">مبالغ را با مالیات وارد کن. هزینه دستی است و فقط برای مقایسه استفاده می‌شود.</p>
  <div id="delta" class="calc"></div>
  ${tip('فقط قیمت در پیش‌نویس می‌آید. موجودی دو شعبه ثابت می‌ماند.')}
  ${actions('savePrice','افزودن به پیش‌نویس',btn('forRow','ساخت آفر','tag','soft',id))}`)
  delta()
  $('#price').focus();$('#price').select()
 }
 function delta(){
  const r=by(openId),p=number($('#price').value),c=$('#cost').value.trim(),cost=number(c)
  const message=check(r,p)||(c&&(!Number.isFinite(cost)||cost<=0)?'هزینهٔ واردشده معتبر نیست.':'')
  const diff=round(p-base(r))
  const jump=$('[data-act=forRow]')
  if(jump){
    jump.disabled=!!message||p!==pending(r)||c!==(draft.get(r.id)?.cost?.toString()??'')
    jump.title=jump.disabled?'ابتدا قیمت جدید را به پیش‌نویس اضافه کن.':'ساخت آفر با قیمت مبنای فعلی'
  }
  $('#delta').innerHTML=message?`<b class="warn">${message}</b>`:`<div class="line">تغییر نسبت به قیمت فعلی<b>${diff>0?'+':''}${aed(diff)} &nbsp; ${pct(100*diff/base(r))}</b></div>
  ${r.rim4?`<div class="line">قیمت هر رینگ<b>${aed(p/4)}</b></div>`:r.unit==='each'?`<div class="line">جمع ۴ عدد<b>${aed(p*4)}</b></div>`:''}
  ${c?`<div class="line">اختلاف با هزینه <b class="${cost>p?'warn':'green'}">${aed(p-cost)} · ${pct((p-cost)*100/p)}</b></div>${cost>p?'<b class="warn">هشدار، قیمت جدید از هزینه کمتر است.</b>':''}`:''}
  ${Math.abs(diff)/base(r)>=.2?'<b class="warn">تغییر ۲۰٪ یا بیشتر است. واحد فروش را دوباره بررسی کن.</b>':''}`
  return {message,p,cost:c?cost:null}
 }
 function stage(r,price,cost=null){
  if(price===base(r))draft.delete(r.id)
  else draft.set(r.id,{id:r.id,price,cost,old:base(r)})
 }
 function done(msg,next=view){dlg.close();view=next;draw();tell(msg)}
 function bulk(){
  bulkRows=selection()
  if(!bulkRows.length){
   const rows=filterRows()
   return modal('تغییر گروهی قیمت',`<p>با کادر کنار نام محصول چند ردیف را انتخاب کن، یا همهٔ نتایج فعلی را انتخاب کن.</p>${tip('انتخاب همه شامل تمام صفحه‌های فهرست فیلترشده است.')}${rows.length?actions('allBulk','انتخاب '+fa(rows.length)+' نتیجه و ادامه'):btn('close','برگشت')}`)
  }
  const mixed=new Set(bulkRows.map(x=>x.unit)).size>1
  modal('تغییر گروهی قیمت',`<b>${fa(bulkRows.length)} محصول از تمام صفحه‌ها</b>
  <div class="fields"><label>روش محاسبه<select id="method">${opt('inc','افزایش درصدی')+opt('dec','کاهش درصدی')+(!mixed?opt('add','افزایش درهمی')+opt('sub','کاهش درهمی')+opt('set','قیمت ثابت جدید'):'')}</select></label>
   <label><span id="meaning">درصد تغییر</span><input id="amount" dir="ltr" inputmode="decimal" placeholder="5"></label></div>
   <p class="help">مبنای محاسبه قیمت فعلی سایت است. قیمت‌های قبلی پیش‌نویس این گروه جایگزین می‌شوند. ${mixed?'برای ترکیب کالای تکی و ست، فقط درصد مجاز است.':''}</p>
   <div class="scroll" id="batch"></div>${actions('stageBulk','افزودن گروه به پیش‌نویس')}`)
  calcBulk()
 }
 function calcBulk(){
  const method=$('#method').value, a=number($('#amount').value), percent=['inc','dec'].includes(method)
  $('#meaning').textContent=percent?'درصد تغییر':'مبلغ (درهم)'
  const items=bulkRows.map(r=>{
   let x=base(r),p=round(({inc:x*(1+a/100),dec:x*(1-a/100),add:x+a,sub:x-a,set:a})[method])
   if(r.rim4&&percent)p=round(round(p/4)*4)
   return {r,p,msg:check(r,p)}
  })
  let invalid=!(a>0)?'مقدار تغییر را وارد کن.':items.find(x=>x.msg)?.msg
  $('#batch').innerHTML=`${items.map(({r,p})=>`<div class="line entry">${product(r)}<div>${label(r)}<div dir="ltr">${money(base(r))} → <b>${Number.isFinite(p)?money(p):'—'}</b></div></div></div>`).join('')}`
  return {items,invalid}
 }
 function excel(){
  modal('قیمت‌ها در اکسل',`<p>برای ${fa(selected.size||filterRows().length)} محصول ${selected.size?'انتخاب‌شده':'فهرست فعلی'} قالب بگیر. مبلغ جدید را فقط در ستون E وارد کن و فایل را با پسوند xlsx برگردان.</p>
    ${tip('در صورت اختلاف قیمت مبنا، شناسه یا واحد، کل فایل رد می‌شود. ستون خالی یعنی بدون تغییر.')}
    <div class="actions bottom">${btn('export','گرفتن قالب','down','dark')+btn('import','بررسی فایل','up','primary')}</div>`)
 }
 const sheetRows=()=>catalog.map(r=>({...r,price:base(r)}))
 async function importSheet(file){
  if(!file)return
  const token=$('#error')
  try{
   const result=await sheet.parse(file,sheetRows())
   if(!dlg.open||token!==$('#error'))return
   if(result.errors.length)return err(result.errors.slice(0,5).join('\n'))
   if(!result.changes.length)return err('قیمت جدیدی در فایل پیدا نشد.')
   for(const x of result.changes){
    const r=by(x.id)
    if(!r||check(r,x.price))return err(!r?'محصول ناشناس است.':r.short+' — '+check(r,x.price))
   }
   result.changes.forEach(x=>stage(by(x.id),x.price,draft.get(x.id)?.cost))
   done('فایل بررسی شد. مبلغ‌ها فقط در پیش‌نویس هستند.','review')
  }catch(e){if(token===$('#error'))err(e.message||'خطا در خواندن فایل اکسل.')}
 }


 function benefits(o){
  return [o.branches.map(branch).join(' و '),o.services.length?o.services.join('، ')+' رایگان':'',o.oil?fa(o.oil)+'٪ تخفیف کل تعویض روغن':''].filter(Boolean).join(' · ')
 }
 function remaining(o){
  if(o.stopped)return 'این آفر متوقف شده است.'
  const now=Date.now()
  if(now<o.start)return 'تا شروع آفر &nbsp; '+clock(o.start-now)
  if(now<o.end)return 'تا پایان آفر &nbsp; '+clock(o.end-now)
  return 'پایان آفر · '+(o.id===mic.id?'استعلام قیمت روز':aed(offerBase(o))+' برای '+offerQty(o))
 }
 function dealCard(o){
  const r=getRow(o),live=o.uid==='original',before=offerBase(o),drafted=changes.some(c=>c.uid===o.uid)
  return `<article class="box card"><div class="line wrap">${product(r)}<div class="actions"><span class="unit">${live?'سایت اصلی · فقط خواندنی':drafted?'پیش‌نویس':'ثبت شده'}</span><span class="stock" data-status="${o.uid}">${status(o)}</span></div></div>
   <div class="stats"><div>قیمت مبنا · ${offerQty(o)}<b>${aed(before)}</b></div><div>قیمت آفر با مالیات<b class="green">${aed(o.deal)}</b></div><div>صرفه‌جویی<b>${aed(before-o.deal)} · ${fa(100*(before-o.deal)/before)}٪</b></div></div>
   <p>${benefits(o)}</p><div class="remaining"><span>${ic('time')} <b data-counter="${o.uid}">${remaining(o)}</b></span><p class="muted">به وقت دبی، از ${stamp(o.start)} تا ${stamp(o.end)}</p></div>
   ${live?tip('برای ۴ حلقه، درخواست لینک کارت یا تابی با مبلغ ۲٬۷۹۹ درهم شامل مالیات ثبت می‌شود. شعبه پس از تأیید موجودی لینک را می‌فرستد. پس از پایان، قیمت روز استعلام می‌شود.'):tip('مخصوص سفارش واتساپی در شعبه‌های انتخابی. بعد از پایان آفر، فقط قیمت عادی روز باقی می‌ماند.')}
   <div class="actions bottom">${btn('showDeal','نمایش قبل و بعد از پایان','eye','dark',o.uid)}${live?'':btn('offerEdit','ویرایش','pen','soft',o.uid)+btn('pause',o.stopped?'فعال‌سازی دوباره':'توقف آفر','','link',o.uid)}</div></article>`
 }
 function displayDeal(o,after){
  const r=getRow(o),price=offerBase(o)
  return `<div class="sample"><div class="eyebrow">${after?'بعد از پایان آفر':'در طول آفر'} · ${offerQty(o)}</div><strong dir="ltr">${h(r.short)}</strong><div dir="ltr">${h([r.size,r.rating,r.year].filter(Boolean).join(' · '))}</div>
   <div class="amount">${after?(o.id===mic.id?'استعلام قیمت روز':aed(price)):aed(o.deal)+` <s>${n(price)}</s>`}</div>
   <div>${after?'قیمت ویژه و خدمات آفر برداشته می‌شوند.':benefits(o)}</div>
   ${!after?`<div class="valid">${ic('time')} تا ${stamp(o.end)} به وقت دبی</div>`:''}</div>`
 }
 function showDeal(id){
  const o=current().find(x=>x.uid===id)
  modal('پیش‌نمایش تغییر خودکار',`${displayDeal(o,false)}${displayDeal(o,true)}${tip('این دو حالت فقط برای بازبینی رفتار قیمت در داشبورد هستند.')}`)
 }
 function offerEditor(id,existing){
  openId=id;formOffer=existing;mode='during'
  let r=by(id),now=Date.now(),o=existing??{start:now,end:now+864000000,branches:['sharjah','dubai'],services:[],oil:0,factor:1}
  modal(existing?'ویرایش آفر':'آفر جدید',`<p class="help">این آفر برای سفارش واتساپی در صفحهٔ محصول است. پرداخت آنلاین با قیمت عادی انجام می‌شود.</p><div class="offerGrid"><div class="offerForm">
   <label>جستجوی کالا<input type="search" id="find" value="${h(r?.short??'')}" placeholder="نام، کد یا سایز محصول"></label>
   <select id="product" dir="ltr" aria-label="انتخاب محصول"></select>
   <div class="fields"><label>تعداد در آفر<select id="factor"></select></label>${priceInput('deal','قیمت نهایی با مالیات',existing?.deal??'','مبلغ آفر')}</div>
   <div class="fields"><label>شروع به وقت دبی<input type="datetime-local" id="start" dir="ltr" value="${local(o.start)}"></label><label>پایان به وقت دبی<input type="datetime-local" id="end" dir="ltr" value="${local(o.end)}"></label></div>
   <div class="checks"><b>شعبه</b>${['sharjah','dubai'].map(b=>ck(b,branch(b),o.branches.includes(b))).join('')}${btn('ten','۱۰ روزه','time','link')}</div>
   <div class="checks"><b>خدمات رایگان</b>${['نصب','بالانس','والف'].map((x,i)=>ck('service'+i,x,o.services.includes(x))).join('')}</div>
   <label class="line oil">درصد تخفیف کل تعویض روغن<input id="oil" type="text" inputmode="decimal" dir="ltr" value="${o.oil||''}" placeholder="0"></label>
   </div><div class="preview"><h3>پیش‌نمایش قیمت مشتری</h3>
   <div class="switch">${btn('mode','زمان آفر','','active','during')+btn('mode','بعد از پایان','','','after')}</div>
   <div id="sample"></div><div id="summary"></div></div></div>
   ${actions('addDeal','افزودن آفر به پیش‌نویس')}`,true)
  choices(id);setFactor(o.factor);preview()
  if(existing){
   $('#find').disabled=true
   $('#product').disabled=true
  }
 }
 function choices(id){
  const rows=catalog.filter(r=>matches(r,$('#find').value)||r.id===id)
  $('#product').innerHTML=opt('','محصول را انتخاب کن',id)+rows.map(r=>opt(r.id,r.name,id)).join('')
 }
 function setFactor(f=1){
  const r=by($('#product').value)
  $('#factor').innerHTML=r?opt(1,label(r),f)+(r.unit==='each'?opt(4,'ست ۴ عددی',f):''):opt(1,'—',1)
 }
 function offerError(o,items){
  if(o.stopped)return ''
  if(!o.branches.length)return 'حداقل یک شعبه را انتخاب کن.'
  const row=getRow(o)
  if(o.branches.some(b=>row[b]==='out'||(row[b]!=null&&row[b]<(row.rim4?4:o.factor))))return 'تعداد در یکی از شعبه‌ها کافی نیست.'
  if(!Number.isFinite(o.start)||!Number.isFinite(o.end)||o.start>=o.end)return 'شروع و پایان معتبر به وقت دبی وارد کن.'
  if(!Number.isFinite(o.oil)||o.oil>100||o.oil<0)return 'تخفیف روغن باید بین ۰ تا ۱۰۰ درصد باشد.'
  if(!(o.deal>0&&o.deal<offerBase(o)))return 'قیمت ویژه باید مثبت و کمتر از قیمت مبنا باشد.'
  if(items.some(x=>x.uid!==o.uid&&!x.stopped&&x.id===o.id&&x.start<o.end&&x.end>o.start&&o.branches.some(b=>x.branches.includes(b))))return 'آفر دیگری برای همین محصول، شعبه و بازهٔ زمانی وجود دارد.'
  return ''
 }
 function preview(){
  const r=by($('#product').value)
  const o={uid:formOffer?.uid??'new',id:r?.id,start:dubai($('#start').value),end:dubai($('#end').value),factor:+$('#factor').value,
    deal:number($('#deal').value),oil:number($('#oil').value||'0'),branches:['sharjah','dubai'].filter(b=>$('#'+b).checked),services:['نصب','بالانس','والف'].filter((x,i)=>$('#service'+i).checked)}
  let msg=!r?'ابتدا محصول را انتخاب کن.':offerError(o,current())||(o.end<=Date.now()?'پایان آفر باید در آینده باشد.':'')
  let price=r?offerBase(o):null
  const unknown=r&&o.branches.some(b=>r[b]==null||r[b]==='out'||r[b]<(r.rim4?4:o.factor))
  $('#sample').innerHTML=msg?`<div class="sample"><b>${r?h(r.short):'محصول و تاریخ'}</b><p>${msg}</p></div>`:displayDeal(o,mode==='after')
  $('#summary').innerHTML=`<div class="calc"><div class="line">قیمت مبنا<b>${r?aed(price):'—'}</b></div>${!msg?`<div class="line">تخفیف<b class="green">${aed(price-o.deal)} · ${fa((1-o.deal/price)*100)}٪</b></div>`:''}${r?`<div class="line">شارجه / دبی<b>${qty(r,'sharjah')} / ${qty(r,'dubai')}</b></div>`:''}</div>${unknown?tip('تعداد کافی برای یکی از شعبه‌ها تأیید نشده است.','amber'):tip('بعد از پایان، آخرین قیمت عادی همین کالا مبنای نمایش است.')}`
  return {o,msg}
 }
 function saveOffer(o){
  if(o.uid==='new')o.uid=crypto.randomUUID()
  changes=[...changes.filter(x=>x.uid!==o.uid),o]
  done('آفر فقط به پیش‌نویس اضافه شد.','review')
 }


 function diffRow(x,canEdit){
  const r=by(x.id)
  if(!r)return `<p>محصول بایگانی‌شده <bdi>${h(x.id)}</bdi> · ${aed(x.old)} به ${aed(x.price)}</p>`
  return `<div class="entry line wrap">${product(r)}<div class="diff"><span>${label(r)}</span><bdi dir="ltr">${money(x.old)} → <b>${money(x.price)}</b> AED</bdi>${pct(100*(x.price-x.old)/x.old)}</div>
   <div class="actions">${x.cost>x.price?'<b class="warn">زیر هزینه</b>':''}${r.alt?'اختلاف قیمت قبلی':''}${Math.abs(x.price-x.old)/x.old>=.2?'<b class="warn">تغییر بزرگ</b>':''}
   ${canEdit?btn('edit','','pen','icon',x.id,'aria-label="ویرایش"')+btn('discard','','close','icon',x.id,'aria-label="حذف پیشنهاد"'):''}</div></div>`
 }
 function diffOffer(o,canEdit){
  if(!getRow(o))return `<p>آفر کالای بایگانی‌شده <bdi>${h(o.id)}</bdi></p>`
  return `<div class="line entry wrap">${product(getRow(o))}<div>${o.removed?'حذف آفر':o.stopped?'توقف آفر':offerQty(o)+' · '+(o.previous?aed(o.previous.deal)+' به ':'')+aed(o.deal)}<small>${benefits(o)}</small><small>${stamp(o.start)} تا ${stamp(o.end)}</small></div>
  ${canEdit?`<div class="actions">${btn('offerEdit','','pen','icon',o.uid,'aria-label="ویرایش آفر"')+btn('discardOffer','','close','icon',o.uid,'aria-label="حذف تغییر"')}</div>`:''}</div>`
 }
 function conflict(){
  const all=current()
  for(const o of all){
   if(o.id===mic.id||o.stopped||o.end<=Date.now()||(!draft.has(o.id)&&!changes.some(x=>x.uid===o.uid)))continue
   const problem=offerError(o,all)
   if(problem)return getRow(o).short+' — '+problem
  }
  if(changes.some(o=>!o.stopped&&o.end<=Date.now()))return 'بازهٔ یک آفر تمام شده است. پایان را اصلاح کن.'
  return ''
 }
 function review(){
  if(!count())return empty('هنوز تغییری پیشنهاد نشده','از فهرست قیمت‌ها محصولی را ویرایش کن یا یک آفر جدید بساز.',btn('view','فهرست قیمت‌ها','price','dark','prices'))
  const msg=conflict()
  return `<div class="box card"><div class="line wrap"><h2>${fa(draft.size)} تغییر قیمت و ${fa(changes.length)} تغییر آفر</h2>${btn('approve','بررسی نهایی','check','primary','',msg?'disabled':'')}</div>
  ${msg?tip(h(msg),'amber'):tip('تا تأیید نهایی چیزی ثبت نمی‌شود. پیش‌نویس با بستن یا تازه کردن صفحه پاک می‌شود.')}
  ${changes.length?tip('آفرها روی صفحهٔ محصول برای سفارش واتساپی در شعبه‌های انتخابی نمایش داده می‌شوند. پرداخت آنلاین با مبلغ عادی است.'):''}
  ${draft.size?tip('قیمت عادی برای هر دو شعبه تغییر می‌کند. مبلغ‌های نوشته‌شده در متن یا تصویر تبلیغاتی را جداگانه بررسی کن.'):''}
  ${[...draft.values()].map(x=>diffRow(x,true)).join('')}${changes.map(o=>diffOffer(o,true)).join('')}</div>`
 }

 let committing=false,committed=false,needsPublish=false
 function warnOnLeave(e){
  if(count()&&!committed){
   e.preventDefault()
   e.returnValue=''
  }
 }
 window.addEventListener('beforeunload',warnOnLeave)
 dlg.addEventListener('cancel',e=>{if(committing||committed)e.preventDefault()})

 function confirmChanges(undo=false){
  const entry=history[0]
  if(undo&&(count()||!entry||entry.undoOf))return tell('برای بازگردانی، ابتدا پیش‌نویس‌ها را تعیین تکلیف کن.')
  if(!undo&&(!count()||conflict()))return tell(conflict()||'پیش‌نویس خالی است.')
  const prices=undo?entry.prices.map(x=>({...x,old:x.price,price:x.old})):[...draft.values()]
  const deals=undo?entry.deals.map(x=>x.previous||{...x,removed:true}):changes
  const warnings=prices.filter(x=>x.cost>x.price||by(x.id)?.alt||Math.abs(x.price-x.old)/x.old>=.2)
  const alert=warnings.length?tip(fa(warnings.length)+' قیمت نیاز به توجه دارد. اختلاف قیمت، تغییر بزرگ یا قیمت زیر هزینه را بررسی کن.','amber'):''
  const title=undo?'بازگردانی آخرین ثبت':'تأیید نهایی تغییرات'
  const note=prices.length?'بعد از ثبت، درخواست به‌روزرسانی صفحات سایت ارسال می‌شود. موجودی هر دو شعبه بدون تغییر می‌ماند.':'موجودی و قیمت عادی محصولات بدون تغییر می‌مانند.'
  modal(title,`<p>${fa(prices.length)} قیمت و ${fa(deals.length)} آفر در سایت اصلی ${undo?'به حالت قبلی برمی‌گردد':'ثبت می‌شود'}.</p>
    ${alert}
    <div class="scroll">${prices.map(x=>diffRow(x,false)).join('')}${deals.map(o=>diffOffer(o,false)).join('')}</div>
    ${tip(note)}
    ${deals.length?'<p class="help">آفر فعال بلافاصله برای سفارش واتساپی قابل استفاده است. آفر زمان‌بندی‌شده در تاریخ انتخابی نمایش داده می‌شود.</p>':''}
    ${ck('acknowledge','مبلغ، واحد، تاریخ و شعبه را بررسی کردم.',false)}
    ${actions(undo?'reverse':'commit',undo?'تأیید بازگردانی':'تأیید و ثبت در سایت اصلی')}`,true)
  $('[data-act='+ (undo?'reverse':'commit') +']').disabled=true
 }
 function progress(title){
   modal(title,'<p role="status">لطفاً منتظر بمان…</p>')
   $('.dialogTitle button').hidden=true
 }
 async function completed(){
  if(needsPublish){
   progress('درخواست به‌روزرسانی صفحات سایت')
   let queued=false
   try{queued=await rebuild()}catch{}
   if(!queued){
    committing=false
    modal('ثبت شد، انتشار تأیید نشد',tip('تغییرات در پایگاه داده ثبت شد. برای به‌روز شدن صفحه‌های قیمت، درخواست انتشار را دوباره بفرست. قیمت را دوباره ثبت نکن.','amber')+`<div class="actions bottom">${btn('publishAgain','ارسال دوبارهٔ درخواست','up','primary')}${btn('reload','بازخوانی فهرست','','soft')}</div>`)
    $('.dialogTitle button').hidden=true
    return
   }
  }
  committing=false
  const message=needsPublish?'درخواست به‌روزرسانی صفحات سایت ارسال شد. قیمت‌های سایت پس از تکمیل انتشار تغییر می‌کنند.':'آفرها مطابق زمان و شعبهٔ انتخابی در صفحهٔ محصول اعمال می‌شوند.'
  modal('تغییرات ثبت شد',tip(message)+btn('reload','بازخوانی فهرست قیمت‌ها','back','primary'))
  $('.dialogTitle button').hidden=true
 }
 async function submit(undo){
  if(committing||committed||!$('#acknowledge')?.checked)return
  if(!undo&&(!count()||conflict()))return err(conflict()||'پیش‌نویس خالی است.')
  if(undo&&(count()||!history[0]||history[0].undoOf))return
  committing=true
  needsPublish=undo?history[0].prices.length>0:draft.size>0
  progress('بررسی آخرین قیمت‌ها و ثبت تغییرات')
  try{
   const payload=undo?{version:state.version,undo:true}:pricingPayload(state.version,[...draft.values()],changes,by)
   const result=await commit(payload)
   if(result.version!==state.version+1)throw Error('KAT_STALE')
  }catch(error){
   committing=false
   modal('ثبت تأیید نشد',tip(pricingError(error),'amber')+btn('close','بازگشت به بررسی','','soft'))
   return
  }
  committed=true
  window.removeEventListener('beforeunload',warnOnLeave)
  await completed()
 }
 function journal(){
  if(!history.length)return empty('هنوز تغییری از این بخش ثبت نشده','پس از ثبت نهایی، سابقه و گزینهٔ بازگردانی آخرین تغییر اینجا نمایش داده می‌شود.')
  return history.map((e,i)=>`<article class="box card"><div class="line wrap"><h3>ثبت ${fa(e.version)} ${e.undoOf?' · بازگردانی ثبت '+fa(e.undoOf):''} <span class="muted">· ${stamp(e.at)}</span></h3>${!i&&!e.undoOf?btn('undo','بازگردانی این مرحله','back','soft'):''}</div>
  ${e.prices.map(x=>diffRow(x,false)).join('')}${e.deals.map(x=>diffOffer(x,false)).join('')}</article>`).join('')
 }

 function draw(){
  top()
  if(view==='prices')prices()
  else body.innerHTML=view==='offers'?current().map(dealCard).join(''):view==='review'?review():journal()
 }
 function focusResults(){page=1;results()}
 function go(v){view=v;draw();host.scrollIntoView({block:'start'})}
 root.addEventListener('click',ev=>{
  const b=ev.target.closest('button[data-act]')
  if(!b||b.disabled||committing||(committed&&!['reload','publishAgain'].includes(b.dataset.act)))return
  const id=b.dataset.id,a=b.dataset.act
  const offer=()=>current().find(o=>o.uid===id)
  switch(a){
   case 'view':go(id);break
   case 'prev':page--;results();break
   case 'next':page++;results();break
   case 'clearFilter':q=brand=kind=filter='';page=1;draw();break
   case 'clear':selected.clear();results();break
   case 'close':dlg.close();break
   case 'edit':edit(id);break
   case 'savePrice':{
    const {message,p,cost}=delta();if(message)return err(message)
    const r=by(openId);if(p===pending(r)&&!draft.has(r.id))return err('قیمت تازه را وارد کن.')
    stage(r,p,cost);done(draft.has(openId)?'قیمت پیشنهادی در «مرور تغییرات» قرار گرفت.':'پیشنهاد این محصول حذف شد.');break
   }
   case 'bulk':bulk();break
   case 'allBulk':filterRows().forEach(r=>selected.add(r.id));results();bulk();break
   case 'stageBulk':{
    const {items,invalid}=calcBulk()
    if(invalid)return err(invalid)
    items.forEach(({r,p})=>stage(r,p,draft.get(r.id)?.cost))
    selected.clear();done('قیمت‌ها برای بررسی آماده‌اند.','review');break
   }
   case 'excel':excel();break
   case 'export':{
    let list=selected.size?selection():filterRows()
    if(!list.length)return err('محصولی برای دریافت نیست.')
    sheet.download(list.map(r=>({...r,price:base(r)})));break
   }
   case 'import':$('#file').click();break
   case 'new':offerEditor();break
   case 'forRow':offerEditor(id);break
   case 'mode':mode=id;all('.switch button').forEach(el=>el.classList.toggle('active',el.dataset.id===mode));preview();break
   case 'ten':if($('#start').value){$('#end').value=local(dubai($('#start').value)+864000000);preview()}break
   case 'offerEdit':offerEditor(offer().id,offer());break
   case 'addDeal':{
    const {o,msg}=preview();if(msg)return err(msg)
    saveOffer(o);break
   }
   case 'pause':saveOffer({...offer(),stopped:!offer().stopped});break
   case 'showDeal':showDeal(id);break
   case 'discard':draft.delete(id);draw();break
   case 'discardOffer':changes=changes.filter(c=>c.uid!==id);draw();break
   case 'approve':confirmChanges();break
   case 'commit':submit(false);break
   case 'reverse':submit(true);break
   case 'publishAgain':if(!committing&&committed){committing=true;completed()}break
   case 'reload':location.reload();break
   case 'undo':confirmChanges(true);break
   case 'reset':modal('حذف پیش‌نویس‌ها','فقط پیشنهادهای ثبت‌نشدهٔ این صفحه پاک می‌شوند.'+actions('again','حذف پیش‌نویس‌ها'));break
   case 'again':draft.clear();changes=[];selected.clear();filter='';page=1;done('پیش‌نویس‌ها حذف شدند.','prices');break
  }
 })
 root.addEventListener('input',e=>{
  const el=e.target
  if(el.id==='q'){q=el.value;focusResults()}
  if(!dlg.open||!dlg.contains(el))return
  err('')
  if($('#price'))delta()
  if($('#amount'))calcBulk()
  if($('#deal')){
   if(el.id==='find'){choices();setFactor();$('#deal').value=''}
   if(el.id==='product'){setFactor();$('#deal').value=''}
   preview()
  }
 })
 root.addEventListener('change',e=>{
  const el=e.target
  if(el.id==='acknowledge'){
   const button=$('[data-act=commit],[data-act=reverse]')
   if(button)button.disabled=!el.checked
  }
  if(el.id==='kind'){kind=el.value;focusResults()}
  if(el.id==='brand'){brand=el.value;focusResults()}
  if(el.id==='filter'){filter=el.value;focusResults()}
  if(el.classList.contains('pick')||el.id==='all'){
   const ids=el.id==='all'?filterRows().map(r=>r.id):[el.dataset.id]
   ids.forEach(id=>el.checked?selected.add(id):selected.delete(id));results()
  }
  if(el.id==='file'){const f=el.files[0];el.value='';importSheet(f)}
 })
 root.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&['price','cost'].includes(e.target.id))$('[data-act=savePrice]').click()
 })
 dlg.addEventListener('close',()=>{if(!dlg.open)dlg.innerHTML=''})
 draw()
 const tick=setInterval(()=>{
  if(!host.isConnected)return clearInterval(tick)
  if($('#timer')){
   if(Date.now()>=endsAt)$('.promo').remove()
   else {$('#timer').innerHTML=clock(endsAt-Date.now());$('#live').textContent=status(original)}
  }
  all('[data-counter]').forEach(el=>{const o=current().find(x=>x.uid===el.dataset.counter);if(o)el.innerHTML=remaining(o)})
  all('[data-status]').forEach(el=>{const o=current().find(x=>x.uid===el.dataset.status);if(o)el.textContent=status(o)})
 },1000)
}

