-- Install the synchronous HTTP client in its own closed namespace. Never move
-- or broaden access to an existing installation. Only the cron owner uses it.
create schema kat_ads_http;
revoke all on schema kat_ads_http from public, anon, authenticated, service_role;
create extension http with schema kat_ads_http;
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant select on cron.job to postgres;

-- No browser-accessible endpoint, customer identifiers, request logs or keys
-- in job text. This is a separate job, never part of a payment transaction.
create function kat_ads_private.dispatch()
returns void language plpgsql security invoker set search_path = ''
as $$
declare
  pixel text;
  api_key text;
  sale record;
  payload jsonb;
  code integer;
begin
  -- Enforce retention even with no credentials or no matching sales.
  delete from kat_ads_private.sales s
  where s.consented_at <= statement_timestamp() - interval '30 days'
     or (s.outcome is null and not exists (
       select 1 from public.website_orders o where o.id=s.order_id
       and (o.status='unpaid' or (o.status='paid'
            and o.paid_at > statement_timestamp() - interval '7 days'))
     ));
  select pixel_id into pixel from kat_ads_private.config where id and paid_enabled;
  if pixel is null or pixel !~ '^[a-zA-Z0-9_-]{6,128}$' then return; end if;
  if not exists (
    select 1 from kat_ads_private.sales s join public.website_orders o on o.id=s.order_id
    where s.outcome is null and s.next_attempt_at <= statement_timestamp()
      and o.status='paid' and o.paid_at between s.consented_at and statement_timestamp()
  ) then return; end if;

  select decrypted_secret into api_key from vault.decrypted_secrets
  where name='KAT_OPENAI_CONVERSIONS_API_KEY';
  if api_key is null or api_key='' or api_key ~ '[[:space:][:cntrl:]]' then return; end if;

  -- Each call is bounded. One bad payload cannot reject a batch of other orders.
  perform kat_ads_http.http_set_curlopt('CURLOPT_CONNECTTIMEOUT_MS','1500');
  perform kat_ads_http.http_set_curlopt('CURLOPT_TIMEOUT_MS','4000');
  for sale in select * from public.kat_ads_claim() loop
    payload := jsonb_build_object('validate_only', false, 'events', jsonb_build_array(
      jsonb_strip_nulls(jsonb_build_object(
        'id', sale.event_id, 'type', 'order_created', 'timestamp_ms', sale.paid_ms,
        'action_source','web', 'source_url','https://khalidamintyres.com' || sale.path,
        'opt_out', true, 'oppref',sale.oppref,
        'user', case when sale.obref is not null then jsonb_build_object('obref',sale.obref) end,
        'data', jsonb_build_object('type','contents','amount',sale.amount_fils,'currency','AED')
      ))
    ));
    begin
      select r.status into code from kat_ads_http.http((
        'POST','https://bzr.openai.com/v1/events?pid=' || pixel,
        array[('Authorization','Bearer ' || api_key)::kat_ads_http.http_header],
        'application/json', payload::text
      )::kat_ads_http.http_request) r;
    exception when others then
      -- Never persist the HTTP exception, headers or response body.
      code := null;
    end;
    perform public.kat_ads_finish(sale.event_id, sale.lease_id,
      case when code between 200 and 299 then 'sent'
           when code in (400,413,422) then 'invalid'
           else 'retry' end);
  end loop;
end;
$$;
revoke all on function kat_ads_private.dispatch() from public, anon, authenticated, service_role;

-- cron.schedule replaces named jobs. Fail safely if that name is in use.
do $job$
begin
  if exists (select 1 from cron.job where jobname='kat-paid-web-sales-v1') then
    raise exception 'kat-paid-web-sales-v1 already exists';
  end if;
  perform cron.schedule('kat-paid-web-sales-v1', '*/5 * * * *', 'select kat_ads_private.dispatch();');
end;
$job$;
