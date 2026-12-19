import test from 'node:test';
import assert from 'node:assert/strict';
import { sizeGroup } from '../src/utils/sizePages.ts';
import { createTyreLinks } from '../src/utils/tyreLinks.ts';

const size = '275/60R20';
const brands = new Set(['alpha', 'beta']);
const tyre = (slug, brandSlug, city, extra = {}) => ({
  slug, brandSlug, brandName: brandSlug.toUpperCase(), model: slug,
  title: `${brandSlug} ${slug} ${size} 115H`, load: '115', speed: 'H',
  priceVisible: true, price: 500, year: 2026,
  stock: { sharjah: null, dubai: null, [city]: 'set' }, ...extra,
});
const first = tyre('base', 'alpha', 'dubai');
const latest = tyre('spring', 'beta', 'sharjah', { price: 610 });
const dates = new Map([[first.slug, Date.UTC(2026, 6, 10)], [latest.slug, Date.UTC(2026, 6, 11)]]);
function group(items, key = size) {
  return sizeGroup(key, items, new Map(items.map(p => [p.slug, {
    slug: p.slug, size_display: key,
    product_branch_availability: Object.entries(p.stock).map(([branch_id, stock]) =>
      ({ branch_id, availability_status: stock ? 'in_stock' : 'out_of_stock', quantity: stock ? 4 : 0 })),
  }])));
}

function links(resolve, path, excluded = []) {
  const sections = resolve(path, excluded);
  const ar = path.startsWith('/ar/');
  const urls = sections.flatMap(({ title, links }) => {
    assert.ok(title.trim() && links.length);
    if (ar) assert.match(title, /[\u0600-\u06ff]/);
    return links.map(({ href, label }) => {
      assert.ok(label.trim());
      assert.equal(href.startsWith('/ar/'), ar, href);
      assert.notEqual(href, path);
      return href;
    });
  });
  assert.equal(new Set(urls).size, urls.length);
  return urls;
}

for (const root of ['', '/ar']) {
  const products = (resolve, path, excluded) =>
    links(resolve, root + path, excluded).filter(href => href.startsWith(root + '/products/'));
  const product = slug => root + '/products/' + slug + '/';

  test(`new and removed listings follow catalogue dates and branch stock in ${root || 'EN'}`, () => {
    const before = createTyreLinks([group([first])], dates, brands);
    const after = createTyreLinks([group([first, latest])], dates, brands);
    const removed = createTyreLinks([group([latest])], dates, brands);
    assert.ok(!products(before, '/').includes(product(latest.slug)));
    assert.equal(products(after, '/')[0], product(latest.slug));
    assert.deepEqual(products(after, '/tyres-sharjah/'), [product(latest.slug)]);
    assert.deepEqual(products(after, '/tyres-dubai/'), [product(first.slug)]);
    assert.deepEqual(products(after, '/', [latest.slug]), [product(first.slug)]);
    assert.ok(!products(removed, '/').includes(product(first.slug)));
  });

  test(`same-size peers share a branch and exclude self, kits and unrelated sizes in ${root || 'EN'}`, () => {
    const kit = tyre('mixed-set', 'alpha', 'dubai', {
      kit: { slug: 'mixed-set', total: 2000, axles: [{ size }, { size: '285/60R20' }] },
    });
    const other = tyre('winter', 'alpha', 'dubai', { title: 'Alpha Winter 285/60R20 115H' });
    const peer = tyre('summit', 'beta', 'dubai');
    const resolve = createTyreLinks([group([first, latest, kit, peer]), group([other], '285/60R20')], dates, brands);
    const path = '/products/' + first.slug + '/';
    assert.deepEqual(products(resolve, path), [product(peer.slug)]);
    assert.deepEqual(products(resolve, path, [peer.slug]), []);
    assert.deepEqual(products(resolve, '/products/' + kit.slug + '/'), []);
  });

  test(`only the same brand and model can supply other sizes when peers are absent in ${root || 'EN'}`, () => {
    const sibling = tyre('base-wide', 'alpha', 'dubai', { model: first.model, title: 'Alpha Base 285/60R20 115H' });
    const unrelated = { ...sibling, slug: 'beta-wide', brandSlug: 'beta', brandName: 'BETA' };
    const resolve = createTyreLinks([group([first]), group([sibling, unrelated], '285/60R20')], dates, brands);
    assert.deepEqual(products(resolve, '/products/' + first.slug + '/'), [product(sibling.slug)]);
    assert.deepEqual(links(resolve, root + '/wheel-balancing-sharjah/'), []);
    assert.ok(links(resolve, root + '/wheel-balancing-dubai/').includes(root + '/tyres/size/285-60r20/'));
  });

  test(`size pages link once to each published brand in ${root || 'EN'}`, () => {
    const groups = [group([first, latest, tyre('second', 'alpha', 'dubai')])];
    const path = root + '/tyres/size/275-60r20/';
    const active = links(createTyreLinks(groups, dates, brands), path);
    const restricted = links(createTyreLinks(groups, dates, new Set(['alpha'])), path);
    for (const brand of brands) assert.ok(active.includes(root + '/tyres/' + brand + '/'));
    assert.ok(restricted.includes(root + '/tyres/alpha/'));
    assert.ok(!restricted.includes(root + '/tyres/beta/'));
  });
}

test('empty inventory does not generate product links', () => {
  const resolve = createTyreLinks([], new Map(), new Set());
  for (const path of ['/', '/ar/', '/tyres-dubai/', '/ar/tyres-sharjah/', '/products/removed/']) {
    assert.ok(links(resolve, path).every(href => !href.includes('/products/')));
  }
});
