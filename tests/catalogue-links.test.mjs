import test from 'node:test';
import assert from 'node:assert/strict';
import {createTyreLinks} from '../src/utils/tyreLinks.ts';
import {sizePath} from '../src/utils/sizePages.ts';

const tyre = (slug, marking, rating) => ({
  slug, marking, rating, brandName:'Brand', model:'Example', load:rating.slice(0,-1),
  speed:rating.slice(-1), stock:{dubai:'set',sharjah:null},
});
const group = (size, items = [], indexable = true) => ({
  size, rim:Number(size.split('R')[1]), items, indexable,
});
const flatten = sections => sections.flatMap(s=>s.links);
const active = (...slugs) => new Map(slugs.map(s=>[s,0]));

for (const root of ['', '/ar']) {
  const lang = root || 'EN';
  const url = size => sizePath(!!root,size);
  const product = slug => root+'/products/'+slug+'/';

  test(lang+' size navigation is local, bounded and does not depend on import order', () => {
    const sizes = ['205/55R16','215/70R16','225/55R16','235/60R16','245/50R16','255/55R16','265/70R16'];
    const groups = [...sizes.map(s=>group(s)), group('225/60R16',[],false), group('225/55R17')];
    const nav = createTyreLinks(groups,new Map(),new Set());
    const reverse = createTyreLinks([...groups].reverse(),new Map(),new Set());
    const inbound = new Set();
    for (const size of sizes) {
      const sections = nav(url(size));
      assert.deepEqual(sections,reverse(url(size)));
      assert.ok(sections[0]?.note);
      const links=flatten(sections);
      assert.ok(links.length>0 && links.length<=4);
      assert.equal(new Set(links.map(l=>l.href)).size,links.length);
      for (const l of links) {
        assert.ok(sizes.includes(l.label) && l.label!==size);
        assert.equal(l.href,url(l.label));
        inbound.add(l.label);
      }
    }
    assert.equal(inbound.size,sizes.length);
    assert.deepEqual(nav(url('225/60R16')),[]);
    assert.deepEqual(nav(url('225/55R17')),[]);
  });

  test(lang+' marking examples follow the published catalogue without adding prices or kits', () => {
    const ex=tyre('example','215/55ZR17','98W');
    const rows=[ex,{...ex,slug:'kit',kit:{}},{...ex,slug:'excluded'}, {...ex,slug:'../unsafe'},
      {...ex,slug:'inactive'}, {...ex,slug:'gone',stock:{}}, {...ex,slug:'incomplete',load:''}];
    const dates=active(...rows.filter(p=>p.slug!=='inactive').map(p=>p.slug));
    const nav = createTyreLinks([group('215/55R17',rows)],dates,new Set());
    const links=flatten(nav(url(''),['excluded']));
    assert.deepEqual(links.map(l=>l.href),[product('example')]);
    assert.match(links[0].detail,/215\/55ZR17 98W/);
    assert.equal(links[0].price,undefined);
    assert.deepEqual(createTyreLinks([group('215/55R17',rows,false)],dates,new Set())(url('')),[]);
  });

  test(lang+' Porsche reference is informational and only shown with a published counterpart', () => {
    const cup='michelin-pilot-sport-cup-2-325-30zr21-108y-xl-n2';
    const nd='michelin-pilot-sport-4-s-325-30zr21-108y-xl-nd0';
    const refs=(ids,slugs)=>flatten(createTyreLinks([group('325/30R21',slugs.map(s=>tyre(s,'325/30ZR21','108Y')))],active(...ids),new Set())(url('325/30R21')));
    const result=refs([cup,nd],[cup]);
    assert.deepEqual(result.map(l=>l.href),[product(nd)]);
    assert.equal(result[0].price,undefined);
    assert.deepEqual(refs([cup],[cup]),[]);
    assert.deepEqual(refs([cup,nd],[cup,nd]),[]);
    assert.deepEqual(refs([cup,nd],[]),[]);
  });

  test(lang+' 24-inch design links skip same-model finishes, unpublished designs and duplicates', () => {
    const wheels = ['3617','3650','3650','3622','3622','3651'].map((model,i)=>({
      model,slug:'wheel-'+i,finish:'Black',finishAr:'أسود',
    }));
    const nav = createTyreLinks([],active('wheel-0','wheel-1','wheel-2','wheel-4'),new Set(),wheels);
    const links=flatten(nav(product('wheel-1')));
    assert.deepEqual(links.map(l=>l.href),[product('wheel-0'),product('wheel-4')]);
    assert.match(links[0].label,root?/أسود/:/Black/);
    assert.deepEqual(nav(product('wheel-5')),[]);
    assert.deepEqual(flatten(nav(product('wheel-1'),['wheel-0'])).map(l=>l.href),[product('wheel-4')]);
  });
}
