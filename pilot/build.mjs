// Self-contained preview. Never build the storefront or load a data source here.
import { copyFile, mkdir, mkdtemp, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const at = fileURLToPath(new URL(".",import.meta.url));
const out = join(at,"dist");
const src = join(at,"../src");
const assets = ["desk.mjs","desk.css","sales.mjs","catalogue.mjs","search.mjs","seo.mjs"];
const pilotAssets = ["voice.html","voice-capture.js","voice.css","voice.js","voice-transport.js","start.mjs","_headers","stock-view.mjs","stock-view.css","sell.mjs","branch-sales.mjs","dubai-view.mjs","dubai-topics.mjs","dubai.css","adviser-view.mjs","adviser.css","enquiry.mjs","crm-view.mjs","crm.css"];
const allowed = new Set([...assets,"index.html",...pilotAssets]);
// A subsequent Netlify build can restore content that we do not publish.
// Isolate it outside the web root on CI. Never clean a developer's workspace.
if (process.env.NETLIFY === "true" && process.env.CI === "true") {
  const previous = await mkdtemp(join(at, ".previous-publish-"));
  try { await rename(out, join(previous, "dist")); }
  catch (err) { if (err.code !== "ENOENT") throw err; }
}
await mkdir(out,{recursive:true});
async function verifyOutput(final = false) {
  const files = await readdir(out,{withFileTypes:true});
  if (final && files.length !== allowed.size) throw Error("Unexpected output count");
  if (files.some(file => !file.isFile() || !allowed.has(file.name))) throw Error("Unexpected publish directory entry");
}
await verifyOutput();
for (const file of assets) await copyFile(join(src,"lib/sharjah-ai",file), join(out,file));
for (const file of pilotAssets) await copyFile(join(at,file), join(out,file));
const markup = await readFile(join(src,"components/admin/SharjahDesk.astro"),"utf8");
if (!markup.startsWith('<main class="sd">') || /<script|<form|<iframe|^---/im.test(markup)) {
  throw Error("Check the static desk component before building the preview");
}
const body = markup
  .replace('id="sd-message"', 'id="sd-message" readonly')
  .replace('id="sd-language"', 'id="sd-language" disabled')
  .replace('id="sd-target"', 'id="sd-target" disabled')
  .replace('<details>', '<details hidden>')
  .replace('id="sd-file"', 'id="sd-file" disabled')
  .replace('id="sd-clear"', 'id="sd-clear" hidden')
  .replace('Drafts only. No messages, bookings or website changes.', 'Synthetic examples only. No customer data, messages or bookings.')
  .replace('Leave out names, phone numbers, plates and payment details.', 'Choose a sample below. Each API sample can run once. Opt-out always stays local.')
  .replace('Customer message','Sample message')
  .replace('Sharjah desk','Sharjah pilot')
  .replace('Staff review required before any external use.', 'Private test · Sample prices and search metrics are fictional.');
const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sharjah pilot · Khalid Amin Tyres</title>' +
  '<meta name="robots" content="noindex,nofollow,noarchive"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<link rel="stylesheet" href="/desk.css"><link rel="stylesheet" href="/stock-view.css"><link rel="stylesheet" href="/dubai.css"><link rel="stylesheet" href="/adviser.css"><link rel="stylesheet" href="/crm.css"><script type="module" src="/start.mjs"></script></head><body>' +
  '<noscript>Enable JavaScript to use the private desk.</noscript>' + body + '</body></html>';
await writeFile(join(out,"index.html"),html);
await writeFile(join(out,"desk.css"), 'body{background:#0e1015;margin:0}.sd #sd-seo-result details{display:none}.sd select:disabled{opacity:1;color:#eef2f7}\n' +
  await readFile(join(src,"lib/sharjah-ai/desk.css"),"utf8"));
await verifyOutput(true);
console.log("Built private branch desks. No catalogue, database or credentials were loaded.");
