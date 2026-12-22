# Private sales desks

Use this folder **only** as the base of a separate, private Netlify project. The main storefront build is unchanged. The owner-only catalogue reads published branch listings using a single GET with a publishable key. Prices are regular website prices. Displayed quantities are site listings and need confirmation. The two sample tabs remain isolated. It cannot save requests, alter stock, send messages or publish pages.

## Local verification

Run on Node 22.12+ in this directory. The tests use a simulated claim store and require no credentials.

```sh
npm ci --ignore-scripts
node --test ../tests/sharjah-sales.test.mjs ../tests/sharjah-search.test.mjs ../tests/sharjah-seo.test.mjs ../tests/sharjah-gateway.test.mjs ../tests/pilot-desk.test.mjs ../tests/sharjah-stock.test.mjs ../tests/branch-sales.test.mjs ../tests/dubai-desk.test.mjs ../tests/adviser.test.mjs
node build.mjs
```

## Deployment boundary

1. Confirm the target is the dedicated test project. Require Netlify team login for **all** deployments. Do not use the store's project, custom domain or live variables. Do not add a build hook to the storefront.
2. Use the reviewed pilot branch and base directory `pilot`. The publish directory is `dist` and the functions directory is `functions`, relative to that base. Verify that the build log uses this folder's netlify.toml, runs the tests and deploys the sample gateway and the three read endpoints. Disable branch deploys and pull-request previews for the test project. Restrict builds to trusted code before supplying any secret.
3. Set project variables for the primary deployment of the isolated project only. KAT_PILOT_SITE_ID must match the site's ID. KAT_PILOT_OWNER_ID must match the Netlify team owner's user ID. KAT_SHARJAH_AI_ORIGIN must equal the private HTTPS origin without a trailing slash. Set KAT_SHARJAH_AI_ENABLED to false. The function uses Netlify's verified context.user and context.site. It rejects missing or mismatching identities even if someone makes the project public.
4. Verify that unsigned visitors see a login requirement, the owner can open the desk, and **Check API** stays in local mode. Use the four sample buttons and the search review. No model request runs on load. Only fixed sample names can be posted to the sample function. Free-text enquiries and search text stay in the browser. The separate sales adviser submits structured filters on an explicit check.
5. For an approved live smoke test, use a dedicated restricted project key outside Git. Configure KAT_SHARJAH_OPENAI_KEY securely in the isolated project, scoped to Functions and the primary deploy where supported. Set the enable flag to true and redeploy trusted code. A secret must never be placed in the browser, a build log, the repository or a chat message. Check API verifies configuration only. Use API is a separate click that may consume credits. Only an API-assisted result verifies usable model output. Compare provider usage independently.
6. The pilot admits one provider attempt per fixed sample, four in total. It writes only a fixed "used" marker under the sample name in a site-wide Netlify Blobs store. The write must succeed with onlyIfNew before inference. Markers survive deployments, timeouts and invalid output. Never clear them to retry. Opt-out and status checks use no provider calls. This safeguard applies only to this application. Use a dedicated, short-lived key with a provider hard limit too.
7. Disable the flag and redeploy after the run. For immediate revocation, revoke the dedicated key. Keep access control in place. Do not merge test hosting settings into the storefront.

## Website data

Supply KAT_CATALOGUE_PUBLISHABLE only on the private project. The stock function accepts a publishable key only. It uses website row-level permissions and requests only public product fields and the selected branch. Refresh after five minutes. Unclear prices, unknown counts, insufficient listings and mixed-unit products are held for staff review. Never infer quantities or offer a booking. No special offers or fitting costs are included. Verify the site count and language drafts when the storefront changes.

## Dubai desk

The Sharjah route remains the default. /?branch=dubai opens the Dubai catalogue. Add &view=seo for the Dubai content workspace. Switching branches reloads the document and clears the previous view. The three read endpoints are sharjah-stock, dubai-stock and dubai-review. The separate pilot-desk sample gateway stays restricted to the original samples. No model call is required for the new desk.

Dubai checks read only the six allowlisted bilingual destinations, and for mobile fitting check the first declared sitemap. A passing HTML check does not verify Google indexing. Use Search Console for that. Full editorial packs stay outside the repository. Import the private HTML report to read its JSON section locally without executing its markup. Leave credentials, metrics and reports out of this project.

## Private sales adviser

Open Live catalogue, then Sales adviser. The enquiry box can prefill a single unambiguous specification. Review the filters first. Every estimate reads the selected branch again. Manual checks and missing matches use no model. The reply is assembled from the selected product titles, verified prices and a follow-up question. Unknown counts require branch review. There is no outgoing communication, reservation or customer record.

Model selection is off by default and separate from the historical sample gateway. Only an approved request allowance may be used on the private primary deployment. Both branches share one fixed set of conditional usage markers across deployments. These markers contain no product, customer or response data. A provider failure consumes one attempt. A concurrent request may briefly make the displayed count stale. The server enforces the cap and deadline. Disable the adviser allowance independently of the old sample switch. Keep the sample switch off.

## Staff follow-up

Review the current quote, select one product if several match, and choose the next step. Draft follow-up prepares a local message in the quote language. It does not invoke the provider, contact customers, save a lead, or reserve a time. Check permission to follow up first. Starting a new enquiry, editing product criteria, closing the adviser or reaching the quote timeout clears the draft. The shared request count refreshes on return to an open adviser.
