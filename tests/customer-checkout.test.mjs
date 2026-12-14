import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { prepareReceipt } from '../src/utils/customerReceipt.ts';
import handler from '../netlify/functions/customer.mjs';

test('only the browser holding the separate proof can reproduce the matching order reference',async()=>{
 const first=await prepareReceipt(),second=await prepareReceipt();
 assert.notEqual(first.id,second.id);
 assert.match(first.proof,/^[a-f0-9]{64}$/);
 const digest=createHash('sha256').update('KAT:receipt:v1:'+first.proof).digest('hex');
 const id=first.id.replaceAll('-','');
 assert.equal(id,digest.slice(0,12)+'4'+digest.slice(13,16)+'8'+digest.slice(17,32));
 assert(!id.includes(first.proof));
});
test('guest account status needs no upstream request and never sets cookies',async()=>{
 const origin='https://khalidamintyres.com';
 const req=new Request(origin+'/.netlify/functions/customer',{method:'POST',headers:{origin,'X-Kat':'account','Content-Type':'application/json'},body:'{"action":"me"}'});
 const res=await handler(req,{cookies:{get:()=>undefined}});
 assert.equal(res.status,200);assert.deepEqual(await res.json(),{guest:true});
 assert(!res.headers.has('set-cookie'));assert.match(res.headers.get('cache-control'),/no-store/);
});
test('registration stays optional and is not opened on page entry',()=>{
 const order=readFileSync('src/components/WebsiteOrderRequest.astro','utf8');
 assert(order.indexOf('data-member-before')>order.indexOf('data-review'));
 assert(order.indexOf('data-member-before')<order.indexOf('</details>'));
 assert(order.indexOf('data-member-after')>order.indexOf('</form>'));
 assert(!order.includes('name="password"'));
 const dialog=readFileSync('src/components/CustomerAccess.astro','utf8');
 assert.match(dialog,/Continue as guest/);assert.doesNotMatch(dialog,/<dialog [^>]*\bopen\b/);
 assert.doesNotMatch(dialog,/data-ka-promos[^>]*checked/);
});
