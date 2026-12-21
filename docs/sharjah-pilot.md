# Sharjah intake pilot

This branch is for review. It does not deploy a model, send automated replies, schedule jobs, change database permissions or migrate the WhatsApp account.

## Scope

- A Sharjah submission from QuickQuote or LeadCaptureSection uses its own random lead UUID. The browser retains the unconfirmed attempt in memory in the same form. An unchanged retry reuses the UUID and the independent analytics reference. A changed payload, successful completion, reload, new tab or another form starts a separate attempt. This does not deduplicate conversations across channels.
- The database must have a UUID primary key on leads.id named leads_pkey and allow inserts of new leads. A duplicate response counts as a replay only for a pending retry and this constraint. If the response is ambiguous, the form leaves manual contact available. No read or write-back to an existing lead is required.
- The admin Leads table displays local, rules-based suggestions for open Sharjah enquiries. Operators must check permission and context. Escalate uncertain requests. Never infer stock, fitment, job completion or payment from a message. Contact permissions and staff assignment are still manual.
- The Sharjah full contact form accepts UAE mobiles and explicit international prefixes. Quick quote remains UAE-only. The Dubai and battery flows use their existing insert path.

## Verification

Run with Node 22.12+ from the repository root.

```sh
node --experimental-strip-types --test tests/sharjah-*.test.mjs tests/fitting.test.mjs tests/sales-analytics.test.mjs tests/chatgpt-ads.test.mjs
```

Use an isolated environment with test credentials, a synthetic database and external delivery disabled. For both languages, check requests for tyres, rims and service. Test mobile and in-store fitting separately. Drop one response after a successful insert, then retry the unchanged submission. Expect one row, one measured lead after acknowledgement, no personal data in the event and no sales event. Test a rejected write, a changed request and the Dubai battery route. Check closed cases, opt-outs and Arabic drafts in the admin table. Verify the complete storefront build before considering a merge.

## Search review

Pipe a private JSON export into the local command. Never put input or output in the repository. Use a single complete date range for the verified site, grouped by page, country and search type. Values must use the exact page URLs. Each row needs page, country, search_type, clicks, impressions and position. The input object contains data (array) and total_rows (number). The country and search type are United Arab Emirates and web. The allowlist covers selected Sharjah landing pages, not all local traffic. A missing page row is not evidence of an indexing problem. The filter thresholds are a review heuristic.

```sh
node scripts/sharjah-search.mjs < /path/to/private-export.json
```

## Release control

No schema or credential changes are included. Keep all preview form traffic away from live systems. Release only following approval. If a regression is observed after release, revert the pilot code and redeploy the prior storefront. Keep existing enquiries for reconciliation.
