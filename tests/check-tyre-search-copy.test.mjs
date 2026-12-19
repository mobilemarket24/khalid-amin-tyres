import test from 'node:test';
import assert from 'node:assert/strict';
import { createTyreSearchCheck } from '../scripts/check-tyre-search-copy.mjs';

const url = '/products/testing/';
function page({ title = 'Example H/T 265/60R18', unit = 'single', price = 1234.5,
  copy = 'AED 1,234.50 per tyre in Dubai & Sharjah.', schema = copy, currency = 'AED' } = {}) {
  const product = { '@type': 'Product', description: schema,
    offers: price === null ? undefined : { priceCurrency: currency, price } };
  const content = copy.replaceAll('&', '&amp;').replaceAll('"', '&#x22;');
  return '<head><title>' + title + '</title><meta property="og:description" content="OG">' +
    '<meta content="' + content + '" name="description"/><script type="application/ld+json">' +
    '{"@graph":[{"@type":"WebPage"}]}</script></head><main data-tyre-search="' + unit + '">' +
    '<svg><title>Arrow</title></svg><script type="application/ld+json">' + JSON.stringify(product) +
    '</script></main>';
}

function check(opts, path = url) {
  const errors = [];
  createTyreSearchCheck()(path, page(opts), errors);
  return errors.join('\n');
}

test('handles entity encoding, Arabic direction marks, production year and fractional prices', () => {
  assert.equal(check({ copy: 'A "2026" H/T & XL, AED 1,234.5 per tyre.' }), '');
  assert.equal(check({ copy: 'إنتاج 2026 بسعر ⁦1,234.50⁩ درهم للإطار.' }, '/ar' + url), '');
  assert.equal(check({ price: null, copy: 'Ask the branch for a price.' }), '');
  assert.equal(check({ unit: 'kit', price: 2590, copy: 'AED 2,590 per set.' }), '');
});

test('catches mismatched prices, currency, unit and hidden prices in both languages', () => {
  assert.match(check({ price: 123 }), /price does not match/);
  assert.match(check({ currency: 'USD' }), /price does not match/);
  assert.match(check({ unit: 'kit', price: 2590, copy: 'AED 10,360 per set.' }), /price does not match/);
  assert.match(check({ unit: 'kit' }), /incorrect tyre sale unit/);
  assert.match(check({ price: null }), /without a public offer/);
  assert.match(check({ price: null, copy: 'سعر الإطار 420 درهم' }, '/ar' + url), /without a public offer/);
  assert.match(check({ title: '2026 tyre | AED 390' }), /price does not match/);
  assert.match(check({ schema: 'stale text' }), /descriptions disagree/);
});

test('checks only marked product pages and rejects duplicate titles within a locale', () => {
  const run = createTyreSearchCheck();
  const errors = [];
  run('/tyres/example/', page({ price: null }), errors);
  run('/products/rim/', page({ price: null }).replace('data-tyre-search', 'data-rim'), errors);
  run(url, page(), errors);
  run('/ar' + url, page({ copy: 'السعر 1,234.50 درهم' }), errors);
  assert.deepEqual(errors, []);
  run('/products/another/', page(), errors);
  assert.match(errors[0], /duplicate tyre title/);
  run('/products/missing/', page({ title: '' }), errors);
  assert.match(errors[1], /one nonempty tyre title/);
});
