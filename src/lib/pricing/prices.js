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
const n=x=>Number(x).toLocaleString('en-AE',{maximumFractionDigits:2})
const fa=x=>Number(x).toLocaleString('en-AE',{maximumFractionDigits:2})
const money=x=>`<bdi class="num" dir="ltr">${n(x)}</bdi>`
const aed=x=>'AED '+money(x)
const pct=x=>`<bdi dir="ltr">${x>0?'+':''}${n(x)}%</bdi>`
const normalize=s=>String(s).replace(/[۰-۹٠-٩]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)>=0?'۰۱۲۳۴۵۶۷۸۹'.indexOf(c):'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).trim()
const key=s=>normalize(s).toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g,'')
const number=s=>{const t=normalize(s).replaceAll('٫','.'); return /^(?:\d{1,8}|\d{1,3}(?:[,٬]\d{3})+)(?:\.\d{1,2})?$/.test(t)?+t.replace(/[,٬]/g,''):NaN}
const round=x=>Math.round((x+1e-8)*100)/100
const local=ms=>new Date(ms+14400000).toISOString().slice(0,16)
const dubai=s=>Date.parse(s+':00+04:00')
const stamp=ms=>`<bdi dir="ltr">${local(ms).replace('T',' · ')}</bdi>`
const clock=ms=>{const t=Math.max(0,Math.floor(ms/1000));return Math.floor(t/86400)+'d '+`<bdi dir="ltr">${[t/3600%24,t/60%60,t%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':')}</bdi>`}
const btn=(a,t,icon='',cl='',v='',attrs='')=>`<button type="button" data-act="${a}" data-id="${h(v)}" class="${cl}" ${attrs}>${icon?ic(icon):''}${t}</button>`
const opt=(x,t,cur)=>`<option value="${h(x)}" ${x===cur?'selected':''}>${h(t)}</option>`
const ck=(id,t,on)=>`<label class="check"><input id="${id}" type="checkbox" ${on?'checked':''}>${t}</label>`
const branch=b=>b==='dubai'?'Dubai':'Sharjah'
const label=r=>r.unit==='set'?'Set of 4':r.type==='rim'?'Per rim':'Per tyre'
const qty=(r,b)=>r[b]==='out'?'Out of stock':r[b]===null?'In stock':fa(r[b])+(r.unit==='set'&&!r.rim4?(r[b]===1?' set':' sets'):'')
const check=(r,p)=>!Number.isFinite(p)||p<=0||p>9999999?'Enter a positive price with up to two decimal places.':r.rim4&&Math.round(p*100)%4?'The set price must divide evenly into four unit prices to the nearest fils.':''
const empty=(title,body,action='')=>`<div class="empty"><h3>${title}</h3><p>${body}</p>${action}</div>`
const product=r=>`<div class="product"><span class="symbol">${ic(r.type)}</span><div dir="ltr"><strong>${h(r.short)}</strong><small>${h([r.size,r.rating,r.year].filter(Boolean).join('  ·  '))}</small></div></div>`
const priority=['silver-1063-','continental-ecocontact-6-q-285-','zetum-ku39-245','pirelli-p-zero-n1-305','continental-sportcontact-7-285','pirelli-p-zero-pz4-l-lamborghini','yokohama-bluearth-gt-ae51-225-40','zetum-ku39-275']
function rank(r){const idx=priority.findIndex(x=>r.slug.startsWith(x));return idx===-1?999:idx}

export function startPrices(host,rows,{css,snapshot,tyre,startsAt,endsAt,sheet,state,commit,rebuild}){
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>${css}</style><main lang="en" dir="ltr"><header></header><nav></nav><section id="body"></section><input id="file" hidden type="file" accept=".xlsx"><dialog aria-labelledby="dt"></dialog><aside role="status"></aside></main>`
 const $=s=>root.querySelector(s), all=s=>Array.from(root.querySelectorAll(s))
 const body=$('#body'),dlg=$('dialog')
 const catalog=rows.map(r=>Object.freeze({...r,token:key([r.name,r.brand,r.short,r.slug,r.year,r.rating,r.size].join(' ')),digits:key(r.size).replace(/\D/g,'')})).sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name))
 const by=id=>catalog.find(r=>r.id===id)
 const brands=[...new Set(catalog.map(r=>r.brand))].sort((a,b)=>a.localeCompare(b))
 const matches=(r,q)=>normalize(q).split(/\s+/).every(t=>r.token.includes(key(t))||r.digits.includes(key(t))||key(r.size).replaceAll('zr','r').includes(key(t).replaceAll('zr','r')))
 const mic={id:'michelin',name:'Michelin Primacy SUV+ 275/60R20 115H · 2025',short:'Michelin Primacy SUV+',size:'275/60R20',rating:'115H',year:'2025',price:3300,type:'tyre',unit:'set'}
 // Keep the existing service IDs on the wire. Only English labels enter the admin UI.
 const serviceKeys=['\u0646\u0635\u0628','\u0628\u0627\u0644\u0627\u0646\u0633','\u0648\u0627\u0644\u0641']
 const original={uid:'original',id:mic.id,deal:2799,start:startsAt,end:endsAt,branches:['sharjah','dubai'],services:[...serviceKeys],oil:20,factor:1}
 let draft=new Map(),selected=new Set(),offers=state.offers,changes=[],history=state.history,view='prices',page=1,kind='',brand='',q='',filter='',openId='',timer,bulkRows=[],formOffer,mode='during'
 const limit=8, base=r=>r.price, pending=r=>draft.get(r.id)?.price??base(r)
 const count=()=>draft.size+changes.length
 const getRow=o=>o.id===mic.id?mic:by(o.id)
 const offerBase=(o,proposed=true)=>round(o.factor*(proposed?pending:base)(getRow(o)))
 const offerQty=o=>o.factor===4?'Set of 4':label(getRow(o))
 const current=()=>[original,...offers].map(x=>changes.find(c=>c.uid===x.uid)??x).concat(changes.filter(c=>![original,...offers].some(x=>x.uid===c.uid)))
 const status=o=>o.stopped?'Paused':Date.now()>=o.end?'Expired':Date.now()<o.start?'Scheduled':'Active'
 const filterRows=()=>catalog.filter(r=>(!kind||r.type===kind)&&(!brand||brand===r.brand)&&(!filter||filter==='warn'&&r.alt!=null||filter==='draft'&&draft.has(r.id)||filter==='selected'&&selected.has(r.id))&&matches(r,q))
 const selection=()=>catalog.filter(r=>selected.has(r.id))
 function tell(msg){let t=$('aside');t.textContent=msg;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),4500)}
 function top(){
  $('header').innerHTML=`<div class="line context"><span>${ic('lock')} Live site <i></i> Read-only stock</span><span>Loaded ${stamp(snapshot)} (Dubai time)</span></div>
   <div class="line title"><div><h1>Prices & offers</h1><div class="muted">${fa(catalog.filter(r=>r.type==='tyre').length)} tyre models <i></i> ${fa(catalog.filter(r=>r.type==='rim').length)} rim models <i></i> Prices in AED</div></div>
   <div class="actions">${count()?btn('reset','Discard drafts','back','link'):''}${btn('new','New offer','plus','primary')}</div></div>`
  $('nav').innerHTML=[['prices','Prices','price',catalog.length],['offers','Offers','tag',current().length],['review','Review changes','notes',count()],['history','History','back',history.length]].map(([v,t,i,c])=>btn('view',t+(c?`<em>${fa(c)}</em>`:''),i,v===view?'active':'',v,`aria-pressed="${v===view}"`)).join('')
 }
 function promo(){
  return `<article class="promo"><img src="${tyre}" alt=""><div class="desc"><div class="mini"><span class="dot"></span> <span id="live">${status(original)}</span> <i></i> Sharjah and Dubai</div><strong dir="ltr">Michelin Primacy SUV+</strong><div dir="ltr">275/60R20 115H <i></i> 2025</div></div>
  <div class="offerprice"><div dir="ltr">${money(original.deal)} <small>AED</small> <s>${n(mic.price)}</s></div><span>4 tyres incl. VAT</span></div><div class="countdown"><span>${ic('time')} Time left</span><b id="timer">${clock(endsAt-Date.now())}</b></div>${btn('view','Details','right','glass','offers')}</article>`
 }
 function prices(){
  body.innerHTML=`${Date.now()<endsAt?promo():''}<section class="box">
  <div class="toolbar"><label class="search">${ic('search')}<input type="search" id="q" value="${h(q)}" placeholder="Size, brand, model or rim code" aria-label="Search products"></label>
  <select id="kind" aria-label="Product type">${opt('','All products',kind)+opt('tyre','Tyres',kind)+opt('rim','Rims',kind)}</select>
  <select id="brand" aria-label="Brand">${opt('','All brands',brand)+brands.map(b=>opt(b,b,brand)).join('')}</select>
  <select id="filter" aria-label="Filter by status">${opt('','All statuses',filter)+opt('warn','Price mismatch',filter)+opt('draft','Draft',filter)+opt('selected','Selected',filter)}</select>
  <div class="actions">${btn('excel','Excel','down','soft')+btn('bulk','Bulk edit','group','dark')}</div></div>
  <div id="result"></div></section><footer>${ic('lock')} Branch stock is read-only. “In stock” means the exact quantity is not listed.</footer>`
  results()
 }
 function results(){
  let list=filterRows(),pages=Math.max(1,Math.ceil(list.length/limit));page=Math.min(Math.max(1,page),pages)
  const start=(page-1)*limit,shown=list.slice(start,start+limit)
  let sel=list.filter(r=>selected.has(r.id)).length
  $('#result').innerHTML=`${selected.size?`<div class="line sel"><b>${fa(selected.size)} selected</b>${btn('clear','Clear selection','close','link')}</div>`:''}
  ${list.length?`<table><thead><tr><th><input id="all" aria-label="Select all filtered results across all pages" type="checkbox" ${sel===list.length?'checked':''}></th><th>Product details</th><th>Sales unit</th><th>Current price</th><th>Sharjah stock</th><th>Dubai stock</th><th>Proposed</th><th></th></tr></thead><tbody>
   ${shown.map(r=>`<tr class="${selected.has(r.id)?'sel':''}"><td><input class="pick" data-id="${r.id}" type="checkbox" aria-label="Select ${h(r.name)}" ${selected.has(r.id)?'checked':''}></td>
   <td title="${h(r.name)}">${product(r)}</td><td><span class="unit">${label(r)}</span></td>
   <td class="now">${money(r.price)}${r.alt!=null?btn('edit','Price mismatch','alert','warning',r.id):r.rim4?`<small>Each ${money(r.price/4)}</small>`:''}</td>
   ${['sharjah','dubai'].map(b=>`<td><span class="stock" title="${branch(b)}">${qty(r,b)}</span></td>`).join('')}
   <td>${draft.has(r.id)?`<strong class="gold">${money(pending(r))}</strong><small>Draft</small>`:'<span class="dim">—</span>'}</td>
   <td>${btn('edit','','pen','icon',r.id,'aria-label="Edit '+h(r.name)+'"')}</td></tr>`).join('')}
  </tbody></table>`:empty('No products found','Try another size or code.',btn('clearFilter','Clear filters'))}
  <div class="line pages"><span>${list.length?fa(start+1)+'–'+fa(start+shown.length)+' of ':''}${fa(list.length)} ${list.length===1?'product':'products'}</span><div class="actions">${btn('prev','','arrow','icon','','aria-label="Previous" '+(page===1?'disabled':''))} ${fa(page)} of ${fa(pages)} ${btn('next','','right','icon','','aria-label="Next" '+(page>=pages?'disabled':''))}</div></div>`
  if($('#all'))$('#all').indeterminate=sel>0&&sel!==list.length
 }


 function modal(title,content,wide=false){
  dlg.className=wide?'wide':''
  dlg.innerHTML=`<div class="line dialogTitle"><h2 id="dt">${title}</h2>${btn('close','','close','icon','','aria-label="Close"')}</div>
   <div class="inner">${content}<div role="alert" id="error"></div></div>`
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
 }
 function err(msg){let el=$('#error');if(!el)return;el.textContent=msg;if(msg)el.scrollIntoView({block:'nearest'})}
 const priceInput=(id,title,v='',placeholder='e.g. 480')=>`<label>${title}<div class="money"><input dir="ltr" type="text" inputmode="decimal" id="${id}" value="${h(v)}" placeholder="${placeholder}" autocomplete="off"><span>AED</span></div></label>`
 const tip=(s,cl='')=>`<div class="tip ${cl}">${ic(cl==='amber'?'alert':'lock')}<span>${s}</span></div>`
 const flagged=r=>r.alt!=null?tip(`The website shows ${aed(r.price)}. The second price field shows ${aed(r.alt)}. Review the discrepancy before making changes.`,'amber'):''
 const actions=(a,t,extra='')=>`<div class="actions bottom">${btn(a,t,'check','primary')}${extra}${btn('close','Cancel','','link')}</div>`
 function edit(id){
  openId=id
  const r=by(id)
  modal('Edit price',`${product(r)}
  <div class="stats"><div>Website price<b>${aed(r.price)}</b></div><div>Sales unit<b>${label(r)}</b></div><div>Sharjah / Dubai<b>${qty(r,'sharjah')} / ${qty(r,'dubai')}</b></div></div>
  ${flagged(r)}
  <div class="fields">${priceInput('price','New price · '+label(r),pending(r))}${priceInput('cost','Cost per sales unit (optional)',draft.get(id)?.cost??'','Not entered')}</div>
  <p class="help">Enter amounts including VAT. The cost you enter is only used for comparison.</p>
  <div id="delta" class="calc"></div>
  ${tip('Only the price is drafted. Stock at both branches stays unchanged.')}
  ${actions('savePrice','Add to draft',btn('forRow','Create offer','tag','soft',id))}`)
  delta()
  $('#price').focus();$('#price').select()
 }
 function delta(){
  const r=by(openId),p=number($('#price').value),c=$('#cost').value.trim(),cost=number(c)
  const message=check(r,p)||(c&&(!Number.isFinite(cost)||cost<=0)?'Enter a valid cost.':'')
  const diff=round(p-base(r))
  const jump=$('[data-act=forRow]')
  if(jump){
    jump.disabled=!!message||p!==pending(r)||c!==(draft.get(r.id)?.cost?.toString()??'')
    jump.title=jump.disabled?'Add the new price to the draft first.':'Create an offer with the current base price'
  }
  $('#delta').innerHTML=message?`<b class="warn">${message}</b>`:`<div class="line">Change from current price<b>${diff>0?'+':''}${aed(diff)} &nbsp; ${pct(100*diff/base(r))}</b></div>
  ${r.rim4?`<div class="line">Price per rim<b>${aed(p/4)}</b></div>`:r.unit==='each'?`<div class="line">Total for 4<b>${aed(p*4)}</b></div>`:''}
  ${c?`<div class="line">Margin <b class="${cost>p?'warn':'green'}">${aed(p-cost)} · ${pct((p-cost)*100/p)}</b></div>${cost>p?'<b class="warn">Warning! The new price is below cost.</b>':''}`:''}
  ${Math.abs(diff)/base(r)>=.2?'<b class="warn">This change is 20% or more. Check the sales unit.</b>':''}`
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
   return modal('Bulk price edit',`<p>Tick individual products or select all current results.</p>${tip('Selecting all includes filtered results on every page.')}${rows.length?actions('allBulk','Select '+fa(rows.length)+(rows.length===1?' result':' results')+' and continue'):btn('close','Back')}`)
  }
  const mixed=new Set(bulkRows.map(x=>x.unit)).size>1
  modal('Bulk price edit',`<b>${fa(bulkRows.length)} selected across all pages</b>
  <div class="fields"><label>Adjustment<select id="method">${opt('inc','Increase by %')+opt('dec','Decrease by %')+(!mixed?opt('add','Increase by AED')+opt('sub','Decrease by AED')+opt('set','Set a fixed price'):'')}</select></label>
   <label><span id="meaning">Change (%)</span><input id="amount" dir="ltr" inputmode="decimal" placeholder="5"></label></div>
   <p class="help">Changes use current website prices and replace draft prices for these products. ${mixed?'Only percentage changes are available when mixing sets and single units.':''}</p>
   <div class="scroll" id="batch"></div>${actions('stageBulk','Add all to draft')}`)
  calcBulk()
 }
 function calcBulk(){
  const method=$('#method').value, a=number($('#amount').value), percent=['inc','dec'].includes(method)
  $('#meaning').textContent=percent?'Change (%)':'Amount (AED)'
  const items=bulkRows.map(r=>{
   let x=base(r),p=round(({inc:x*(1+a/100),dec:x*(1-a/100),add:x+a,sub:x-a,set:a})[method])
   if(r.rim4&&percent)p=round(round(p/4)*4)
   return {r,p,msg:check(r,p)}
  })
  let invalid=!(a>0)?'Enter an adjustment amount.':items.find(x=>x.msg)?.msg
  $('#batch').innerHTML=`${items.map(({r,p})=>`<div class="line entry">${product(r)}<div>${label(r)}<div dir="ltr">${money(base(r))} → <b>${Number.isFinite(p)?money(p):'—'}</b></div></div></div>`).join('')}`
  return {items,invalid}
 }
 function excel(){
  modal('Excel price updates',`<p>Download the template for ${fa(selected.size||filterRows().length)} ${selected.size?'selected':'filtered'} ${(selected.size||filterRows().length)===1?'product':'products'}. Enter new prices in column E only, then upload the .xlsx file.</p>
    ${tip('A mismatched base price, ID or unit will reject the entire file. Leave a price blank to keep it unchanged.')}
    <div class="actions bottom">${btn('export','Download template','down','dark')+btn('import','Check file','up','primary')}</div>`)
 }
 const sheetRows=()=>catalog.map(r=>({...r,price:base(r)}))
 async function importSheet(file){
  if(!file)return
  const token=$('#error')
  try{
   const result=await sheet.parse(file,sheetRows())
   if(!dlg.open||token!==$('#error'))return
   if(result.errors.length)return err(result.errors.slice(0,5).join('\n'))
   if(!result.changes.length)return err('No new prices found in the file.')
   for(const x of result.changes){
    const r=by(x.id)
    if(!r||check(r,x.price))return err(!r?'Unknown product.':r.short+' — '+check(r,x.price))
   }
   result.changes.forEach(x=>stage(by(x.id),x.price,draft.get(x.id)?.cost))
   done('File checked. The new prices are in the draft only.','review')
  }catch(e){if(token===$('#error'))err(e.message||'Could not read the Excel file.')}
 }


 // These stored service identifiers must match the existing pricing API.
 function serviceLabel(key) {
   return ['Fitting','Balancing','Valves'][serviceKeys.indexOf(key)] || ''
 }
 function benefits(o){
  return [o.branches.map(branch).join(' and '),o.services.length?o.services.map(serviceLabel).filter(Boolean).map(x=>'Free '+x.toLowerCase()).join(', '):'',o.oil?fa(o.oil)+'% off the full oil change':''].filter(Boolean).join(' · ')
 }
 function remaining(o){
  if(o.stopped)return 'This offer is paused.'
  const now=Date.now()
  if(now<o.start)return 'Starts in &nbsp; '+clock(o.start-now)
  if(now<o.end)return 'Ends in &nbsp; '+clock(o.end-now)
  return 'Offer ended · '+(o.id===mic.id?'Ask for the current price':aed(offerBase(o))+' for '+offerQty(o))
 }
 function dealCard(o){
  const r=getRow(o),live=o.uid==='original',before=offerBase(o),drafted=changes.some(c=>c.uid===o.uid)
  return `<article class="box card"><div class="line wrap">${product(r)}<div class="actions"><span class="unit">${live?'Live site · Read only':drafted?'Draft':'Saved'}</span><span class="stock" data-status="${o.uid}">${status(o)}</span></div></div>
   <div class="stats"><div>Regular price · ${offerQty(o)}<b>${aed(before)}</b></div><div>Offer price incl. VAT<b class="green">${aed(o.deal)}</b></div><div>Savings<b>${aed(before-o.deal)} · ${fa(100*(before-o.deal)/before)}%</b></div></div>
   <p>${benefits(o)}</p><div class="remaining"><span>${ic('time')} <b data-counter="${o.uid}">${remaining(o)}</b></span><p class="muted">Dubai time · ${stamp(o.start)} to ${stamp(o.end)}</p></div>
   ${live?tip('Customers can request a card or Tabby link for four tyres at AED 2,799 including VAT. The branch sends the link after confirming stock. Once the offer ends, customers must request the current price.'):tip('For WhatsApp orders at the selected branches. The current regular price returns when the offer ends.')}
   <div class="actions bottom">${btn('showDeal','Preview before and after','eye','dark',o.uid)}${live?'':btn('offerEdit','Edit','pen','soft',o.uid)+btn('pause',o.stopped?'Resume offer':'Pause offer','','link',o.uid)}</div></article>`
 }
 function displayDeal(o,after){
  const r=getRow(o),price=offerBase(o)
  return `<div class="sample"><div class="eyebrow">${after?'After expiry':'During offer'} · ${offerQty(o)}</div><strong dir="ltr">${h(r.short)}</strong><div dir="ltr">${h([r.size,r.rating,r.year].filter(Boolean).join(' · '))}</div>
   <div class="amount">${after?(o.id===mic.id?'Ask for the current price':aed(price)):aed(o.deal)+` <s>${n(price)}</s>`}</div>
   <div>${after?'The special price and offer benefits no longer apply.':benefits(o)}</div>
   ${!after?`<div class="valid">${ic('time')} Until ${stamp(o.end)} Dubai time</div>`:''}</div>`
 }
 function showDeal(id){
  const o=current().find(x=>x.uid===id)
  modal('Preview the price change',`${displayDeal(o,false)}${displayDeal(o,true)}${tip('These previews show how the price changes when the offer ends.')}`)
 }
 function offerEditor(id,existing){
  openId=id;formOffer=existing;mode='during'
  let r=by(id),now=Date.now(),o=existing??{start:now,end:now+864000000,branches:['sharjah','dubai'],services:[],oil:0,factor:1}
  modal(existing?'Edit offer':'New offer',`<p class="help">This offer applies to WhatsApp orders from the product page. Online checkout uses the regular price.</p><div class="offerGrid"><div class="offerForm">
   <label>Find a product<input type="search" id="find" value="${h(r?.short??'')}" placeholder="Product name, code or size"></label>
   <select id="product" dir="ltr" aria-label="Select a product"></select>
   <div class="fields"><label>Offer quantity<select id="factor"></select></label>${priceInput('deal','Total incl. VAT',existing?.deal??'','Offer amount')}</div>
   <div class="fields"><label>Starts (Dubai time)<input type="datetime-local" id="start" dir="ltr" value="${local(o.start)}"></label><label>Ends (Dubai time)<input type="datetime-local" id="end" dir="ltr" value="${local(o.end)}"></label></div>
   <div class="checks"><b>Branch</b>${['sharjah','dubai'].map(b=>ck(b,branch(b),o.branches.includes(b))).join('')}${btn('ten','10 days','time','link')}</div>
   <div class="checks"><b>Free services</b>${serviceKeys.map((x,i)=>ck('service'+i,serviceLabel(x),o.services.includes(x))).join('')}</div>
   <label class="line oil">Discount on the full oil change (%)<input id="oil" type="text" inputmode="decimal" dir="ltr" value="${o.oil||''}" placeholder="0"></label>
   </div><div class="preview"><h3>Customer price preview</h3>
   <div class="switch">${btn('mode','During offer','','active','during')+btn('mode','After expiry','','','after')}</div>
   <div id="sample"></div><div id="summary"></div></div></div>
   ${actions('addDeal','Add offer to draft')}`,true)
  choices(id);setFactor(o.factor);preview()
  if(existing){
   $('#find').disabled=true
   $('#product').disabled=true
  }
 }
 function choices(id){
  const rows=catalog.filter(r=>matches(r,$('#find').value)||r.id===id)
  $('#product').innerHTML=opt('','Select a product',id)+rows.map(r=>opt(r.id,r.name,id)).join('')
 }
 function setFactor(f=1){
  const r=by($('#product').value)
  $('#factor').innerHTML=r?opt(1,label(r),f)+(r.unit==='each'&&!r.axle?opt(4,'Set of 4',f):''):opt(1,'—',1)
 }
 function offerError(o,items){
  if(o.stopped)return ''
  if(!o.branches.length)return 'Select at least one branch.'
  const row=getRow(o)
  if(row.axle&&o.factor===4)return 'Use the complete front and rear set for a four-tyre offer.'
  if(o.branches.some(b=>row[b]==='out'||(row[b]!=null&&row[b]<(row.rim4?4:o.factor))))return 'A selected branch has insufficient stock.'
  if(!Number.isFinite(o.start)||!Number.isFinite(o.end)||o.start>=o.end)return 'Enter a valid start and end time in Dubai time.'
  if(!Number.isFinite(o.oil)||o.oil>100||o.oil<0)return 'The oil change discount must be between 0% and 100%.'
  if(!(o.deal>0&&o.deal<offerBase(o)))return 'The offer price must be above zero and below the regular price.'
  if(items.some(x=>x.uid!==o.uid&&!x.stopped&&x.id===o.id&&x.start<o.end&&x.end>o.start&&o.branches.some(b=>x.branches.includes(b))))return 'Another offer for this product overlaps at a selected branch.'
  return ''
 }
 function preview(){
  const r=by($('#product').value)
  const o={uid:formOffer?.uid??'new',id:r?.id,start:dubai($('#start').value),end:dubai($('#end').value),factor:+$('#factor').value,
    deal:number($('#deal').value),oil:number($('#oil').value||'0'),branches:['sharjah','dubai'].filter(b=>$('#'+b).checked),services:serviceKeys.filter((x,i)=>$('#service'+i).checked)}
  let msg=!r?'Select a product first.':offerError(o,current())||(o.end<=Date.now()?'The offer must end in the future.':'')
  let price=r?offerBase(o):null
  const unknown=r&&o.branches.some(b=>r[b]==null||r[b]==='out'||r[b]<(r.rim4?4:o.factor))
  $('#sample').innerHTML=msg?`<div class="sample"><b>${r?h(r.short):'Product and dates'}</b><p>${msg}</p></div>`:displayDeal(o,mode==='after')
  $('#summary').innerHTML=`<div class="calc"><div class="line">Regular price<b>${r?aed(price):'—'}</b></div>${!msg?`<div class="line">Discount<b class="green">${aed(price-o.deal)} · ${fa((1-o.deal/price)*100)}%</b></div>`:''}${r?`<div class="line">Sharjah / Dubai<b>${qty(r,'sharjah')} / ${qty(r,'dubai')}</b></div>`:''}</div>${unknown?tip('Stock for this quantity is unconfirmed at one or more branches.','amber'):tip('After expiry, the latest regular price will apply.')}`
  return {o,msg}
 }
 function saveOffer(o){
  if(o.uid==='new')o.uid=crypto.randomUUID()
  changes=[...changes.filter(x=>x.uid!==o.uid),o]
  done('Offer added to your draft.','review')
 }


 function diffRow(x,canEdit){
  const r=by(x.id)
  if(!r)return `<p>Archived product <bdi>${h(x.id)}</bdi> · ${aed(x.old)} to ${aed(x.price)}</p>`
  return `<div class="entry line wrap">${product(r)}<div class="diff"><span>${label(r)}</span><bdi dir="ltr">${money(x.old)} → <b>${money(x.price)}</b> AED</bdi>${pct(100*(x.price-x.old)/x.old)}</div>
   <div class="actions">${x.cost>x.price?'<b class="warn">Below cost</b>':''}${r.alt?'Previous price mismatch':''}${Math.abs(x.price-x.old)/x.old>=.2?'<b class="warn">Large change</b>':''}
   ${canEdit?btn('edit','','pen','icon',x.id,'aria-label="Edit"')+btn('discard','','close','icon',x.id,'aria-label="Discard price change"'):''}</div></div>`
 }
 function diffOffer(o,canEdit){
  if(!getRow(o))return `<p>Offer for archived product <bdi>${h(o.id)}</bdi></p>`
  return `<div class="line entry wrap">${product(getRow(o))}<div>${o.removed?'Remove offer':o.stopped?'Pause offer':offerQty(o)+' · '+(o.previous?aed(o.previous.deal)+' to ':'')+aed(o.deal)}<small>${benefits(o)}</small><small>${stamp(o.start)} to ${stamp(o.end)}</small></div>
  ${canEdit?`<div class="actions">${btn('offerEdit','','pen','icon',o.uid,'aria-label="Edit offer"')+btn('discardOffer','','close','icon',o.uid,'aria-label="Discard change"')}</div>`:''}</div>`
 }
 function conflict(){
  const all=current()
  for(const o of all){
   if(o.id===mic.id||o.stopped||o.end<=Date.now()||(!draft.has(o.id)&&!changes.some(x=>x.uid===o.uid)))continue
   const problem=offerError(o,all)
   if(problem)return getRow(o).short+' — '+problem
  }
  if(changes.some(o=>!o.stopped&&o.end<=Date.now()))return 'An offer has already ended. Update its end time.'
  return ''
 }
 function review(){
  if(!count())return empty('No draft changes yet','Edit a product in the price list or create an offer.',btn('view','Prices','price','dark','prices'))
  const msg=conflict()
  return `<div class="box card"><div class="line wrap"><h2>${fa(draft.size)} price change${draft.size===1?'':'s'} · ${fa(changes.length)} offer change${changes.length===1?'':'s'}</h2>${btn('approve','Final review','check','primary','',msg?'disabled':'')}</div>
  ${msg?tip(h(msg),'amber'):tip('Changes are saved only when you confirm. Closing or refreshing this page clears your draft.')}
  ${changes.length?tip('These offers appear on product pages for WhatsApp orders at the selected branches. Online checkout uses the regular price.'):''}
  ${draft.size?tip('Regular prices change at both branches. Check prices in promotional text and images separately.'):''}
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
  if(undo&&(count()||!entry||entry.undoOf))return tell('Save or discard your draft changes before reversing the last update.')
  if(!undo&&(!count()||conflict()))return tell(conflict()||'Your draft is empty.')
  const prices=undo?entry.prices.map(x=>({...x,old:x.price,price:x.old})):[...draft.values()]
  const deals=undo?entry.deals.map(x=>x.previous||{...x,removed:true}):changes
  const warnings=prices.filter(x=>x.cost>x.price||by(x.id)?.alt||Math.abs(x.price-x.old)/x.old>=.2)
  const alert=warnings.length?tip(fa(warnings.length)+(warnings.length===1?' price needs':' prices need')+' review. Check price mismatches, large changes and prices below cost.','amber'):''
  const title=undo?'Undo last update':'Confirm changes'
  const note=prices.length?'Saving these prices will trigger a site update. Stock at both branches will stay the same.':'Stock and regular prices stay unchanged.'
  modal(title,`<p>${undo?'Restore':'Save'} ${fa(prices.length)} price${prices.length===1?'':'s'} and ${fa(deals.length)} offer${deals.length===1?'':'s'} on the live site?</p>
    ${alert}
    <div class="scroll">${prices.map(x=>diffRow(x,false)).join('')}${deals.map(o=>diffOffer(o,false)).join('')}</div>
    ${tip(note)}
    ${deals.length?'<p class="help">Active offers apply immediately to WhatsApp orders. Scheduled offers appear on their start date.</p>':''}
    ${ck('acknowledge','I checked the amounts, units, dates and branches.',false)}
    ${actions(undo?'reverse':'commit',undo?'Confirm reversal':'Confirm and save to live site')}`,true)
  $('[data-act='+ (undo?'reverse':'commit') +']').disabled=true
 }
 function progress(title){
   modal(title,'<p role="status">Please wait…</p>')
   $('.dialogTitle button').hidden=true
 }
 async function completed(){
  if(needsPublish){
   progress('Requesting a site update')
   let queued=false
   try{queued=await rebuild()}catch{}
   if(!queued){
    committing=false
    modal('Saved. Publication unconfirmed.',tip('Changes are saved in the database. Retry publishing to update the prices on the site. Do not save the prices again.','amber')+`<div class="actions bottom">${btn('publishAgain','Retry publishing','up','primary')}${btn('reload','Reload list','','soft')}</div>`)
    $('.dialogTitle button').hidden=true
    return
   }
  }
  committing=false
  const message=needsPublish?'Site update requested. The new prices will appear when publication finishes.':'Offers will appear on product pages according to the selected dates and branches.'
  modal('Changes saved',tip(message)+btn('reload','Reload price list','back','primary'))
  $('.dialogTitle button').hidden=true
 }
 async function submit(undo){
  if(committing||committed||!$('#acknowledge')?.checked)return
  if(!undo&&(!count()||conflict()))return err(conflict()||'Your draft is empty.')
  if(undo&&(count()||!history[0]||history[0].undoOf))return
  committing=true
  needsPublish=undo?history[0].prices.length>0:draft.size>0
  progress('Checking current prices and saving changes')
  try{
   const payload=undo?{version:state.version,undo:true}:pricingPayload(state.version,[...draft.values()],changes,by)
   const result=await commit(payload)
   if(result.version!==state.version+1)throw Error('KAT_STALE')
  }catch(error){
   committing=false
   modal('Could not confirm the save',tip(pricingError(error),'amber')+btn('close','Back to review','','soft'))
   return
  }
  committed=true
  window.removeEventListener('beforeunload',warnOnLeave)
  await completed()
 }
 function journal(){
  if(!history.length)return empty('No changes saved yet','After you save changes, you can view the history and undo the latest update here.')
  return history.map((e,i)=>`<article class="box card"><div class="line wrap"><h3>Update ${fa(e.version)} ${e.undoOf?' · Reversal of update '+fa(e.undoOf):''} <span class="muted">· ${stamp(e.at)}</span></h3>${!i&&!e.undoOf?btn('undo','Undo this update','back','soft'):''}</div>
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
    const r=by(openId);if(p===pending(r)&&!draft.has(r.id))return err('Enter a new price.')
    stage(r,p,cost);done(draft.has(openId)?'Price added to Review changes.':'Price change removed.');break
   }
   case 'bulk':bulk();break
   case 'allBulk':filterRows().forEach(r=>selected.add(r.id));results();bulk();break
   case 'stageBulk':{
    const {items,invalid}=calcBulk()
    if(invalid)return err(invalid)
    items.forEach(({r,p})=>stage(r,p,draft.get(r.id)?.cost))
    selected.clear();done('Prices are ready for review.','review');break
   }
   case 'excel':excel();break
   case 'export':{
    let list=selected.size?selection():filterRows()
    if(!list.length)return err('No products to download.')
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
   case 'reset':modal('Discard drafts','Only unsaved changes on this page will be removed.'+actions('again','Discard drafts'));break
   case 'again':draft.clear();changes=[];selected.clear();filter='';page=1;done('Drafts discarded.','prices');break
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
