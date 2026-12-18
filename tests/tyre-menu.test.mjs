import test from 'node:test';
import assert from 'node:assert/strict';
import { orderTyreBrands, normalizeBrand } from '../src/utils/tyreMenu.ts';
import slugs from '../src/data/tyreLogos.json' with { type: 'json' };
import { arabicBrandNames } from '../src/data/brandArabic.ts';
import sharp from 'sharp';

test('a unique sprite row and Arabic name per logo', async () => {
  const meta = await sharp('src/assets/tyre-menu.webp').metadata();
  assert.equal(new Set(slugs).size, slugs.length);
  assert.equal(meta.height * 3.2, meta.width * slugs.length);
  for (const slug of slugs) assert.ok(arabicBrandNames[slug]);
});
test('featured rows stay complete and links only come from listed brands', () => {
  const brands = slugs.map(slug => ({ slug, name:slug }));
  for (const mobile of [false, true]) {
    const {featured, other} = orderTyreBrands(brands, mobile);
    assert.equal(featured.length, mobile ? 12 : 10);
    assert.equal(featured[0].slug, 'michelin');
    assert.deepEqual([...featured,...other].map(b=>b.slug).sort(), slugs);
    assert.deepEqual(other, [...other].sort((a,b)=>a.name.localeCompare(b.name,'en')));
  }
  const fresh = {name:'New brand', slug:'new-brand'};
  assert.deepEqual(orderTyreBrands([fresh], false), {featured:[], other:[fresh]});
});
test('brand search tolerates Arabic, Persian and English spelling variations', () => {
  for (const [a,b] of [['B.F. Goodrich','bfgoodrich'],['BriDge-Stone','bridgestone'],
                        ['مِيـشلَان','میشلان'],['كومهو','کومهو'],['بي إف جودريتش','بي اف جودريتش']]) {
    assert.equal(normalizeBrand(a), normalizeBrand(b));
  }
});
