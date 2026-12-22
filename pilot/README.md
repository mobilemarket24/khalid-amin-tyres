# Isolated Sharjah preview

Use this folder **only** as the base of a separate, private Netlify project. The main storefront build is unchanged. The test desk uses fixed synthetic enquiries, prices and search data. It has no Supabase or WhatsApp connection. It cannot save requests, alter stock, send messages or publish pages.

## Local verification

Run on Node 22.12+ in this directory. No packages or credentials are necessary.

```sh
node --test ../tests/sharjah-sales.test.mjs ../tests/sharjah-search.test.mjs ../tests/sharjah-seo.test.mjs ../tests/sharjah-gateway.test.mjs ../tests/pilot-desk.test.mjs
node build.mjs
```

## Deployment boundary

1. Confirm the target is the dedicated test project. Require Netlify team login for **all** deployments. Do not use the store's project, custom domain or live variables. Do not add a build hook to the storefront.
2. Use the reviewed pilot branch and base directory `pilot`. The publish directory is `dist` and the functions directory is `functions`, relative to that base. Verify that the build log uses this folder's netlify.toml, runs the tests and deploys only pilot-desk. Disable branch deploys and pull-request previews for the test project. Restrict builds to trusted code before supplying any secret.
3. Set project variables for the primary deployment of the isolated project only. KAT_PILOT_SITE_ID must match the site's ID. KAT_PILOT_OWNER_ID must match the Netlify team owner's user ID. KAT_SHARJAH_AI_ORIGIN must equal the private HTTPS origin without a trailing slash. Set KAT_SHARJAH_AI_ENABLED to false. The function uses Netlify's verified context.user and context.site. It rejects missing or mismatching identities even if someone makes the project public.
4. Verify that unsigned visitors see a login requirement, the owner can open the desk, and **Check API** stays in local mode. Use the four sample buttons and the search review. No model request runs on load. Only the sample name can cross the browser boundary.
5. For an approved live smoke test, use a dedicated restricted project key outside Git. Configure KAT_SHARJAH_OPENAI_KEY securely in the isolated project, scoped to Functions and the primary deploy where supported. Set the enable flag to true and redeploy trusted code. A secret must never be placed in the browser, a build log, the repository or a chat message. Check API verifies configuration only. Use API is a separate click that may consume credits. Only an API-assisted result verifies usable model output. Compare provider usage independently.
6. The throttle is per instance. It cannot guarantee a dollar cap. Before broadening access, enforce a provider spend limit or a shared budget guard. To stop use, disable the flag and redeploy. For immediate revocation, revoke the dedicated key. Keep access control in place. Do not merge test hosting settings into the storefront.
