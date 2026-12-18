import test from 'node:test';
import assert from 'node:assert/strict';
import { enquiry, dubaiService, cheapestFour, priceAnswer, englishFaq } from '../src/utils/storefront.ts';
const tyre={kind:'tyre',name:'DX640',ar:false,unit:589,stock:{dubai:'check',sharjah:'limited'}};
test('No set total without four at a single branch. Never add quantities across branches',()=>{
 const copy=priceAnswer(tyre);
 assert.match(copy.answer,/589/);assert.doesNotMatch(copy.answer,/2,356/);
 assert.match(copy.answer,/confirm/i);
 const selected=priceAnswer({...tyre,stock:{dubai:'set',sharjah:'limited'}});
 assert.match(selected.answer,/2,356/);assert.match(selected.answer,/Dubai only/);
 assert.doesNotMatch(priceAnswer({...tyre,unit:0}).answer,/AED/);
});
test('A front/rear kit is one sale unit. A four-rim offer uses four individual prices',()=>{
 const k=priceAnswer({...tyre,kind:'kit',unit:13200,axles:'2 × 285/35R23 + 2 × 325/30R23',stock:{dubai:'set',sharjah:'set'}});
 assert.match(k.answer,/13,200/);assert.doesNotMatch(k.answer,/52,800/);assert.match(k.answer,/325\/30R23/);
 assert.match(priceAnswer({...tyre,kind:'kit',unit:2590,ar:true}).answer,/2,590/);
 assert.match(priceAnswer({...tyre,kind:'rim-set',unit:750,stock:{dubai:'set',sharjah:'set'}}).answer,/3,000/);
 assert.doesNotMatch(priceAnswer({...tyre,kind:'axle',stock:{dubai:'set',sharjah:'set'}}).answer,/2,356/);
});
test('Branch price comparison skips axle sets, unpriced items and stock for another city',()=>{
 const rows=[{kit:{},stock:{dubai:'set'},set:20},{stock:{sharjah:'set'},set:400},{stock:{dubai:'set'},set:null},
 {stock:{dubai:'set'},set:2200},{stock:{dubai:'set'},set:1600}];
 assert.equal(cheapestFour(rows,'dubai').set,1600);
 assert.equal(cheapestFour(rows,'sharjah').set,400);
 assert.equal(cheapestFour([], 'dubai'),undefined);
});
test('Enquiry includes only a canonical public path and the receiving branch',()=>{
 const msg=enquiry('/ar/products/abc/?name=Private&phone=123#order','sharjah');
 assert.match(msg,/الشارقة/);assert.match(msg,/\.com\/ar\/products\/abc\//);
 assert.doesNotMatch(msg,/Private|123|order/);
 assert.ok(dubaiService('/ar/car-service-dubai/brakes/'));assert.ok(dubaiService('/car-battery-dubai/'));
 assert.ok(!dubaiService('/tyres-sharjah/'));assert.ok(!dubaiService('/rims/24-inch/'));
});
test('Stored Arabic or outdated price/stock answers cannot override the current English offer',()=>{
 assert.deepEqual(englishFaq([{question:'كم السعر؟',answer:'500'},{question:'What is the price of X?',answer:'AED 100'},{question:'Is it available in Dubai?',answer:'Yes'},{question:'What is XL?',answer:'Extra load'}]),[{question:'What is XL?',answer:'Extra load'}]);
});
test('An untranslated English model note stays intact, bilingual records keep their English section',async()=>{
 const {englishModelCopy}=await import('../src/utils/productArabic.ts');
 assert.equal(englishModelCopy('Model XL\nRead the label.\n\nDavanti — 235/60R16 104V\nإطار للسيارات.'),'Model XL\nRead the label.');
 assert.equal(englishModelCopy('Vehicle range — reference only.'),'Vehicle range — reference only.');
 assert.equal(englishModelCopy('Check the axle.\nمعلومات إضافية.'),'Check the axle.');
});
test('A rim pack price does not assert that four are available',()=>{
 const res=priceAnswer({...tyre,kind:'rim-set',unit:750});
 assert.match(res.answer,/3,000/);assert.match(res.answer,/confirm/i);assert.doesNotMatch(res.answer,/listed at/i);
});
