import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const source=readFileSync(new URL('../src/components/QuickQuote.astro',import.meta.url),'utf8');

test('the quick quote dialog has no empty WhatsApp link before an enquiry',()=>{
  const markup=source.split('<script>')[0];
  assert.doesNotMatch(markup,/<a\b[^>]*data-follow/);
  assert.match(markup,/data-follow-slot/);
  assert.match(markup,/Continue on WhatsApp/);
  assert.match(markup,/متابعة عبر واتساب/);
});
test('the WhatsApp anchor is connected only with a destination and clears on edits',()=>{
  assert.match(source,/follow\.target\s*=\s*"_blank"/);
  assert.match(source,/follow\.rel\s*=\s*"noopener noreferrer"/);
  assert.match(source,/follow\.href\s*=\s*"https:\/\/wa.me\/"\s*\+\s*form\.dataset\[branch\]/);
  const attach=source.indexOf('slot.replaceChildren(follow)');
  assert.ok(attach>source.indexOf('follow.href=') && attach>source.indexOf('if(error)throw error;'));
  assert.match(source,/follow\.remove\(\);\s*follow\.removeAttribute\("href"\)/);
  assert.match(source,/form\.addEventListener\("input"[\s\S]+?clearFollow\(\)/);
});
