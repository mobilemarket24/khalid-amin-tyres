import { createTyreSearchCheck } from './check-tyre-search-copy.mjs';
import { readFile, readdir, unlink } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const origin = 'https://khalidamintyres.com';

function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/\s+([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g)]
    .map(([,key,double,single,bare]) => [key.toLowerCase(), double ?? single ?? bare ?? '']));
}

// Only the new navigation is subject to these rules. Order links and search
// controls elsewhere on the page intentionally use parameters.
function tyreLinks(path, html, errors) {
  const found = new Set();
  if (!/data-tyre-link/i.test(html)) return found;
  const markup = html.replace(/<!--[\s\S]*?-->|<(script|style|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const stack = [];
  const tags = /<(\/?)([a-z][\w:-]*)\b(?:[^<>"']|"[^"]*"|'[^']*')*>/gi;
  for (const [tag, closing, name] of markup.matchAll(tags)) {
    const el = name.toLowerCase();
    if (closing) {
      const index = stack.findLastIndex(node => node.el === el);
      if (index >= 0) stack.length = index;
      continue;
    }
    if (/^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/.test(el)) continue;
    const parent = stack.at(-1);
    const attr = /data-tyre-link|hidden|inert|invisible|sr-only|opacity-0|\sstyle\s*=/i.test(tag) ? attributes(tag) : {};
    const nav = parent?.nav || (el === 'nav' && Object.hasOwn(attr, 'data-tyre-links'));
    const hidden = parent?.hidden || el === 'template' || Object.hasOwn(attr, 'hidden') ||
      Object.hasOwn(attr, 'inert') || attr['aria-hidden'] === 'true' ||
      /(?:^|\s)(?:hidden|invisible|sr-only|opacity-0)(?:\s|$)/.test(attr.class ?? '') ||
      /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:\.0+)?)\s*(?:!important\s*)?(?:;|$)/i.test(attr.style ?? '');
    if (!tag.endsWith('/>')) stack.push({el, nav, hidden});
    if (el !== 'a' || !Object.hasOwn(attr, 'data-tyre-link')) continue;
    const href = attr.href ?? '';
    if (!nav || hidden || /\bnofollow\b/i.test(attr.rel ?? '')) errors.push(path + ' has an inaccessible tyre link: ' + href);
    if (!href.startsWith('/') || !href.endsWith('/') || /[?#\\\s]|\/\//.test(href) ||
        href.startsWith('/ar/') !== path.startsWith('/ar/') || href === path || found.has(href)) {
      errors.push(path + ' has an invalid or duplicate tyre link: ' + href);
      continue;
    }
    found.add(href);
  }
  return found;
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
  const pages = new Map();
  const outgoing = new Map();
  const checkTyre = createTyreSearchCheck();
  async function page(path) {
    const html = await readFile(join(dist,path.slice(1),'index.html'),'utf8');
    const head = html.split(/<\/head>/i, 1)[0];
    const tags = [...head.matchAll(/<(?:meta|link)\b[^>]*>/gi)].map(([tag]) => attributes(tag));
    const noindex = tags.some(attr => /^(robots|googlebot)$/i.test(attr.name ?? '') && /(?:^|[\s,])(?:noindex|none)(?:$|[\s,])/i.test(attr.content ?? ''));
    const canonicals = tags.filter(attr => attr.rel === 'canonical').map(attr => attr.href);
    pages.set(path, {noindex, canonicals});
    const tyreUnit = expected?.tyrePages?.[path];
    if (tyreUnit && !html.includes('data-tyre-search="' + tyreUnit + '"')) {
      errors.push(path + ' missing automatic tyre search text or incorrect unit');
    }
    checkTyre(path, html, errors);
    if (expected?.listings?.[path]) {
      const direct = new Set([...html.matchAll(/<a\b[^>]*>/gi)].map(([tag]) => attributes(tag).href));
      for (const href of new Set(expected.listings[path])) {
        if (!direct.has(href)) errors.push(path + ' missing catalogue link to ' + href);
      }
    }
    const targets = tyreLinks(path, html, errors);
    if (targets.size) outgoing.set(path, targets);
    return html;
  }
  async function checkRoute(path, links) {
    await page(path);
    const {noindex, canonicals} = pages.get(path);
    if (expected && Object.hasOwn(expected.paths, path) && expected.paths[path] === noindex) {
      errors.push(path + ' has unexpected indexability for the published catalogue');
    }
    if (noindex) {
      if (sitemap.has(path)) errors.push(path + ' marked noindex but listed in sitemap');
      return false;
    }
    if (!sitemap.has(path)) errors.push(path + ' missing from sitemap');
    if (links && !links.has(path)) errors.push(path + ' missing direct link in the size directory');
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
      .filter(entry => entry.isDirectory() && /^\d{3}-\d{2,3}r\d{2}$/.test(entry.name));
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
  // Scan other generated routes (home, brand, service, etc.) once, without
  // trusting hrefs as file paths or making requests to the live site.
  for (const entry of await readdir(dist, {recursive:true})) {
    const file = entry.split(sep).join('/');
    if (file !== 'index.html' && !file.endsWith('/index.html')) continue;
    const path = '/' + file.slice(0, -'index.html'.length);
    if (!pages.has(path)) await page(path);
  }
  for (const [path, targets] of outgoing) {
    for (const href of targets) {
      const target = pages.get(href);
      if (!target || !sitemap.has(href) || target.noindex || target.canonicals.length !== 1 || target.canonicals[0] !== origin + href) {
        errors.push(path + ' links to a missing or non-indexable tyre destination: ' + href);
      }
    }
  }
  if (expected) {
    for (const path of Object.keys(expected.listings ?? {})) {
      if (!pages.has(path)) errors.push(path + ' missing catalogue listing page');
    }
    for (const prefix of ['', '/ar']) {
      const sizes = new Set(['dubai','sharjah'].flatMap(city => expected.links[prefix + '/tyres-' + city + '/'] ?? []));
      if (sizes.size >= 2 && ![...outgoing.keys()].some(path => path.startsWith('/ar/') === !!prefix)) {
        errors.push('No contextual tyre links generated for ' + (prefix ? 'Arabic' : 'English'));
      }
    }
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
  else console.log(`SEO discovery check: ${checked} indexable tyre-size pages and ${products} product pages passed. Verified ${Object.keys(expected.tyrePages ?? {}).length} bilingual tyre offers.`);
}
