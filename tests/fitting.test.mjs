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
