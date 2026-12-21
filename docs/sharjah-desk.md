# Sharjah desk

The pilot adds a staff workspace at `/admin/sharjah-desk/`. The admin menu entry is **Sharjah AI**. This is a review tool. It has no routes for publishing, storing lead data, changing prices, messaging customers or taking bookings. It has no background job. The existing Leads page remains independent.

## Local operation

- Enter one anonymized English or Arabic enquiry. Choose the reply language. **Prepare reply** applies local rules even when a provider is configured. There is no automatic import from WhatsApp. Clear the text after review.
- Size matches are for staff comparison only. The static build includes a projection of public Sharjah listings from the size directory. Kits, hidden prices and Dubai-only products are excluded. A listed quantity is a catalogue signal. Confirm physical stock, actual price, fitting fees, year, rating and vehicle suitability independently. A language rule can miss a brand, spelling or dialect. A manual result means staff must check before replying. Record an opt-out in the established branch process.
- **SEO review** starts with a labelled synthetic sample. Import a private JSON export locally, set the date range, and review a page. Do not commit exports, enquiries or generated results. Use 1–12 distinct exact URLs from the page selector for a single reporting period of up to 366 days. The file must be no larger than 32 KiB. The following example is synthetic.

```json
{
  "data": [{
    "country": "United Arab Emirates",
    "search_type": "web",
    "page": "https://khalidamintyres.com/wheel-alignment-sharjah/",
    "impressions": 80,
    "clicks": 0,
    "position": 15
  }],
  "total_rows": 1
}
```

The automatic queue prefers zero-click pages with at least 30 impressions and an average position of 30 or better, sorted by impressions. Otherwise it selects the highest-impression row. Review one title, snippet or CTA at a time. Compare equal periods and actual qualified enquiries. A missing row cannot establish whether the page is indexed. A page-level total can include multiple results from the same search.

## Optional server configuration

Keep the API off until the branch is tested with isolated authentication and spending controls. Use a trusted, restricted preview with a separate test backend. Never share secrets with public branch builds. The static page contains only public catalogue data, UI code and synthetic inputs. The admin layout conceals the UI. Server authorization is independent.

Set function runtime environment values outside the repository on the approved environment only.

| Name | Purpose |
| --- | --- |
| PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_ANON_KEY | Same isolated test project as the admin client. No service role. |
| KAT_SHARJAH_AI_ORIGIN | Exact HTTPS origin of the approved deployment without a trailing slash |
| KAT_SHARJAH_AI_ENABLED | Only the exact value true permits use |
| KAT_SHARJAH_OPENAI_KEY | Dedicated server secret for the test project with access to Responses |

The desk calls the same-origin Netlify function with the signed-in user's bearer token. It validates the user and the existing is_admin RPC before exposing status or allowing a model call. **Check API** tests configuration and access only. It cannot verify credits, key validity or model access. **Use API** is explicit and may cost money. At most one model request is attempted per invocation. The 12-per-minute process counter is a secondary guard. It cannot cap spend across multiple instances. Use project limits, monitoring and a shared rate limit before broader rollout.

The server receives the input. The model receives fixed sales cue names or the selected page path, aggregated metrics and approved bilingual copy options. It never needs raw sales text or product pricing. No freeform actions or tools are available. The Responses request uses gpt-5.4-mini with storage disabled. An unsafe sales classification requires staff review. Provider errors and invalid SEO suggestions fall back to the labelled local output.

## Verification and rollback

Run the tests from the repository root on Node 22.12+.

```sh
node --experimental-strip-types --test tests/sharjah-*.test.mjs tests/fitting.test.mjs tests/sales-analytics.test.mjs tests/chatgpt-ads.test.mjs
npm run build
```

In an isolated preview, verify guest access, a non-admin denial, admin status, local mode, cross-branch routing, opt-out, malformed report, English and Arabic output and no publish buttons. With budget approval, use synthetic messages and the sample report for the first API smoke test. Check the API-assisted badge and usage in the selected project. A local fallback does not prove provider connectivity. Never test live contacts.

To disable model use, remove the flag and key from the preview runtime and redeploy. Revoke the test project key if necessary. Reverting this change restores the previous intake pilot without a database migration.
