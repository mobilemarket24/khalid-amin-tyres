import test from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { branchDiscoverySizes } from '../src/utils/branchDiscoverySizes.mjs';
import { checkSizeDiscovery } from '../scripts/check-size-discovery.mjs';

test('Branch links only promote a complete priced set in the same branch', () => {
  const item = (stock, extra = {}) => ({ stock, each: 350, set: 1400, ...extra });
  const row = (size, item, indexable = true) => ({ size, items: [item], indexable });
  const groups = [
    row('225/40R19', item({dubai:'set',sharjah:'limited'})),
    row('215/55R17', item({sharjah:'set'})),
    row('235/40R19', item({sharjah:'set'}), false),
    row('275/60R20', item({sharjah:'set'}, {each:null})),
    row('275/50R20', item({sharjah:'set'}, {kit:{}})),
    row('245/45R18', item({sharjah:'set'})),
  ];
  assert.deepEqual(branchDiscoverySizes(groups,'sharjah'), ['215/55R17','245/45R18']);
  assert.deepEqual(branchDiscoverySizes(groups,'dubai'), ['225/40R19']);
});

test('Build audit detects missing discovery paths and respects intentional noindex', async t => {
  const out = await mkdtemp(join(tmpdir(),'kat-size-test-'));
  t.after(() => rm(out,{recursive:true,force:true}));
  const origin = 'https://khalidamintyres.com';
  const locs = [];
  const page = async (path, html) => {
    const dir = join(out,path.slice(1));
    await mkdir(dir,{recursive:true});
    await writeFile(join(dir,'index.html'), html);
  };
  for (const prefix of ['', '/ar']) {
    const root = prefix + '/tyres/size/';
    const p = root + '225-40r19/';
    const item = prefix + '/products/sample-tyre/';
    locs.push(root,p,item);
    await page(item,`<head><link rel="canonical" href="${origin+item}"></head>`);
    await page(root, `<a data-test href="${p}">225/40R19</a>`);
    await page(p,`<head><link rel="canonical" href="${origin+p}"><meta name="robots" content="index, follow"></head>`);
    await page(root+'235-40r19/',`<head><meta content="noindex,follow" name="robots"></head>`);
    for (const branch of ['sharjah','dubai']) {
      await page(prefix+'/tyres-'+branch+'/',`<a data-branch-size href="${p}">225/40R19</a>`);
    }
  }
  const file = join(out,'sitemap-0.xml');
  const writeMap = urls => writeFile(file,urls.map(path => `<url><loc>${origin+path}</loc></url>`).join(''));
  await writeMap(locs);
  assert.deepEqual(await checkSizeDiscovery(out,{requireCatalogue:true}),{checked:2,products:2,errors:[]});
  await page('/ar/products/sample-tyre/', '<a href="/ar/products/new-sku/?units=4#order">Order</a><a href="/ar/rims/?maker=GMC">Rims</a>');
  await writeMap([...locs, '/tyres/size/225-40r19/?compare=all']);
  const invalid = await checkSizeDiscovery(out);
  assert(invalid.errors.some(e=>e.includes('temporary catalogue query: /ar/products/new-sku/')));
  assert(invalid.errors.some(e=>e.includes('temporary catalogue query: /ar/rims/')));
  assert(invalid.errors.some(e=>e.includes('Temporary catalogue query in sitemap')));
  await page('/ar/products/sample-tyre/', '<head><link rel="canonical" href="https://khalidamintyres.com/ar/products/sample-tyre/"></head>');
  await writeMap(locs.filter(p => p !== '/ar/tyres/size/225-40r19/').concat('/tyres/size/235-40r19/'));
  await page('/tyres/size/', '<a href="/tyres/size/215-55r17/">other</a>');
  await page('/tyres/size/225-40r19/', '<head><link rel="canonical" href="https://khalidamintyres.com/"></head>');
  const {errors} = await checkSizeDiscovery(out);
  for (const pattern of [/noindex but listed/,/missing from sitemap/,/missing direct link/,/invalid size link/,/missing its own canonical/]) {
    assert(errors.some(x => pattern.test(x)),pattern.toString());
  }
});

test('A missing language, all products, or a missing branch block cannot pass when expected', async t => {
  const out = await mkdtemp(join(tmpdir(),'kat-expected-test-'));
  t.after(() => rm(out,{recursive:true,force:true}));
  const roots = ['/tyres/size/', '/ar/tyres/size/'];
  const size = roots[0]+'225-40r19/';
  const expected = {paths:{
    [size]: true, [roots[1]+'225-40r19/']: true,
    '/products/catalogue-tyre/': true, '/ar/products/catalogue-tyre/': true,
  },links:{
    '/tyres-dubai/': [], '/ar/tyres-dubai/': [],
    '/tyres-sharjah/': [size], '/ar/tyres-sharjah/': [],
  }};
  for (const path of [...roots,size,...Object.keys(expected.links)]) {
    const dir = join(out,path.slice(1));
    await mkdir(dir,{recursive:true});
    await writeFile(join(dir,'index.html'), `<head><link rel="canonical" href="https://khalidamintyres.com${path}"></head><a href="${size}">Tyre</a>`);
  }
  await writeFile(join(out,'sitemap-0.xml'), [...roots,size].map(path=>`<url><loc>https://khalidamintyres.com${path}</loc></url>`).join(''));
  const {errors} = await checkSizeDiscovery(out,{expected,requireCatalogue:true});
  for (const path of [roots[1]+'225-40r19/', '/products/catalogue-tyre/', '/ar/products/catalogue-tyre/', '/tyres-sharjah/']) {
    assert(errors.some(error=>error.startsWith(path+' ')),path);
  }
  assert(!errors.some(error=>error.startsWith('/ar/tyres-sharjah/ ')),'genuinely empty branch is allowed');
});
