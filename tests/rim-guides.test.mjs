import test from 'node:test';
import assert from 'node:assert/strict';
import { rimGuide, rimGuides } from '../src/data/rimGuides.ts';
test('Only reviewed vehicle guides can open an otherwise empty rim category',()=>{
  assert.deepEqual(rimGuides.map(g=>g.slug).sort(),['audi','bmw','chevrolet','hyundai','kia','lexus','mitsubishi','nissan','range-rover']);
  for(const slug of ['ford','porsche','honda','toyota','mercedes','infiniti','aeolus','gmc','toString']) assert.equal(rimGuide('rim',slug),undefined);
  for(const g of rimGuides) {
    assert.equal(rimGuide('tyre',g.slug),undefined);
    assert.equal(rimGuide('rim',g.slug),g);
  }
});
test('Each guide contains an identifiable model, bilingual advice and a named reference, without a price or stock claim',()=>{
  for(const g of rimGuides){
    assert.ok(g.model && g.source && g.specs.length);
    if(g.url)assert.match(g.url,/^https:\/\//);
    for(const [en,ar] of [g.question,g.answer,g.tip]){
      assert.ok(en.length>20 && ar.length>15);
      assert.match(ar,/[ء-ي]/);
      assert.doesNotMatch(en,/[ء-ي]|AED|in stock/i);
      assert.doesNotMatch(ar,/درهم|متوفر/);
    }
    for(const row of g.specs)if(row.tyre)assert.match(row.tyre,/^\d{3}\/\d{2}R\d{2}$/);
  }
  for(const lang of [0,1])assert.equal(new Set(rimGuides.map(g=>g.answer[lang])).size,rimGuides.length);
});
