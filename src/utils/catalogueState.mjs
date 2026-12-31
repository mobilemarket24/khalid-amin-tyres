// Only temporary storefront choices belong here. Search, offers, payment,
// tracking and future product identifiers keep their own URL semantics.
const products = ['branch', 'units'];
const sizes = ['branch', 'compare', 'pick'];
const vehicles = ['vehicle', 'year'];
const wheels = ['branch', 'diameter', 'maker', 'pcd', 'finish'];

/** @param {string} pathname */
function keysFor(pathname) {
  const path = pathname.replace(/^\/ar\//, '/');
  if (/^\/tyres-by-vehicle\/?$/.test(path)) return vehicles;
  if (/^\/products\/[^/]+\/?$/.test(path)) return products;
  if (/^\/tyres\/size(?:\/\d{3}-\d{2,3}r\d{2})?\/?$/.test(path)) return sizes;
  if (/^\/rims(?:-dubai|-sharjah)?\/?$/.test(path)) return wheels;
  return [];
}

/** @param {URL} url */
export function hasCatalogueQuery(url) {
  return keysFor(url.pathname).some(key => url.searchParams.has(key));
}

// Work with an in-memory URL so existing validators see the same keys for
// old bookmarks and new links. Never send these choices to the web server.
/** @param {string | URL} href */
export function readCatalogueUrl(href) {
  const url = new URL(href, 'https://khalidamintyres.com');
  const match = /^#([\w-]+);(.+)$/.exec(url.hash);
  if (!match) return url;
  const params = new URLSearchParams(match[2]);
  const keys = keysFor(url.pathname);
  if (!keys.some(key => params.has(key))) return url;
  for (const key of keys) {
    const value = params.get(key);
    if (value !== null) url.searchParams.set(key, value);
  }
  url.hash = match[1] === 'options' ? '' : match[1];
  return url;
}

/**
 * Render clean paths with shareable selections, e.g. /products/x/#order;units=4.
 * Use root-relative paths for templates and URL objects for browser updates.
 * @param {URL | string} href
 * @param {Record<string, string | number | undefined | null>} [changes]
 */
export function catalogueHref(href, changes = {}) {
  const url = readCatalogueUrl(href);
  const choices = new URLSearchParams();
  for (const key of keysFor(url.pathname)) {
    const value = Object.hasOwn(changes, key) ? changes[key] : url.searchParams.get(key);
    if (value != null && value !== '') choices.set(key, String(value));
    if (url.searchParams.has(key)) url.searchParams.delete(key);
  }
  if (choices.size) url.hash = (url.hash || '#options') + ';' + choices;
  return typeof href === 'string' && href.startsWith('/') && !href.startsWith('//')
    ? url.pathname + url.search + url.hash
    : url.href;
}
