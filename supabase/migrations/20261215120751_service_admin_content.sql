-- Only existing service pages. Publishing a null snapshot restores the current site copy.
create function public.kat_valid_service_copy(value jsonb)
returns boolean language sql immutable security invoker set search_path = '' as $$
select case when jsonb_typeof(value) is distinct from 'object' then false else
  value ?& array['title','description','note'] and not exists (
    select 1 from jsonb_each(value) as field(key, pair)
    where case
      when jsonb_typeof(pair) is distinct from 'array' then true
      when jsonb_array_length(pair) <> 2 then true
      else key not in ('title','description','note') or exists (
        select 1 from jsonb_array_elements(pair) as entry(line)
        where jsonb_typeof(line) is distinct from 'string'
          or char_length(line #>> '{}') > case key when 'title' then 85 when 'description' then 185 else 450 end
      )
    end
  ) end
$$;

create table public.service_page_content (
  path text primary key,
  draft jsonb not null default '{"title":["",""],"description":["",""],"note":["",""]}' check (public.kat_valid_service_copy(draft)),
  published jsonb check (published is null or public.kat_valid_service_copy(published)),
  updated_at timestamptz not null default clock_timestamp()
);
create function public.kat_stamp_service_copy()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 new.updated_at := clock_timestamp();
 return new;
end
$$;
create trigger kat_stamp_service_copy before update on public.service_page_content
for each row execute function public.kat_stamp_service_copy();

alter table public.service_page_content enable row level security;
revoke all on public.service_page_content from public, anon, authenticated;
grant select(path,published) on public.service_page_content to anon;
grant select on public.service_page_content to authenticated;
grant update(draft,published) on public.service_page_content to authenticated;

create policy service_copy_public on public.service_page_content for select to anon using(published is not null);
create policy service_copy_admin_read on public.service_page_content for select to authenticated using((select public.is_admin()) is true);
create policy service_copy_admin_write on public.service_page_content for update to authenticated
  using((select public.is_admin()) is true) with check((select public.is_admin()) is true);
revoke execute on function public.kat_valid_service_copy(jsonb) from public,anon;
grant execute on function public.kat_valid_service_copy(jsonb) to authenticated;
revoke execute on function public.kat_stamp_service_copy() from public,anon,authenticated;

-- Seed only admin records, with no public override or new service claim.
insert into public.service_page_content(path) values
('/car-service-dubai/'),
('/car-service-dubai/engine-repair/'),
('/car-service-dubai/gearbox-repair/'),
('/car-service-dubai/suspension/'),
('/car-service-dubai/ac-repair/'),
('/car-service-dubai/brakes/'),
('/car-service-dubai/oil-filter/'),
('/car-service-dubai/electrical-diagnostics/'),
('/car-service-dubai/scheduled-maintenance/'),
('/car-battery-dubai/'),
('/mobile-tyre-fitting-dubai/'),
('/wheel-alignment-dubai/'),
('/wheel-balancing-dubai/'),
('/mobile-tyre-fitting-sharjah/'),
('/wheel-alignment-sharjah/'),
('/wheel-balancing-sharjah/');
