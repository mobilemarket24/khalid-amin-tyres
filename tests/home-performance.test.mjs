import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { mobileHeroSources } from '../src/data/homeHero.ts';
import { inlineHomeStyles } from '../scripts/inline-home-styles.mjs';

test('one lightweight image per phone breakpoint, none for desktop', async () => {
  for (const width of [280, 288, 320, 375, 412, 540, 541, 600, 730, 731, 1024, 1280]) {
    const matching = mobileHeroSources.filter(({ media }) => {
      const [min, max] = media.match(/\d+/g).map(Number);
      return width >= min && width <= max;
    });
    assert.equal(matching.length, Number(width >= 288 && width <= 730), String(width));
  }
  for (const {src} of mobileHeroSources) {
    const file = await readFile(new URL('../public' + src, import.meta.url));
    assert.equal(file.toString('ascii', 4, 12), 'ftypavif');
    assert.ok(file.length < 50 * 1024);
  }
});

test('inline only safe local home CSS and preserve cascade, relative URLs and other pages', async t => {
  const root = await mkdtemp(join(tmpdir(), 'kat-home-'));
  t.after(() => rm(root, {recursive:true,force:true}));
  await Promise.all(['ar','tyres','_astro'].map(f => mkdir(join(root,f))));
  const link = name => '<link rel="stylesheet" href="/_astro/' + name + '.css">';
  const a = '.a{color:red}', b = '.b{background:url(/images/test.webp)}';
  const sheet = {a,b,relative:'.c{background:url(./test.webp)}',import:'@import "more.css";',large:'x'.repeat(165000)};
  for (const [name, css] of Object.entries(sheet)) await writeFile(join(root,'_astro',name+'.css'),css);
  const source = '<head>'+link('a')+link('relative')+link('b')+link('import')+link('large')+'</head><body data-home-dune></body>';
  for (const path of ['','ar','tyres']) await writeFile(join(root,path,'index.html'),source);
  await inlineHomeStyles().hooks['astro:build:done']({dir:pathToFileURL(root)});
  const expected = source.replace(link('a'),'<style>'+a+'</style>').replace(link('b'),'<style>'+b+'</style>');
  for (const path of ['','ar','tyres']) {
    assert.equal(await readFile(join(root,path,'index.html'),'utf8'),path==='tyres' ? source : expected);
  }
});
