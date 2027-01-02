import test from 'node:test';
import assert from 'node:assert/strict';
import { campaign, startsAt, endsAt } from '../src/campaign/michelin.js';

for (const ar of [false, true]) {
  const lang = ar ? 'ar' : 'en';
  test(lang + ': the Michelin enquiry page has no expired or incomplete Product', () => {
    for (const time of [undefined, startsAt - 1, endsAt, endsAt + 86400000]) {
      const graph = graphAt(ar, time);
      const page = graph.find(n => n['@type'] === 'WebPage');
      assert.equal(page.inLanguage, lang + '-AE');
      assert.ok(page.name && page.description);
      assert.ok(graph.some(n => n['@id'] === page.publisher['@id']));
      assert.equal(page.mainEntity, undefined);
      assert.equal(graph.some(n => n['@type'] === 'Product'), false);
      assert.doesNotMatch(JSON.stringify(graph), /#set|"offers"|"aggregateRating"|"review"/);
    }
  });
  test(lang + ': the active campaign keeps its one linked, valid Product offer', () => {
    for (const time of [startsAt, endsAt - 1]) {
      const graph = graphAt(ar, time);
      const page = graph.find(n => n['@type'] === 'WebPage');
      const products = graph.filter(n => n['@type'] === 'Product');
      assert.equal(products.length, 1);
      const [product] = products;
      assert.equal(page.mainEntity['@id'], product['@id']);
      assert.ok(product.name && product.image.length && product.description);
      assert.equal(product.offers.url, page.url);
      assert.equal(product.offers.priceCurrency, 'AED');
      assert.ok(Number(product.offers.price) > 0);
      assert.equal(Date.parse(product.offers.validThrough), endsAt - 1);
    }
  });
}

function graphAt(ar, time) {
  const { meta } = campaign(ar, time);
  return JSON.parse(meta.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
}
