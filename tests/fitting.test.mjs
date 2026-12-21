import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fittingWindow, fittingLabel, uaePhone} from '../src/utils/fitting.ts';
test('UAE date, 30-day booking window, past and boundary times',()=>{
 const now=Date.parse('2026-12-14T20:01Z');
 const today=fittingWindow('2026-12-15',now);
 assert.equal(today.min,'2026-12-15');
 assert.equal(today.max,'2027-01-14');
 assert.equal(today.times.length,28);
 assert.equal(today.times.at(0),'09:00');
 assert.equal(today.times.at(-1),'22:30');
 for(const invalid of ['','2026-12-14','2027-01-15','2026-12-32'])assert.deepEqual(fittingWindow(invalid,now).times,[]);
 assert.deepEqual(fittingWindow('2026-12-15',Date.parse('2026-12-15T18:00Z')).times,['22:30']);
 assert.deepEqual(fittingWindow('2026-12-15',Date.parse('2026-12-15T18:30Z')).times,[]);
});
test('UAE mobile numbers in English, Arabic and Persian',()=>{
 for(const phone of ['050 000 0000','٥٠٠٠٠٠٠٠٠','۰۵۰۰۰۰۰۰۰۰','+971 50 000 0000','00971500000000'])assert.equal(uaePhone(phone),'971500000000');
 for(const phone of ['123','05001234567','050notvalid','97140000000'])assert.equal(uaePhone(phone),'');
});
test('appointment summary distinguishes location and pending time',()=>{
 const f={mode:'mobile',area:'Al Majaz',day:'2026-12-21',time:'10:30'};
 assert.match(fittingLabel(f),/Mobile fitting · Al Majaz .*Requested 2026-12-21 · 10:30/);
 assert.match(fittingLabel(f,true),/الموعد المطلوب/);
 assert.match(fittingLabel({mode:'branch'}),/Time to arrange/);
});

import {pinArea, readPin, fittingMapUrl} from '../src/utils/fitting.ts';
test('only registered mobile pins produce an external maps destination',()=>{
 const point={lat:25.1999998,lng:55.3};
 const area=pinArea(point,'  بوابة ٢  ');
 assert.equal(area,'GPS:25.200000,55.300000 · بوابة ٢');
 assert.deepEqual(readPin(area),{lat:25.2,lng:55.3,note:'بوابة ٢'});
 assert.equal(fittingMapUrl({area,mode:'branch'}),null);
 assert.equal(fittingMapUrl({area,mode:'mobile'}),'https://www.google.com/maps/search/?api=1&query=25.200000%2C55.300000');
 assert.equal(pinArea(point,'ب'.repeat(38)).length,64);
 assert.equal(pinArea(point,'ب'.repeat(39)),null);
 for (const note of ['<','bad>','abc\0']) assert.equal(pinArea(point,note),null);
 for (const f of [undefined, 'Al Majaz', 'GPS:25.2,55.3', 'GPS:00.000000,55.300000', 'GPS:25.200000,99.300000', 'https://example.org', area+'\n',area+'<',{}]) {
   assert.equal(readPin(f),null);
   assert.equal(fittingMapUrl({area:f,mode:'mobile'}),null);
 }
 for (const p of [{lat:0,lng:0},{lat:25,lng:51-1},{lat:NaN,lng:55},{lat:25,lng:Infinity}]) assert.equal(pinArea(p),null);
});
test('the receipt shows the selected pin and time without printing exact coordinates or directions',()=>{
 const fitting={mode:'mobile',area:'GPS:25.200000,55.300000 · Villa 21',day:'2026-12-24',time:'11:30'};
 for (const ar of [true,false]) {
   const text=fittingLabel(fitting,ar);
   assert.match(text,ar?/الخريطة/:/Map pin/);
   assert.match(text,/2026-12-24 · 11:30/);
   assert.doesNotMatch(text,/GPS|25\.200|55\.300|Villa/);
 }
});
