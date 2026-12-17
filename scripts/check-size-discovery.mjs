import { readFile, readdir, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const origin = 'https://khalidamintyres.com';

function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([a-z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)]
    .map(([,key,double,single]) => [key.toLowerCase(), double ?? single]));
}

export async function checkSizeDiscovery(dist, { requireCatalogue = false, expected = null } = {}) {
  const errors = [];
  const files = (await readdir(dist)).filter(name => /^sitemap-\d+\.xml$/.test(name));
  if (!files.length) throw new Error('Missing generated sitemap');
  const sitemap = new Set();
  for (const file of files) {
    for (const [,loc] of (await readFile(join(dist,file),'utf8')).matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const u = new URL(loc);
      if (u.origin === origin) sitemap.add(u.pathname);
    }
  }
  const page = path => readFile(join(dist,path.slice(1),'index.html'),'utf8');
  async function checkRoute(path, links) {
    const head = (await page(path)).split(/<\/head>/i)[0];
    const tags = [...head.matchAll(/<(?:meta|link)\b[^>]*>/gi)].map(([tag]) => attributes(tag));
    const noindex = tags.some(attr => attr.name === 'robots' && /(?:^|[\s,])noindex(?:$|[\s,])/i.test(attr.content ?? ''));
    if (expected && Object.hasOwn(expected.paths, path) && expected.paths[path] === noindex) {
      errors.push(path + ' has unexpected indexability for the published catalogue');
    }
    if (noindex) {
      if (sitemap.has(path)) errors.push(path + ' marked noindex but listed in sitemap');
      return false;
    }
    if (!sitemap.has(path)) errors.push(path + ' missing from sitemap');
    if (links && !links.has(path)) errors.push(path + ' missing direct link in the size directory');
    const canonicals = tags.filter(attr => attr.rel === 'canonical').map(attr => attr.href);
    if (canonicals.length !== 1 || canonicals[0] !== origin + path) errors.push(path + ' missing its own canonical URL');
    return true;
  }
  let checked = 0;
  let products = 0;
  const built = new Set();
  for (const prefix of ['', '/ar']) {
    const directory = prefix + '/tyres/size/';
    const directoryHTML = await page(directory);
    const links = new Set([...directoryHTML.matchAll(/<a\b[^>]*>/gi)].map(([tag]) => attributes(tag).href));
    const routes = (await readdir(join(dist,directory.slice(1)),{withFileTypes:true}))
      .filter(entry => entry.isDirectory() && /^\d{3}-\d{2}r\d{2}$/.test(entry.name));
    if (!sitemap.has(directory)) errors.push(directory + ' missing from sitemap');
    const builtSizes = new Set();
    for (const route of routes) {
      const path = directory + route.name + '/';
      builtSizes.add(path);
      built.add(path);
      if (await checkRoute(path, links)) checked++;
    }
    const productsDir = prefix + '/products/';
    const builtProducts = new Set();
    const entries = await readdir(join(dist,productsDir.slice(1)),{withFileTypes:true})
      .catch(err => { if (err.code === 'ENOENT') return []; throw err; });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const path = productsDir + entry.name + '/';
      builtProducts.add(path);
      built.add(path);
      if (await checkRoute(path)) products++;
    }
    for (const path of sitemap) {
      if ((path.startsWith(directory) && path !== directory && !builtSizes.has(path)) ||
          (path.startsWith(productsDir) && path !== productsDir && !builtProducts.has(path))) {
        errors.push(path + ' has no built page');
      }
    }
    for (const branch of ['dubai','sharjah']) {
      const path = prefix + '/tyres-' + branch + '/';
      const html = await page(path);
      const actual = [...html.matchAll(/<a\b[^>]*\bdata-branch-size\b[^>]*>/gi)]
        .map(([tag]) => attributes(tag).href);
      if (expected && JSON.stringify(actual) !== JSON.stringify(expected.links[path])) {
        errors.push(path + ' does not render the expected branch size links');
      }
      for (const href of actual) {
        if (!href?.startsWith(directory) || href === directory || !sitemap.has(href)) {
          errors.push(path + ' has an invalid size link: ' + href);
        }
      }
    }
  }
  if (expected) {
    for (const path of Object.keys(expected.paths)) {
      if (!built.has(path)) errors.push(path + ' expected from the catalogue but not built');
    }
  }
  if (requireCatalogue && (!checked || !products)) errors.push('No indexable tyre-size or product pages found');
  return {checked, products, errors};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const file = join('dist', 'admin', 'catalogue-build-contract.json');
  const expected = JSON.parse(await readFile(file, 'utf8'));
  await unlink(file);
  const {checked, products, errors} = await checkSizeDiscovery('dist', { expected, requireCatalogue: process.env.CONTEXT === 'production' });
  for (const error of errors) console.error(error);
  if (errors.length) process.exitCode = 1;
  else console.log(`SEO discovery check: ${checked} indexable tyre-size pages and ${products} product pages passed.`);
}
