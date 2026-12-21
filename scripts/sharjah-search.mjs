// Local analysis only. Pipe a single reporting period via stdin. Never commit
// the export. Accept UAE Web rows aggregated by page, not daily/query rows.
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

import { sharjahSearch } from "../src/lib/sharjah-ai/search.mjs";
export { sharjahSearch };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(sharjahSearch(JSON.parse(readFileSync(0,"utf8"))), null, 2));
}
