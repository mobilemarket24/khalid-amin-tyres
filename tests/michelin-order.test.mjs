import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {startsAt,endsAt,campaign,path} from '../src/campaign/michelin.js';
import render from '../netlify/edge-functions/michelin.js';

const dir = new URL('../supabase/migrations/',import.meta.url);
const migration = readFileSync(new URL(readdirSync(dir).find(f=>f.endsWith('_michelin_set_checkout.sql')),dir),'utf8');

test('The Michelin four-tyre order matches the public price and Dubai offer clock',()=>{
  assert.deepEqual([...migration.matchAll(/timestamptz '([^']+)'/g)].map(m=>Date.parse(m[1])),[startsAt,endsAt]);
  assert.equal(endsAt-startsAt,240*3600000);
  assert.match(migration,/p_units is distinct from 4/);
  assert.match(migration,/total constant numeric\(12,2\) := 2799\.00/);
  assert.match(migration,/p_expected_total is distinct from total/);
  assert.match(migration,/placed_at>=ends_at/);
  assert.doesNotMatch(migration,/(?:update|delete from|insert into)\s+(?:public\.)?(?:products|product_branch_availability)\b/i);
  for(const ar of [true,false]){
    const {meta,body}=campaign(ar,startsAt);
    const product=JSON.parse(meta.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'].find(x=>x['@type']==='Product');
    const fils=Number(body.match(/data-total-fils="(\d+)"/)[1]);
    assert.equal(fils,279900);
    assert.equal(fils/4,69975);
    assert.equal(fils/100,Number(product.offers.price));
    assert.equal(product.offers.priceCurrency,'AED');
    assert.match(body,/href="#order"/);
  }
});

test('The Edge handler suppresses checkout outside the campaign',async t=>{
  const markup='<div id="kat-michelin-start" hidden></div>fallback<div id="kat-michelin-end" hidden></div><div id="kat-michelin-order-start" hidden></div><form data-test></form><div id="kat-michelin-order-end" hidden></div>';
  const next=()=>new Response(markup,{headers:{'Content-Type':'text/html'}});
  for(const instant of [startsAt-1,startsAt,endsAt-1,endsAt]){
    t.mock.method(Date,'now',()=>instant);
    for(const prefix of ['','/ar']){
      const page=await render(new Request('https://khalidamintyres.com'+prefix+path),{next});
      const html=await page.text();
      const active=instant>=startsAt&&instant<endsAt;
      assert.equal(page.headers.get('cache-control'),'no-store');
      assert.equal(html.includes('<form data-test>'),active);
      assert.equal(html.includes('data-michelin-buy'),active);
      assert.equal(html.includes('2,799'),active);
    }
    t.mock.restoreAll();
  }
});
