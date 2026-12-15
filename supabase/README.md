# Supabase — امنیت و RLS

این پوشه policyهای امنیتی پایگاه‌داده‌ی پروژه را نگه می‌دارد.

> **چرا مهم است:** کل سایت (عمومی و پنل ادمین) از مرورگر با `PUBLIC_SUPABASE_ANON_KEY`
> به Supabase وصل می‌شود. این کلید عمومی است و در JS سایت قابل دیدن است.
> چک‌کردن session در صفحات `/admin/*` فقط یک redirect سمت مرورگر است و قابل دور زدن.
> **تنها مرز امنیتی واقعی، RLS است.**

## فایل‌ها

- `rls-policies.sql` — ساخت `admin_users` + تابع `is_admin()` + فعال‌کردن RLS و
  تعریف policy برای همه‌ی جداول (`leads`, `products`, `product_images`,
  `product_branch_availability`, `brands`, `site_texts`, `site_images`, `branches`).

## ترتیب اجرا (یک‌بار)

1. در Supabase Dashboard → **SQL Editor**، محتوای `rls-policies.sql` را اجرا کن.
2. در همان فایل، بخش «افزودن ادمین» را با ایمیل واقعی خودت از کامنت خارج و اجرا کن:
   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'YOUR_ADMIN_EMAIL@example.com'
   on conflict (user_id) do nothing;
   ```
3. در **Authentication → Sign In / Providers**، ثبت‌نام عمومی را خاموش کن
   (وگرنه هر کسی می‌تواند حساب بسازد).

## مدل دسترسی

| جدول | کاربر ناشناس (anon) | ادمین (`admin_users`) |
|------|---------------------|------------------------|
| `leads` | فقط INSERT | SELECT / UPDATE / DELETE |
| `products` | SELECT ردیف‌های `status='active'` | کامل |
| `product_images` | SELECT تصاویر محصولات active | کامل |
| `product_branch_availability` | SELECT موجودی محصولات active | کامل |
| `brands` | SELECT `is_active=true` | کامل |
| `site_texts` | SELECT `is_active=true` | کامل |
| `site_images` | SELECT `is_active=true` | کامل |
| `branches` | هیچ | کامل |

## تست بعد از اجرا

با anon key باید بتوانی محصول active بخوانی و لید ثبت کنی، ولی **نباید** بتوانی
`leads` را بخوانی یا محصول/متن/تصویر را تغییر دهی.

بررسی فعال‌بودن RLS روی همه‌ی جداول:
```sql
select relname, relrowsecurity
from pg_class
where relkind = 'r' and relnamespace = 'public'::regnamespace
order by relname;
```
هر جدولی که `relrowsecurity = false` باشد هنوز باز است.

> ⚠️ نام ستون‌ها در `rls-policies.sql` (`product_id`, `status`, `source`, `is_active`)
> باید با schema واقعی جداولت مطابق باشد. قبل از اجرا بررسی کن.

### Dubai oil catalogue and admin panel

The Dubai Oils panel at `/admin/dubai-oils/` manages the existing Castrol range
without writing to tyre, rim or order tables. The migration seeds the original
16 products, including the same addresses and bottle prices, with stock left
unverified. Only the explicitly approved snapshot is readable anonymously.
Exact quantities and drafts are private. An empty quantity means “confirm”,
not zero. The shop's published bottle price excludes labour and the filter.

Rollout: apply the Dubai oil migration to the target database **before**
merging or deploying this code to production. Verify the anonymous snapshot
contains all 16 original products without the `draft` or `updated_at`
columns. Netlify production uses the database snapshot during static builds;
if the data read or validation fails, the build stops instead of replacing
live pages with stale fallback prices. Deploy previews use the seed catalogue
and disable edits by default. A draft does not change prices on the public
site. “Apply to site” requests the existing admin-authorized Netlify rebuild;
a successful request does not confirm the deployment. Recheck the product,
filter page, price guide and structured price in EN and AR after rollout.

Rollback: redeploy the last verified site version to restore former behaviour.
Leave the new table in place so no draft or approved records are lost; do not
delete the migration or table as a rollback step.

### Existing service pages in the admin panel

The Services admin section edits an optional search title, description and a
customer note per existing service page in English and Arabic. It does not
create services, edit prices, modify workshop availability, alter WhatsApp
routing or change booking forms. The Dubai Oils catalogue is separate.
Blank fields preserve the original site-managed values in that language.
Saving a draft never changes the site. Applying a page or restoring its
original content uses the existing admin-authenticated Netlify rebuild.
"Build requested" is not confirmation of publication.

Apply the service content migration before the production deploy. It creates
16 management records with no approved overrides. Check that the anonymous
read sees no rows at rollout and cannot read drafts. Optionally verify the 32
localized routes before and after deploying. Build previews disable editing.
If the production snapshot cannot be read or validated, the build fails rather
than dropping previously approved changes. To roll back the manager, restore
the previous site deploy; retain the management records and drafts.
