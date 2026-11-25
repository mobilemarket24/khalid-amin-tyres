// @ts-check
import { defineConfig } from 'astro/config';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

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
            return block;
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
      filter: (page) => !page.includes('/admin/'),
    }),
    dropNoindexFromSitemap(),
  ],
  vite: {
    plugins: [tailwindcss()]
  }
});
