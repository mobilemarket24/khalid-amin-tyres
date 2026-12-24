import { business, type BranchKey } from '../data/business.ts';
import { setPrice, type TyreStock } from './tyreStock.ts';

const cleanPath = (path: string) => new URL(path, 'https://khalidamintyres.com').pathname;
export function dubaiService(path: string) {
  return /^\/(?:ar\/)?(?:car-service-dubai|car-battery-dubai)(?:\/|$)/.test(cleanPath(path));
}

// Never copy a customer's query string, checkout fields or location into a message.
export function enquiry(path: string, city: BranchKey) {
  const page = cleanPath(path);
  const ar = page.startsWith('/ar/');
  const place = ar ? (city === 'dubai' ? 'دبي' : 'الشارقة') : business.branches[city].shortLabel;
  const subject = page.includes('/oil-filter/') ? (ar ? 'زيت المحرك' : 'engine oil')
    : page.includes('/car-battery-dubai/') ? (ar ? 'بطارية السيارة' : 'a car battery')
    : page.includes('/car-service-dubai/') ? (ar ? 'خدمة الورشة' : 'a workshop appointment')
    : page.includes('/wheel-alignment-') ? (ar ? 'ضبط الزوايا' : 'wheel alignment')
    : page.includes('/wheel-balancing-') ? (ar ? 'ترصيص العجلات' : 'wheel balancing')
    : page.includes('/mobile-tyre-fitting-') ? (ar ? 'التركيب المتنقل' : 'mobile fitting') : '';
  const message = ar
    ? 'مرحباً فرع '+place+'، هل يمكن تأكيد السعر والتوفر'+(subject?' بخصوص '+subject:'')+'؟'
    : 'Hello '+place+' team, can you confirm price and availability'+(subject?' for '+subject:'')+'?';
  return message+'\nhttps://khalidamintyres.com'+page;
}

export function cheapestFour<T extends {kit?:unknown; stock:TyreStock; set:number|null}>(items:T[], city:BranchKey) {
  return items.filter(p=>!p.kit && p.stock[city]==='set' && p.set!==null && Number.isFinite(p.set) && p.set>0)
    .sort((a,b)=>a.set!-b.set!)[0];
}

type Offer = {
  kind: 'kit'|'rim-set'|'rim'|'tyre'|'axle';
  name: string; ar:boolean; unit:number; stock:TyreStock; axles?:string;
};
export function priceAnswer({kind,name,ar,unit,stock,axles}:Offer) {
  const t=(en:string,arabic:string)=>ar?arabic:en;
  const money=(n:number)=>t('AED '+n.toLocaleString('en-AE'),n.toLocaleString('en-AE')+' درهم');
  const question=t('What does the price for '+name+' cover?', 'ماذا يشمل سعر '+name+'؟');
  const check=t('Ask the branch to confirm the quantity and total before ordering.','اطلب من الفرع تأكيد الكمية والسعر الإجمالي قبل الطلب.');
  if(!Number.isFinite(unit)||unit<=0) return {question,answer:check};
  const price=money(unit);
  const four=kind==="kit" || kind==="axle" ? null : setPrice(stock,unit);
  const location=stock.dubai==='set' && stock.sharjah==='set' ? t('Dubai and Sharjah','دبي والشارقة')
    : stock.dubai==='set' ? t('Dubai only','دبي فقط') : t('Sharjah only','الشارقة فقط');
  if(kind==='kit') return {question,answer:[
    t(price+' covers one set of four tyres, two front and two rear.',price+' لطقم من أربعة إطارات، اثنان للأمام واثنان للخلف.'),
    axles && axles+'.', (stock.dubai==='set' || stock.sharjah==='set') ? t('Listed at '+location+'.','الطقم متوفر في '+location+'.') : check
  ].filter(Boolean).join(' ')};
  if(kind==='axle') return {question,answer:t(price+' is for one tyre on this axle. For a pair, select two. Check the other axle’s size separately.',
    price+' لإطار واحد على هذا المحور. اختر إطارين لتبديل الزوج وتحقّق من مقاس المحور الآخر بشكل منفصل.')};
  if(kind==='rim-set') {
    const total = money(Math.round(unit * 400) / 100);
    return {question, answer: t(total+' covers four rims without tyres.', total+' لأربعة جنوط من دون إطارات.')+
      ' '+(four ? t('Listed at '+location+'.','الطقم متوفر في '+location+'.') : check)};
  }
  const unitText=kind==='rim'?t(price+' is for one rim without a tyre.',price+' للجنط الواحد من دون إطار.'):
    t(price+' is for one tyre.',price+' للإطار الواحد.');
  return {question,answer:unitText+' '+(four ? t('Four cost '+money(four)+' ('+location+').',
    'سعر الأربعة '+money(four)+' ('+location+').') : check)};
}

export function englishFaq(rows:{question:string;answer:string}[]) {
  return rows.filter(({question,answer})=>!/[\u0600-\u06ff]/.test(question+answer)
    && !/^(?:what is the price|how much (?:is|are|does)|is .+ (?:available|in stock)\b)/i.test(question.trim()));
}
