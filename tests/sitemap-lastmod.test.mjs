import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogueLastmod, decorateSitemap } from '../scripts/sitemap-lastmod.mjs';
const date = '2026-12-24T05:30:12.000Z';
const origin='https://khalidamintyres.com';
const url = origin+'/products/new-tyre/';
const ar = origin+'/ar/products/new-tyre/';
const other = origin+'/tyres/size/';
const now=Date.parse('2026-12-31T00:00:00Z');
test('valid dated product records, not rebuild times, determine sitemap date',()=>{
  assert.equal(catalogueLastmod({created_at:'2026-12-20T08:12:00Z',updated_at:date},now),date);
  assert.equal(catalogueLastmod({created_at:'2026-12-20T08:12:00Z',updated_at:date},now+86400000),date);
  for (const row of [{},{created_at:'x',updated_at:date},{created_at:date,updated_at:'2026-12-20T00:00:00Z'},{created_at:date,updated_at:'2027-01-01T00:00:00Z'},{created_at:date,updated_at:'2026-12-29'}]) assert.equal(catalogueLastmod(row,now),undefined);
});
test('decorate only exact product URLs with evidence, preserve translations and other sitemap entries',()=>{
  const xml='<urlset><url><loc>'+url+'</loc><xhtml:link rel="alternate" href="'+ar+'"/></url><url><loc>'+ar+'</loc></url><url><loc>'+other+'</loc></url><url><loc>'+url+'?units=2</loc></url></urlset>';
  const dates=new Map([['/products/new-tyre/',date],['/ar/products/new-tyre/',date]]);
  const next=decorateSitemap(xml,dates);
  assert.equal((next.match(/<lastmod>/g)||[]).length,2);
  assert.ok(next.includes('<loc>'+url+'</loc><lastmod>'+date+'</lastmod>'));
  assert.ok(next.includes('<loc>'+ar+'</loc><lastmod>'+date+'</lastmod>'));
  assert.ok(next.includes('<loc>'+other+'</loc></url>'));
  assert.ok(next.includes('<loc>'+url+'?units=2</loc></url>'));
  assert.equal(decorateSitemap(next,dates),next);
});
