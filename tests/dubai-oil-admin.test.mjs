import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {oils} from '../src/data/dubaiOils.ts';
import {publication,readOilSnapshot,oilSlug,imageAllowed} from '../src/lib/oilCatalog.ts';

test('Seed keeps every current listing, existing URL and retail price; stock is not invented', () => {
  const file=readdirSync(new URL('../supabase/migrations/',import.meta.url)).find(f=>f.endsWith('_dubai_oil_catalog.sql'));
  const migration=readFileSync(new URL('../supabase/migrations/'+file,import.meta.url),'utf8');
  const entries=[...migration.matchAll(/^\('([^']+)','(\{[^\n]+?\})'::jsonb,'(\{[^\n]+?\})'::jsonb,(\d+)\)[,;]/gm)];
  assert.equal(entries.length,oils.length);
  for (const [i,[,slug,draft,published,order]] of entries.entries()) {
    const {slug:oldSlug,...old}=oils[i];
    assert.equal(slug,oldSlug);
    assert.equal(Number(order),i);
    assert.deepEqual(JSON.parse(draft.replaceAll("''","'")),{...old,quantity:null});
    assert.deepEqual(JSON.parse(published.replaceAll("''","'")),{...old,slug,stockState:'confirm'});
  }
});
test('A price edit keeps the old URL and separates private quantity from public stock status', () => {
  const {slug,...model}=oils[0];
  for(const [quantity,stockState] of [[null,'confirm'],[4,'in_stock'],[0,'out_of_stock']]) {
    const published=publication({...model,quantity,priceAED:165.55},slug);
    assert.equal(published.slug,slug);
    assert.equal(published.priceAED,165.55);
    assert.equal(published.stockState,stockState);
    assert.ok(!Object.hasOwn(published,'quantity'));
    assert.deepEqual(readOilSnapshot([{slug,published}]),[published]);
  }
});
test('Distinct bottle sizes receive distinct addresses; malformed catalogue rows are rejected', () => {
  const {slug,...model}=oils[0];
  const published=publication({...model,quantity:null},slug);
  assert.notEqual(oilSlug('EDGE','5W-40','A3/B4',1),oilSlug('EDGE','5W-40','A3/B4',4));
  assert.equal(oilSlug('EDGE','5W-40','A3/B4',4),'castrol-edge-5w-40-a3-b4-4l');
  assert.throws(()=>readOilSnapshot([{slug,published:{...published,priceAED:-5}}]));
  assert.throws(()=>readOilSnapshot([{slug,published:{...published,image:'https://not-the-store.example/item.webp'}}]));
  assert.throws(()=>readOilSnapshot([{slug:'other',published}]));
  assert.equal(imageAllowed.test('data:image/png;base64,test'),false);
  assert.deepEqual(readOilSnapshot([]),[]);
});
