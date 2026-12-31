import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const origin = 'https://khalidamintyres.com';
const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;
function timestamp(value) {
  return typeof value === 'string' && iso.test(value) ? Date.parse(value) : NaN;
}

// Source is the active, published product row used to build this page. Never
// substitute the current build date. Omit unknown/reversed/future timestamps;
// for category and editorial pages no equivalent verified record is available.
export function catalogueLastmod(row, now=Date.now()) {
  const created=timestamp(row?.created_at), modified=timestamp(row?.updated_at);
  if (!Number.isFinite(created) || !Number.isFinite(modified) || modified < created || modified > now) return;
  return new Date(modified).toISOString();
}

export function decorateSitemap(xml, dates) {
  return xml.replace(/<url>[\s\S]*?<\/url>/g, block => {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!loc || !URL.canParse(loc)) return block;
    const url = new URL(loc);
    if (url.origin !== origin || url.search || url.hash || !/^\/(?:ar\/)?products\/[^/]+\/$/.test(url.pathname)) return block;
    const date=dates.get(url.pathname);
    if (typeof date !== 'string' || !iso.test(date) || !Number.isFinite(timestamp(date))) return block;
    if (/<lastmod>[^<]*<\/lastmod>/.test(block)) return block.replace(/<lastmod>[^<]*<\/lastmod>/,'<lastmod>'+date+'</lastmod>');
    return block.replace('</loc>','</loc><lastmod>'+date+'</lastmod>');
  });
}

export function addCatalogueLastmod() {
  return {
    name:'catalogue-lastmod',
    hooks:{
      'astro:build:done':async ({dir,logger})=>{
        const root=fileURLToPath(dir);
        const dates=new Map();
        for (const prefix of ['', 'ar/']) {
          const folder=join(root,prefix,'products');
          const entries=await readdir(folder,{withFileTypes:true}).catch(err=>{if(err.code==='ENOENT') return [];throw err;});
          for(const entry of entries) {
            if(!entry.isDirectory())continue;
            const path=join(folder,entry.name,'index.html');
            const html=await readFile(path,'utf8');
            const marker=/<meta name="kat-sitemap-lastmod" content="([^"]+)"\s*\/?>/;
            const match=html.match(marker);
            if(!match)continue;
            // Do not leak build-only metadata into the storefront HTML.
            await writeFile(path,html.replace(marker,''));
            const date=match[1];
            if(iso.test(date)&&Number.isFinite(timestamp(date))&&timestamp(date)<=Date.now()) dates.set('/'+prefix+'products/'+entry.name+'/',date);
          }
        }
        for(const file of await readdir(root)){
          if(!/^sitemap-\d+\.xml$/.test(file))continue;
          const path=join(root,file), xml=await readFile(path,'utf8');
          const updated=decorateSitemap(xml,dates);
          if(updated!==xml)await writeFile(path,updated);
        }
        logger.info('Used verified product-record date for '+dates.size+' rendered product paths.');
      }
    }
  };
}
