import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isFilledTrap,contactNumber} from '../src/utils/enquiryChecks.ts';
import {measureShopAction} from '../src/utils/intentSignal.ts';
test('quote numbers support UAE and explicit international WhatsApp formats',()=>{
 for(const candidate of ['٠٥٠ ١٢٣ ٤٥٦٧','050 123 4567','۰۵۰۱۲۳۴۵۶۷','501234567','+971 50 123 4567','00971 50 123 4567','\u200e+971\u00a050\u202f123 4567\u200f'])assert.equal(contactNumber(candidate),'971501234567');
 assert.equal(contactNumber('+44 7700 900123'),'447700900123');
 for(const candidate of ['abc','05','12345','+9715012','055500012345','123abc4567890'])assert.equal(contactNumber(candidate),'');
});
test('a filled honeypot blocks the attempt and allows a legitimate retry',()=>{
 const trap={value:'x'},form={querySelector:()=>trap};
 assert.ok(isFilledTrap(form));assert.equal(trap.value,'');assert.ok(!isFilledTrap(form));
 for(const name of ['LeadCaptureSection','QuickQuote','DubaiBattery','workshop/Enquiry']){
 const source=readFileSync(new URL('../src/components/'+name+'.astro',import.meta.url),'utf8');
 assert.ok(source.includes('<EnquiryTrap />'));assert.match(source,/if\s*\(isFilledTrap\(/);
 }
});
test('a visible shop action is distinct from a lead, carries no visitor data and fires only once',()=>{
 const callbacks={},sent=[]; const doc={visibilityState:'hidden',addEventListener:(e,f)=>callbacks[e]=f,removeEventListener:e=>delete callbacks[e]};
 const original=globalThis.Element;
 try{
  globalThis.Element=class { closest(s){return s.includes('data-place-order')?this:null} };
  const event={type:'click',isTrusted:true,target:new Element()};
  measureShopAction(doc,a=>sent.push(a));
  callbacks.click(event);doc.visibilityState='visible';callbacks.click({...event,isTrusted:false});assert.deepEqual(sent,[]);
  callbacks.click(event);assert.deepEqual(sent,['review']);assert.deepEqual(callbacks,{});
 }finally{if(original)globalThis.Element=original;else delete globalThis.Element}
});
