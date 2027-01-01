import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inlineHomeStyles } from '../scripts/inline-home-styles.mjs';
import * as comparison from '../src/utils/tyreComparison.ts';

test('the initial comparison bar reserves the same controls as the filtered list', () => {
  for (const ar of [true, false]) {
    for (const count of [2, 3, 4, 6]) {
      const controls = comparison.comparisonControls(count, ar);
      assert.equal(controls.showAll, count <= 3);
      assert.ok(controls.label.includes('(' + count + ')'));
      assert.equal(controls.guide, count <= 3
        ? ar ? 'أو حدد الإطارات أدناه' : 'Or select tyres below'
        : ar ? 'اختر إطارين أو ثلاثة للمقارنة.' : 'Select two or three tyres to compare.');
    }
  }
});

test('inline critical styles on both size routes only, retaining links for unsafe assets', async t => {
  const root = await mkdtemp(join(tmpdir(), 'kat-size-css-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const targets = ['tyres/size/275-60r20/', '/ar/tyres/size/215-55r17/', 'tyres/size/', '/ar/tyres/size'];
  const pages = [...targets, 'tyres/size/other/', 'products/example/', 'ar/tyres/size/275-60r20/detail/'];
  const link = name => '<link rel="stylesheet" href="/_astro/' + name + '.css">';
  const source = '<head>' + link('shared') + link('unsafe') + '</head><main data-size-page="275/60R20"></main>';
  await mkdir(join(root, '_astro'));
  await writeFile(join(root, '_astro/shared.css'), '.sizes{display:block}');
  await writeFile(join(root, '_astro/unsafe.css'), '.sizes{background:url(../relative.webp)}');
  for (const route of ['', 'ar', ...pages]) {
    const dir = join(root,route);
    await mkdir(dir, {recursive: true});
    await writeFile(join(dir,'index.html'), /size\/?$/.test(route) ? source.replace('275/60R20','directory') : source);
  }
  await inlineHomeStyles().hooks['astro:build:done']({
    dir: pathToFileURL(root), pages: pages.map(pathname => ({ pathname }))
  });
  for (const route of pages) {
    const output = await readFile(join(root,route,'index.html'),'utf8');
    const original = /size\/?$/.test(route) ? source.replace('275/60R20','directory') : source;
    assert.equal(output, targets.includes(route) ? original.replace(link('shared'), '<style>.sizes{display:block}</style>') : original, route);
  }
});
