-- No row backfill, no inventory/price updates, no permission changes.
alter table public.products add column if not exists merchant_identifiers jsonb;
comment on column public.products.merchant_identifiers is
  'Optional public-safe manufacturer evidence for exact product variant and sale unit. Never include private customer/invoice data or credentials. Null means no reviewed record.';
