import { hasCatalogueQuery } from '../../src/utils/catalogueState.mjs';

// An old deep link must still preselect the branch, open #order, etc.
// Redirecting it to a new fragment would discard the original anchor.
export const config = {
  path: [
    '/products/*', '/ar/products/*', '/tyres/size/*', '/ar/tyres/size/*',
    '/tyres-by-vehicle/', '/ar/tyres-by-vehicle/',
    '/rims/', '/ar/rims/', '/rims-dubai/', '/ar/rims-dubai/',
    '/rims-sharjah/', '/ar/rims-sharjah/'
  ],
  onError: 'bypass'
};

export default async function legacySelection(request, context) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  if (!hasCatalogueQuery(new URL(request.url))) return;
  const response = await context.next();
  if (response.status !== 200 || !response.headers.get('content-type')?.startsWith('text/html')) return response;
  const headers = new Headers(response.headers);
  headers.append('X-Robots-Tag', 'noindex, follow');
  // Do not let a shared cache reuse the legacy directive on a clean page.
  headers.set('Cache-Control', 'private, no-store');
  headers.set('Netlify-CDN-Cache-Control', 'no-store');
  headers.set('CDN-Cache-Control', 'no-store');
  return new Response(response.body, { status: response.status, headers });
}
