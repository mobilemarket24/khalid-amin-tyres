import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Only the two landing pages trade shared CSS caching for a faster cold start.
// Leave the hashed assets available to all other routes and keep cascade order.
export function inlineHomeStyles() {
  return {
    name: 'inline-home-styles',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const root = fileURLToPath(dir);
        for (const page of ['index.html', 'ar/index.html']) {
          const file = join(root, page);
          const html = await readFile(file, 'utf8');
          const end = html.indexOf('</head>');
          if (end < 0 || !html.includes('data-home-dune')) continue;
          const head = html.slice(0, end);
          const link = /<link rel="stylesheet" href="\/_astro\/([\w.-]+\.css)">/g;
          const sheets = new Map();
          let budget = 160 * 1024;
          for (const [, name] of head.matchAll(link)) {
            const css = await readFile(join(root, '_astro', name), 'utf8');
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
