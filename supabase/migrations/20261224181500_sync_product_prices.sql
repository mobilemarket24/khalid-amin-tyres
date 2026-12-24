-- Preserve the existing checkout amount, in the original storage unit.
-- This migration runs in one transaction. Do not wait behind a busy editor.
set local lock_timeout = '5s';
lock table public.products in share row exclusive mode;

-- Abort even on a single changed sale amount, stock record or unrelated edit.
-- Keep the checks inside the transaction and discard the snapshots on commit.
do $$
declare
  catalogue_before jsonb;
  stock_before jsonb;
begin
  select jsonb_agg(jsonb_build_array(
    to_jsonb(p) - 'price' - 'price_aed' - 'updated_at',
    coalesce(p.price, p.price_aed)) order by p.id)
  into catalogue_before from public.products p;
  select jsonb_agg(to_jsonb(s) order by s.product_id, s.branch_id)
  into stock_before from public.product_branch_availability s;

  update public.products
     set price = coalesce(price, price_aed),
         price_aed = coalesce(price, price_aed)
   where price is distinct from price_aed;

  if catalogue_before is distinct from (
    select jsonb_agg(jsonb_build_array(
      to_jsonb(p) - 'price' - 'price_aed' - 'updated_at',
      coalesce(p.price, p.price_aed)) order by p.id)
    from public.products p
  ) or stock_before is distinct from (
    select jsonb_agg(to_jsonb(s) order by s.product_id, s.branch_id)
    from public.product_branch_availability s
  ) then
    raise exception 'KAT_CATALOGUE_CHANGED';
  end if;
end;
$$;

-- One-sided writes from older editors must also keep both columns in sync.
-- Clearing both columns is explicit. A stale tab sending one blank price
-- cannot erase an existing amount or cause an old fallback to reappear.
create function public.kat_sync_product_prices()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.price is not distinct from new.price_aed then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.price is null then
      new.price := new.price_aed;
    elsif new.price_aed is null then
      new.price_aed := new.price;
    end if;
  elsif new.price is not null and new.price_aed is not null then
    if new.price is not distinct from old.price then
      new.price := new.price_aed;
    elsif new.price_aed is not distinct from old.price_aed then
      new.price_aed := new.price;
    end if;
  elsif old.price is null and old.price_aed is null then
    new.price := coalesce(new.price, new.price_aed);
    new.price_aed := new.price;
  end if;

  -- This also rejects any rounding when copying into numeric(10,2).
  if new.price is distinct from new.price_aed then
    raise exception 'Conflicting product prices. Reload the product and save both price fields together.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke all on function public.kat_sync_product_prices() from public, anon, authenticated;
create trigger kat_sync_product_prices
before insert or update of price, price_aed on public.products
for each row execute function public.kat_sync_product_prices();

alter table public.products add constraint kat_product_prices_match
  check (price is not distinct from price_aed);
