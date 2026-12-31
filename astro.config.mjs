// @ts-check
import { defineConfig } from 'astro/config';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { addCatalogueLastmod } from './scripts/sitemap-lastmod.mjs';
import { inlineHomeStyles } from './scripts/inline-home-styles.mjs';

/**
 * Pages decide their own indexability via the robots meta tag (BaseLayout's
 * `noindex` prop). After the build, drop every page marked noindex from the
 * generated sitemap so the two never disagree. Must run after `sitemap()`.
 * @returns {import('astro').AstroIntegration}
 */
function dropNoindexFromSitemap() {
  return {
    name: 'drop-noindex-from-sitemap',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        /** @type {Set<string>} */
        const noindexPaths = new Set();

        /** @param {string} folder */
        async function walk(folder) {
          for (const entry of await readdir(folder, { withFileTypes: true })) {
            const full = join(folder, entry.name);
            if (entry.isDirectory()) {
              await walk(full);
            } else if (entry.name === 'index.html') {
              const html = await readFile(full, 'utf8');
              if (/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html)) {
                const rel = relative(root, full).split(sep).slice(0, -1).join('/');
                noindexPaths.add(rel ? `/${rel}/` : '/');
              }
            }
          }
        }

        await walk(root);
        if (noindexPaths.size === 0) return;

        let removed = 0;
        for (const file of await readdir(root)) {
          if (!/^sitemap-\d+\.xml$/.test(file)) continue;
          const path = join(root, file);
          const xml = await readFile(path, 'utf8');
          const next = xml.replace(/<url>[\s\S]*?<\/url>/g, (block) => {
            const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
            if (loc && noindexPaths.has(new URL(loc).pathname)) {
              removed += 1;
              return '';
            }
            // If availability changed between renders, also remove references to
            // a translated brand page that independently marked itself noindex.
            return block.replace(/<xhtml:link\b[^>]*\bhref="([^"]+)"[^>]*\/>/g, (link, href) =>
              noindexPaths.has(new URL(href).pathname) ? '' : link
            );
          });
          if (next !== xml) await writeFile(path, next);
        }

        logger.info(`Removed ${removed} noindex page(s) from the sitemap.`);
      },
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://khalidamintyres.com',
  integrations: [
    sitemap({
      // Keep admin pages out of the public sitemap.
      filter: (page) => !new URL(page).pathname.startsWith('/admin/') && !['/404/', '/404', '/404.html'].includes(new URL(page).pathname),
      i18n: { defaultLocale: 'en', locales: { en: 'en-AE', ar: 'ar-AE' } },
      serialize(item) {
        const english = item.links?.find((link) => link.lang === 'en-AE');
        if (!english) return item;
        return { ...item, links: [...(item.links || []), { lang: 'x-default', url: english.url }] };
      },
    }),
    dropNoindexFromSitemap(),
    addCatalogueLastmod(),
    inlineHomeStyles(),
  ],
  vite: {
    plugins: [tailwindcss()]
  }
});
