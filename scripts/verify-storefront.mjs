// Read-only verification of the static output. Optionally compare two builds made
// from the same catalogue snapshot before approving a template-only release.
import {readFile, readdir} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const origin = 'https://khalidamintyres.com';
const attr = (html, key) => html.match(new RegExp('(?:^|\\s)'+key+'="([^"]*)"','i'))?.[1];
const tags = (html, tag) => html.match(new RegExp('<'+tag+'\\b[^>]*>', 'gi')) || [];
async function scan(root) {
  const inventory = new Map();
  for (const entry of await readdir(root,{recursive:true})) {
    const file = entry.replaceAll('\\','/');
    if (file !== 'index.html' && !file.endsWith('/index.html') || file.startsWith('admin/')) continue;
    const path = '/'+file.slice(0,-10);
    const html = await readFile(join(root,file),'utf8');
    const head = html.split('</head>')[0];
    const links = tags(head,'link');
    const robots = attr(tags(head,'meta').find(m=>attr(m,'name')==='robots')||'', 'content');
    const canonical = links.filter(l=>attr(l,'rel')==='canonical').map(l=>attr(l,'href'));
    const alternates = links.filter(l=>attr(l,'hreflang')).map(l=>[attr(l,'hreflang'),attr(l,'href')]).sort();
    const json = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
      .flatMap(([,s])=>{const item=JSON.parse(s);return item['@graph'] || [item]});
    const product = json.find(n=>n['@type']==='Product');
    const offer = product?.offers;
    const guard=JSON.stringify([robots,canonical,alternates,offer?.price,offer?.priceCurrency,offer?.availability,/<section\b[^>]*\sdata-website-order(?:[\s=>])/.test(html)]);
    inventory.set(path,{guard,html,robots,canonical,alternates,json,product});
  }
  const map = new Set();
  for (const name of (await readdir(root)).filter(s=>/^sitemap-\d+\.xml$/.test(s))) {
    const xml=await readFile(join(root,name),'utf8');
    for(const [,url] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) map.add(url);
  }
  return {inventory,map};
}
// Opt in once when comparing the reviewed bilingual guides with the pre-guide
// build. Only the specific noindex -> index transition can change.
const makes = ['audi','bmw','chevrolet','hyundai','kia','lexus','mitsubishi','nissan','range-rover'];
export async function verifyStorefront(root,baseline,compareGuideLaunch=false,compareSupportLaunch=false) {
  const {inventory,map}=await scan(root);
  const old=baseline ? await scan(baseline) : null;
  const errors=[];
  const issue=(path,detail)=>errors.push(path+' '+detail);
  if(!map.size) throw Error('Empty storefront sitemap');
  for(const url of map) if(!url.startsWith(origin+'/')||!inventory.has(url.slice(origin.length)))issue(url,'unbuilt URL');
  for(const slug of makes) for(const prefix of ['', '/ar']) {
    const path=prefix+'/rims/'+slug+'/';
    const guide=inventory.get(path)?.html;
    if(!map.has(origin+path)||!guide?.includes('data-rim-guide="'+slug+'"'))issue(path,'missing indexed fitment guide');
    for(const section of ['/rims/','/rims-dubai/','/rims-sharjah/']) {
      const listing=inventory.get(prefix+section)?.html;
      if(!listing?.includes('href="'+path+'"'))issue(prefix+section,'missing link to '+path);
    }
  }
  if(old) {
    for(const url of old.map) if(!map.has(url))issue(url,'lost sitemap entry');
    for(const path of old.inventory.keys()) if(!inventory.has(path))issue(path,'removed page');
  }
  for(const [path,{guard,html,robots,canonical,alternates,json,product}] of inventory) {
    const url=origin+path, ar=path.startsWith('/ar/'), en=ar?path.slice(3):path;
    const prior = old?.inventory.get(path);
    const eligible = compareGuideLaunch && prior?.robots==='noindex, follow' &&
      robots==='index, follow' && makes.some(make=>en==='/rims/'+make+'/');
    const expected = eligible ? JSON.stringify([robots,...JSON.parse(prior.guard).slice(1)]) : prior?.guard;
    // Only newly introduced bilingual information pages can be added in this comparison.
    // Every prior URL, including any pre-existing support page, keeps the full guard.
    const support = compareSupportLaunch && !prior && ['/contact/','/about/','/privacy/'].includes(en)
      && map.has(url) && !product && !JSON.parse(guard).at(-1);
    if(old && !support && guard!==expected)issue(path,'changed index, commercial data or order entry');
    if(!robots||map.has(url)===/noindex/i.test(robots))issue(path,'robots / sitemap mismatch');
    if(!html.includes('href="#kat-content"')||!html.includes('id="kat-content"')) issue(path,'keyboard shortcut');
    if(!map.has(url))continue;
    if(tags(html,'h1').length!==1||tags(html,'main').length!==1)issue(path,'main heading');
    if(canonical.length!==1||canonical[0]!==url)issue(path,'canonical');
    const locales={'en-AE':origin+en,'ar-AE':origin+'/ar'+en,'x-default':origin+en};
    if(alternates.length!==3||Object.entries(locales).some(([k,v])=>new Map(alternates).get(k)!==v||!map.has(v)))issue(path,'unpaired locales');
    const page=json.find(n=>n['@id']===url+'#webpage' && n['@type']==='WebPage');
    if(!page || page.publisher?.['@id']!==origin+'/#organization')issue(path,'publisher');
    if(!html.includes('data-enquiry-page="'+url+'"'))issue(path,'incorrect enquiry address');
    for(const city of ['dubai','sharjah']){
      const branch=json.find(n=>n['@id']===origin+'/#'+city+'-branch');
      if(!branch?.telephone||!html.includes('tel:'+branch.telephone)||!branch.hasMap)issue(path,'contact '+city);
    }
    if(en.startsWith('/products/')){
      const quoteOnly=attr(tags(html,'main')[0]||'','data-quote-only')==='true';
      if(quoteOnly) {
        if(product||page?.mainEntity||json.some(n=>n['@type']==='ProductGroup')||html.includes('data-catalog-price'))
          issue(path,'quote-only page advertises a product or price');
      } else {
        if(!product?.['@id']||product['@id']!==page?.mainEntity?.['@id']||product.url!==url)issue(path,'disconnected product');
        if(!html.includes('data-catalog-price')||!product?.name||!product?.offers)
          issue(path,'missing product name, displayed price or offer');
      }
      if(!html.includes('data-price-answer'))issue(path,'missing price basis');
      if(!ar&&json.find(n=>n['@type']==='FAQPage')?.mainEntity.some(q=>/[\u0600-\u06ff]/.test(q.name)))issue(path,'wrong FAQ language');
    }
    if(/^\/tyres\/size\/\d/.test(en)&&!html.includes('data-branch-comparison')) issue(path,'missing set guidance');
  }
  if(errors.length)throw Error(errors.length+' validation errors\n'+errors.slice(0,10).join('\n'));
  return {public:inventory.size,indexable:map.size,excluded:inventory.size-map.size,compared:!!old};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href)
  console.log(await verifyStorefront(process.argv[2]||'dist',process.argv[3],process.argv[4]==='--compare-guide-launch',process.argv[4]==='--compare-support-launch'));
