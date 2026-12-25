# Private sales desks

Use this folder **only** as the base of a separate, private Netlify project. The main storefront build is unchanged. The owner-only catalogue reads published branch listings using a single GET with a publishable key. Prices are regular website prices. Displayed quantities are site listings and need confirmation. Only an explicit staff action in the CRM can save a follow-up record. The desk cannot alter stock, send messages or publish pages.

## Local verification

Run on Node 22.12+ in this directory. The tests use a simulated claim store and require no credentials.

```sh
npm ci --ignore-scripts
node --test ../tests/sharjah-sales.test.mjs ../tests/sharjah-search.test.mjs ../tests/sharjah-seo.test.mjs ../tests/sharjah-gateway.test.mjs ../tests/pilot-desk.test.mjs ../tests/sharjah-stock.test.mjs ../tests/branch-sales.test.mjs ../tests/dubai-desk.test.mjs ../tests/adviser.test.mjs ../tests/branch-crm.test.mjs ../tests/branch-search.test.mjs ../tests/voice-pilot.test.mjs
node build.mjs
```

## Deployment boundary

1. Confirm the target is the dedicated test project. Require Netlify team login for **all** deployments. Do not use the store's project, custom domain or live variables. Do not add a build hook to the storefront.
2. Use the reviewed pilot branch and base directory `pilot`. The publish directory is `dist` and the functions directory is `functions`, relative to that base. Verify that the build log uses this folder's netlify.toml, runs the tests and deploys the restricted functions. Disable branch deploys and pull-request previews for the test project. Restrict builds to trusted code before supplying any secret.
3. Set project variables for the primary deployment of the isolated project only. KAT_PILOT_SITE_ID must match the site's ID. KAT_PILOT_OWNER_ID must match the Netlify team owner's user ID. KAT_SHARJAH_AI_ORIGIN must equal the private HTTPS origin without a trailing slash. Set KAT_SHARJAH_AI_ENABLED to false. The function uses Netlify's verified context.user and context.site. It rejects missing or mismatching identities even if someone makes the project public.
4. Verify that unsigned visitors see a login requirement. Check the private catalogue and review both branches. Confirm that the adviser and CRM open for the owner. No model request runs on load.
5. Keep the historical sample gateway disabled. Preserve all conditional usage markers across deployments. Use a separately approved adviser allowance and a restricted key outside Git. Never put a key into client code, build logs or chat. Only an explicit model request may consume allowance. For immediate revocation, revoke the dedicated key.

## Website data

Supply KAT_CATALOGUE_PUBLISHABLE only on the private project. The stock function accepts a publishable key only. It uses website row-level permissions and requests only public product fields and the selected branch. Refresh after five minutes. Unclear prices, unknown counts, insufficient listings and mixed-unit products are held for staff review. Never infer quantities or offer a booking. No special offers or fitting costs are included. Verify the site count and language drafts when the storefront changes.

## Branches

The Sharjah route remains the default. /?branch=dubai opens the Dubai catalogue. Switching branches reloads the document and clears the previous view. Page checks read only the six allowlisted bilingual destinations per branch and check the first declared sitemap for mobile fitting. A successful HTML check does not verify Google indexing. Use Search Console for that. Keep credentials, metrics and reports out of this repository.

## Private sales adviser

Open Live catalogue, then Sales adviser. The enquiry box can prefill a single unambiguous specification. Review the filters first. Every estimate reads the selected branch again. Manual checks and missing matches use no model. The reply is assembled from the selected product titles, verified prices and a follow-up question. Unknown counts require branch review. There is no outgoing communication, reservation or customer record.

Model selection is off by default and separate from the historical sample gateway. Only an approved request allowance may be used on the private primary deployment. Both branches share one fixed set of conditional usage markers across deployments. These markers contain no product, customer or response data. A provider failure consumes one attempt. A concurrent request may briefly make the displayed count stale. The server enforces the cap and deadline. Disable the adviser allowance independently of the old sample switch. Keep the sample switch off.

## Staff follow-up

Review the current quote, select one product if several match, and choose the next step. Draft follow-up prepares a local message in the quote language. It does not invoke the provider, contact customers, save a lead, or reserve a time. Check permission to follow up first. Starting a new enquiry, editing product criteria, closing the adviser or reaching the quote timeout clears the draft. The shared request count refreshes on return to an open adviser.

## Branch SEO and CRM

The main workspaces show live catalogues, page checks and the staff CRM for both branches. The former synthetic workspace is no longer mounted. Use /?branch=sharjah&view=seo or /?branch=dubai&view=seo for a fixed list of six live page pairs per branch. The old Dubai report and the new combined report are supported. The file picker reads JSON locally as text. No report data is sent to the server. The search snapshot displays dated page metrics only for the selected branch and language. Scheduled analysis in chat is separate. Editorial copies require explicit approval per URL and revision. There is no publish action.

Open the CRM tab, or choose one item after a fresh website quote and select Review in CRM. Save manually with a branch reference. Use an internal reference only. Do not put names, contact or payment details into the desk. A linked quote is rechecked on creation. Follow-up flags are visible in the dashboard in UAE time. They do not send reminders to customers. The owner records outcomes manually. No order, payment or reservation is created. Both branches use separate private stores.

## Browser voice test

Use Voice test on the branch desk. The page reads one branch on each preview and start. Select a size to focus the assistant on that size. The default sample covers a limited selection. Verify all quoted prices in the price list before using them. No speaker test or microphone session starts on page load. Both actions consume the same allowance, including failed attempts after a slot has been reserved. The server caps the greeting at 12 seconds. The browser ends a normal session at 90 seconds or on leaving the page.

Use only a restricted, expiring Live key with the approved hard spending limit. Keep KAT_LIVE_TEST_KEY in the private project's primary deployment as a secret, outside Git. Restrict the key to Live and the response permissions required for startup. The app sends no requests to the Responses endpoint. The provider receives audio and the displayed branch snapshot. The app keeps transcript text in page memory only and persists anonymous attempt markers. The application has no telephony integration.

Check mic measures the input locally for five seconds. It never sends audio or uses a Live attempt. A permission prompt can appear in Safari. The greeting test uses a server-side Live WebSocket with a fixed branch prompt and no microphone. It keeps a transient clip for free local replay. Two-way audio uses WebRTC. If the provider rejects a required permission, a flag on the device pauses both paid buttons until the owner confirms that permissions were fixed. The server always enforces its own checks and shared attempt limit.
