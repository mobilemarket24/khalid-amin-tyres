import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productPriceFields, storedPrice } from '../src/lib/pricing/productPrice.ts';

test('Editor selects the checkout price and leaves unrelated edits alone', () => {
  for (const [price, price_aed, expected] of [
    [375,315,375], [null,800,800], [225,null,225], [0,100,0], [null,null,null],
  ]) {
    const product = {price, price_aed, price_visible:false};
    assert.equal(storedPrice(product),expected);
    assert.deepEqual(productPriceFields(String(expected ?? ''),product),{});
  }
});
test('New and changed amounts stay in native units and clearing removes the fallback', () => {
  for (const amount of [0, 475, 5950, 237.55, 99999999.99]) {
    const both = {price:amount, price_aed:amount};
    assert.deepEqual(productPriceFields(String(amount)),both);
    assert.deepEqual(productPriceFields(String(amount),{price:315, price_aed:315}),both);
  }
  assert.deepEqual(productPriceFields('',{price:null,price_aed:800}),{price:null,price_aed:null});
  assert.deepEqual(productPriceFields(''),{price:null,price_aed:null});
  for (const raw of ['-1','1.001','NaN','Infinity','100000000']) assert.throws(()=> productPriceFields(raw));
});
