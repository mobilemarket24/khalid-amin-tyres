import { active, end, hero, styles } from '../../public/ny2027/campaign.js';

import { endsAt as michelinEnd } from '../../src/campaign/michelin.js';

export const config = { path: ['/', '/ar/'], onError: 'bypass' };

// Keep one live quote control and the existing price/stock-aware offer band.
// The inert template lets an open tab restore the real, localized hero without
// reloading the page, clearing a form, or putting an old offer back in the DOM.
export function renderHome(html, now, ar) {
  if (now >= end || !html.includes('data-home-dune') || html.includes('id="ny27-clock"')) return html;
  const timer = `<script type="module" id="ny27-clock" data-now="${now}" src="/ny2027/clock.js"></script>`;
  if (!active(now)) return html.replace('</body>', timer + '</body>');
  const original = html.match(/<section\b[^>]*\bdata-home-dune\b[^>]*>[\s\S]*?<\/section>/)?.[0];
  const quote = original?.match(/<button\b[^>]*\bdata-quick-open\b[^>]*>[\s\S]*?<\/button>/)?.[0];
  const intro = /<div\b[^>]*class="wrap finder-layout"[^>]*>\s*<div\b[^>]*>\s*<h2\b[^>]*>[^<]*<\/h2>\s*<p\b[^>]*>[^<]*<\/p>/;
  if (!quote || !intro.test(html) || !/<html\s[^>]*>/.test(html) || !html.includes('</head>')) return html;
  const band = html.match(/<aside\b[^>]*id="kat-michelin-band"[^>]*>[\s\S]*?<\/aside>/)?.[0] || '';
  const saved = original.replace(quote, '<span data-quote-slot></span>')
    .replace(/<h1([^>]*)>/, '<div data-ny-title$1>').replace('</h1>', '</div>');
  const banner = hero(ar, html.includes('id="offers"'));
  const links = styles.map(path => `<link rel="stylesheet" href="${path}">`).join('');
  const page = band ? html.replace(band, '') : html;
  return page
    .replace(/<html\s([^>]*)>/, (_, attrs) => '<html ' + (attrs.includes('class="') ?
      attrs.replace('class="','class="kat-ny27 ') : attrs + ' class="kat-ny27"') + '>')
    .replace(/<link\b[^>]*rel="preload"[^>]*href="\/images\/home-dune-[^"]+"[^>]*>/g,'')
    .replace('</head>', links + '</head>')
    .replace(original, () => banner + (now < michelinEnd ? band : '') + '<template id="ny27-saved">' + saved + '</template>')
    .replace(intro, m => m + quote.replace('class="cta"', 'class="quote-link"'))
    .replace('</body>', timer + '</body>');
}

export default async function newYear(request, context) {
  const path = new URL(request.url).pathname;
  if (!['/', '/ar/'].includes(path) || !['GET','HEAD'].includes(request.method) || Date.now() >= end) return;
  const page = await context.next();
  if (page.status !== 200 || !page.headers.get('content-type')?.includes('text/html')) return page;
  const headers = new Headers(page.headers);
  for (const k of ['Content-Length','Content-Encoding','ETag','Last-Modified','Age','Expires','Content-Range','Accept-Ranges']) headers.delete(k);
  // Never cache a holiday response past midnight, including in intermediary CDNs.
  for (const k of ['Cache-Control','CDN-Cache-Control','Netlify-CDN-Cache-Control']) headers.set(k,'no-store');
  const body = request.method === 'HEAD' ? null : renderHome(await page.text(), Date.now(), path === '/ar/');
  return new Response(body, {headers});
}
