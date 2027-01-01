import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The landing pages, size directories and tyre sizes trade shared CSS caching for
// a faster cold start. Preserve the cascade and keep the hashed assets.
export function inlineHomeStyles() {
  return {
    name: 'inline-home-styles',
    hooks: {
      'astro:build:done': async ({ dir, pages = [] }) => {
        const root = fileURLToPath(dir);
        const targets = new Map([['index.html', 'data-home-dune'], ['ar/index.html', 'data-home-dune']]);
        for (const { pathname } of pages) {
          if (/^\/?(?:ar\/)?tyres\/size(?:\/\d{3}-\d{2}r\d{2})?\/?$/.test(pathname)) {
            targets.set(join(pathname.replace(/^\//, ''), 'index.html'), 'data-size-page=');
          }
        }
        const cache = new Map();
        for (const [page, marker] of targets) {
          const file = join(root, page);
          const html = await readFile(file, 'utf8');
          const end = html.indexOf('</head>');
          if (end < 0 || !html.includes(marker)) continue;
          const head = html.slice(0, end);
          const link = /<link rel="stylesheet" href="\/_astro\/([\w.-]+\.css)">/g;
          const sheets = new Map();
          let budget = 160 * 1024;
          for (const [, name] of head.matchAll(link)) {
            if (!cache.has(name)) cache.set(name, await readFile(join(root, '_astro', name), 'utf8'));
            const css = cache.get(name);
            // Relative URLs would resolve against the page instead of /_astro/.
            if (/<\/style|@import|url\((?!["']?(?:\/|https?:|data:))/i.test(css)) continue;
            if (Buffer.byteLength(css) > budget) continue;
            budget -= Buffer.byteLength(css);
            sheets.set(name, css);
          }
          if (!sheets.size) continue;
          const next = head.replace(link, (tag, name) =>
            sheets.has(name) ? '<style>' + sheets.get(name) + '</style>' : tag
          );
          await writeFile(file, next + html.slice(end));
        }
      },
    },
  };
}
