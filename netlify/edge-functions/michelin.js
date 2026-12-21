import { campaign, startsAt, endsAt, isLive } from '../../src/campaign/michelin.js';

export const config = {
  path: [
    '/offers/michelin-primacy-suv-plus-275-60r20-115h-2025/',
    '/ar/offers/michelin-primacy-suv-plus-275-60r20-115h-2025/',
    '/api/michelin-window'
  ],
  onError: 'bypass'
};

function response(body, type, inherited) {
  const headers = new Headers(inherited);
  for (const key of ['content-length','content-encoding','etag','last-modified','age','expires','content-range','accept-ranges']) {
    headers.delete(key);
  }
  for (const key of ['Cache-Control','CDN-Cache-Control','Netlify-CDN-Cache-Control']) {
    headers.set(key,'no-store');
  }
  headers.set('Content-Type', type + '; charset=utf-8');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  return new Response(body,{headers});
}

export default async function handle(request, context) {
  const pathname = new URL(request.url).pathname;
  const head = request.method === 'HEAD';
  if (!head && request.method !== 'GET') return;
  if (pathname.startsWith('/api/')) {
    const now = Date.now();
    return response(head ? null : JSON.stringify({now, startsAt, endsAt, active:isLive(now)}), 'application/json');
  }
  const staticPage = await context.next();
  if (staticPage.status !== 200 || !staticPage.headers.get('content-type')?.includes('text/html')) return staticPage;
  if (head) return response(null,'text/html',staticPage.headers);
  const html = await staticPage.text();
  const now = Date.now();
  const { meta, body } = campaign(pathname.startsWith('/ar/'), now);
  const rendered = html
    .replace(/<div id="kat-michelin-order-start"[^>]*><\/div>([\s\S]*?)<div id="kat-michelin-order-end"[^>]*><\/div>/,(_,form)=>isLive(now) ? form : '')
    .replace(/<meta name="kat-set-meta" content="begin"[^>]*>[\s\S]*?<meta name="kat-set-meta" content="end"[^>]*>/,()=>meta)
    .replace(/<div id="kat-michelin-start"[^>]*><\/div>[\s\S]*?<div id="kat-michelin-end"[^>]*><\/div>/,()=>body);
  return response(rendered, 'text/html', staticPage.headers);
}
