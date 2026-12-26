import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import edge, {config,renderHome} from '../netlify/edge-functions/new-year-2027.js';
import {active, start, end, styles} from '../public/ny2027/campaign.js';
import {endsAt as offerEnd} from '../src/campaign/michelin.js';

const home = '<html lang="en" dir="ltr"><head><link rel="preload" href="/images/home-dune-mobile.avif"><title>Tyres</title></head><body>' +
  '<aside id="kat-michelin-band" hidden>Live offer</aside><main><section class="dune-hero" data-home-dune><h1 data-scope>Tyres</h1>' +
  '<button class="cta" data-quick-open>Quick quote</button></section><section class="finder"><div class="wrap finder-layout"><div><h2>Find tyres</h2><p>Compare</p></div>' +
  '<button id="tyres">Search</button></div></section><section id="offers">Sets</section></main></body></html>';

test('New Year covers exactly three UAE calendar days, both homepages only', () => {
  assert.equal(new Date(start).toISOString(), '2026-12-28T20:00:00.000Z');
  assert.equal(new Date(end).toISOString(), '2026-12-31T20:00:00.000Z');
  assert.equal(end-start,72*3600000);
  assert.deepEqual(config.path,['/','/ar/']);
  assert.deepEqual([start-1,start,offerEnd,end-1,end].map(active),[false,true,true,true,false]);
});

test('Normal pages have no seasonal art, preload, or styling outside the window', () => {
  assert.equal(renderHome(home,end,false),home);
  const before=renderHome(home,start-1,false);
  assert.equal(before.replace(/<script [^>]*id="ny27-clock"[^>]*><\/script>/,''),home);
  assert.equal(renderHome(home.replace('data-home-dune','other'), start, true),home.replace('data-home-dune','other'));
});

test('Both locales keep navigation, one quote, one headline and a separately expiring Michelin strip', () => {
  for (const ar of [true,false]) for (const now of [start,offerEnd-1,offerEnd,end-1]) {
    const html=renderHome(home,now,ar);
    assert.equal(html.includes('Live offer'),now < offerEnd);
    assert.equal(html.match(/<h1\b/g)?.length,1);
    assert.equal(html.match(/data-quick-open/g)?.length,1);
    assert.equal(html.includes('New Wheels.'),!ar);
    assert.equal(html.includes('رنقات يديدة'),ar);
    assert.ok(html.includes('href="'+(ar?'/ar':'')+'/mobile-tyre-fitting-sharjah/"'));
    assert.ok(html.includes('href="#offers"') && html.includes('href="#tyres"'));
    assert.ok(html.includes('id="ny27-saved"') && !html.includes('rel="preload"'));
    assert.equal(renderHome(html,now,ar),html);
    assert.match(html,/<title>Tyres<\/title>/);
  }
  assert.ok(renderHome(home.replace('id="offers"',''),start,true).includes('href="/ar/rims/"'));
});

test('Do not cache responses across midnight or intercept other pages',async t=>{
  const origin='https://khalidamintyres.com';
  const context={next:()=>new Response(home,{headers:{'Content-Type':'text/html; charset=utf-8',ETag:'original','X-Frame-Options':'SAMEORIGIN'}})};
  const mocked=t.mock.method(Date,'now',()=>start);
  for(const path of ['/','/ar/']) {
    const res=await edge(new Request(origin+path+'?utm_source=ig'),context);
    assert.equal(res.headers.get('cache-control'),'no-store');
    assert.equal(res.headers.get('etag'),null);
    assert.equal(res.headers.get('x-frame-options'),'SAMEORIGIN');
    assert.match(await res.text(),/id="kat-ny27"/);
  }
  assert.equal(await edge(new Request(origin+'/products/example/'),context),undefined);
  mocked.mock.mockImplementation(()=>end);
  assert.equal(await edge(new Request(origin+'/'),context),undefined);
});

test('The two banner image variants are local WebPs and campaign styles exist', async () => {
  for(const width of [1000,1920]){
    const image=await readFile(new URL('../public/ny2027/dubai-'+width+'.webp',import.meta.url));
    assert.equal(image.toString('ascii',8,12),'WEBP');
    assert.ok(image.byteLength<210*1024);
  }
  for(const file of styles)assert.ok((await readFile(new URL('../public'+file,import.meta.url))).length);
});
