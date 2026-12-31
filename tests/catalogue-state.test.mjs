import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogueHref, readCatalogueUrl, hasCatalogueQuery } from '../src/utils/catalogueState.mjs';
import legacySelection, { config } from '../netlify/edge-functions/catalogue-query.js';

const origin = 'https://khalidamintyres.com';
const cases = [
  ['/products/future-sku/', 'branch=dubai&units=2', 'order'],
  ['/products/future-sku/', 'branch=sharjah', 'vehicle-check'],
  ['/products/rim-24/', 'branch=dubai&units=4', 'on-car'],
  ['/tyres/size/225-40r19/', 'compare=all&branch=dubai', ''],
  ['/tyres/size/315-30r22/', 'pick=a%2Cb%2Cc', ''],
  ['/rims/', 'maker=GMC&diameter=17&branch=dubai', 'rim-catalog'],
  ['/rims-dubai/', 'finish=Black+%26+Silver&pcd=6x139.7', 'rim-catalog'],
  ['/rims-sharjah/', 'diameter=20', 'rim-catalog'],
  ['/tyres-by-vehicle/', 'vehicle=city&year=2026', ''],
];
for (const lang of ['', '/ar']) {
  for (const [path, choices, anchor] of cases) {
    test('Preserve existing bookmarks and omit selections from requests ' + lang + path + choices, async () => {
      const base = lang + path;
      const old = base + '?' + choices + '&utm_source=ad' + (anchor ? '#' + anchor : '');
      const href = catalogueHref(old);
      assert.equal(catalogueHref(href), href);
      const clean = new URL(href, origin);
      assert.equal(clean.pathname, base);
      assert.equal(clean.search, '?utm_source=ad');
      assert.equal(hasCatalogueQuery(clean), false);
      const decoded = readCatalogueUrl(href);
      assert.deepEqual(Object.fromEntries(decoded.searchParams), Object.fromEntries(new URL(old, origin).searchParams));
      assert.equal(decoded.hash, anchor ? '#' + anchor : '');
      assert.ok(config.path.some(p=>p.endsWith('/*') ? base.startsWith(p.slice(0,-1)) : base === p));
      for (const method of ['GET', 'HEAD']) {
        const request = new Request(origin + old, {method});
        const body = method === 'GET' ? '<main>Catalogue</main>' : null;
        const next = () => new Response(body, {headers:{'Content-Type':'text/html; charset=utf-8', 'X-Frame-Options':'SAMEORIGIN'}});
        const result = await legacySelection(request, {next});
        assert.equal(result.status, 200);
        assert.equal(result.headers.get('x-robots-tag'), 'noindex, follow');
        assert.equal(result.headers.get('x-frame-options'), 'SAMEORIGIN');
        assert.match(result.headers.get('cache-control'), /no-store/);
        assert.equal(await result.text(), body ?? '');
        assert.equal(await legacySelection(new Request(clean, {method}), {}), undefined);
        assert.equal(await legacySelection(new Request(origin + base, {method}), {}), undefined);
      }
    });
  }
}

test('Do not apply catalogue policy to unrelated routes, advertising, or product variants', async () => {
  for (const path of [
    '/ar/products/new/?gclid=X&oppref=1&utm_source=google', '/products/sku/?color=red',
    '/tyres/size/275-60r20/?year=2026', '/rims/24-inch/?diameter=24', '/rims/gmc/?maker=GMC',
    '/tyre-results/?size=285%2F70R17&brand=tyre', '/ar/offers/test/?branch=dubai#order',
    '/api/payment?branch=dubai', '/admin/?units=4', '/tyres-dubai/?branch=dubai',
  ]) {
    assert.equal(catalogueHref(path), path);
    assert.equal(await legacySelection(new Request(origin + path), {}), undefined);
  }
});

test('Preserve status, redirects and non-HTML responses, and bypass POST requests', async () => {
  const url = origin + '/products/old/?units=4';
  assert.equal(await legacySelection(new Request(url, {method:'POST'}), {}), undefined);
  for (const response of [Response.redirect(origin+'/products/new/',301), new Response(null,{status:404}), Response.json({})]) {
    assert.equal(await legacySelection(new Request(url), {next:()=>response}), response);
    assert.equal(response.headers.has('x-robots-tag'), false);
  }
});

test('Updating and clearing choices keeps the anchor and unrelated query, even for escaped values', () => {
  const rim = '/ar/rims/?utm_content=summer#rim-catalog';
  const selected = catalogueHref(rim, {maker:'رينج & Rover', branch:'dubai'});
  const changed = catalogueHref(selected, {branch:'sharjah'});
  const url = readCatalogueUrl(changed);
  assert.equal(url.searchParams.get('maker'), 'رينج & Rover');
  assert.equal(url.searchParams.get('branch'), 'sharjah');
  assert.equal(catalogueHref(changed, {branch:null, maker:null}), rim);
  assert.equal(catalogueHref('/products/x/#options;units=4', {units:null}), '/products/x/');
});
