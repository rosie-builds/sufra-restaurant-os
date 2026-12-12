-- سُفرة — Supabase schema
-- نفس شكل البيانات اللي التطبيق بيستخدمه محليًا (IndexedDB / Dexie).
-- شغّل الملف ده في SQL Editor في مشروع Supabase، وبعدين شغّل seed.sql لو عايز نفس بيانات الديمو.

create extension if not exists "pgcrypto";

-- ---------- categories ----------
create table if not exists public.categories (
  id          text primary key,
  name_ar     text not null,
  name_en     text not null,
  sort        int  not null default 1,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- menu items ----------
create table if not exists public.menu_items (
  id          text primary key,
  category_id text not null references public.categories(id) on delete cascade,
  name_ar     text not null,
  name_en     text not null,
  desc_ar     text not null default '',
  desc_en     text not null default '',
  price       numeric(10,2) not null check (price >= 0),
  available   boolean not null default true,
  popular     boolean not null default false,
  prep        int not null default 10,
  created_at  timestamptz not null default now()
);
create index if not exists menu_items_category_idx on public.menu_items(category_id);

-- ---------- dining tables ----------
create table if not exists public.dining_tables (
  id        text primary key,
  label     text not null,
  zone_ar   text not null default 'الصالة',
  zone_en   text not null default 'Main hall',
  seats     int  not null default 4,
  token     text not null unique,          -- اللي بيتحط في الـ QR: /t/<token>
  status    text not null default 'free' check (status in ('free','occupied')),
  created_at timestamptz not null default now()
);

-- ---------- orders (ticket = دورة واحدة للمطبخ) ----------
create table if not exists public.orders (
  id         uuid primary key default gen_random_uuid(),
  code       text not null,
  table_id   text not null references public.dining_tables(id) on delete restrict,
  guests     int  not null default 2,
  lines      jsonb not null default '[]'::jsonb,   -- [{itemId,nameAr,nameEn,price,qty,note}]
  status     text not null default 'new'
             check (status in ('new','preparing','ready','served','closed')),
  note       text not null default '',
  subtotal   numeric(10,2) not null default 0,
  tax        numeric(10,2) not null default 0,
  service    numeric(10,2) not null default 0,
  total      numeric(10,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at  timestamptz
);
create index if not exists orders_status_idx  on public.orders(status);
create index if not exists orders_table_idx   on public.orders(table_id);
create index if not exists orders_closed_idx  on public.orders(closed_at desc);

-- ---------- waiter / bill calls ----------
create table if not exists public.waiter_calls (
  id         uuid primary key default gen_random_uuid(),
  table_id   text not null references public.dining_tables(id) on delete cascade,
  type       text not null check (type in ('waiter','bill')),
  status     text not null default 'open' check (status in ('open','done')),
  created_at timestamptz not null default now(),
  done_at    timestamptz
);
create index if not exists calls_status_idx on public.waiter_calls(status);

-- ---------- settings (row واحدة) ----------
create table if not exists public.settings (
  id           text primary key default 'app',
  name_ar      text not null default 'سُفرة',
  name_en      text not null default 'Sufra',
  tagline_ar   text not null default '',
  tagline_en   text not null default '',
  phone        text not null default '',
  address_ar   text not null default '',
  address_en   text not null default '',
  currency     text not null default 'EGP',
  symbol       text not null default 'ج.م',
  tax_rate     numeric(5,4) not null default 0.14,
  service_rate numeric(5,4) not null default 0.10
);

-- ---------- realtime (شاشة المطبخ ولوحة التحكم) ----------
alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.waiter_calls;
alter publication supabase_realtime add table public.dining_tables;

-- ---------- RLS ----------
-- النسخة دي بتفترض إن الموظفين مسجلين دخول (authenticated) والعميل بيقرأ منيو عام.
alter table public.categories     enable row level security;
alter table public.menu_items     enable row level security;
alter table public.dining_tables  enable row level security;
alter table public.orders         enable row level security;
alter table public.waiter_calls   enable row level security;
alter table public.settings       enable row level security;

-- المنيو والطاولات: قراءة عامة (العميل على الطاولة)
create policy "public read categories" on public.categories for select using (true);
create policy "public read menu"       on public.menu_items for select using (true);
create policy "public read tables"     on public.dining_tables for select using (true);
create policy "public read settings"   on public.settings for select using (true);

-- الطلبات: العميل يقدّر ينشئ تذكرة ويقرأها، الموظف بيدير الكل
create policy "guest insert order"  on public.orders for insert to anon, authenticated with check (true);
create policy "staff all orders"    on public.orders for all to authenticated using (true) with check (true);
create policy "staff all calls"     on public.waiter_calls for all to authenticated using (true) with check (true);
create policy "guest insert call"   on public.waiter_calls for insert to anon, authenticated with check (true);

-- كتابة المنيو/الطاولات للموظفين بس
create policy "staff write menu"   on public.menu_items for all to authenticated using (true) with check (true);
create policy "staff write cats"   on public.categories for all to authenticated using (true) with check (true);
create policy "staff write tables" on public.dining_tables for all to authenticated using (true) with check (true);
create policy "staff write settings" on public.settings for all to authenticated using (true) with check (true);

-- ملاحظة أمنية: السياسات دي مناسبة لتشغيل داخلي أولي. قبل الإنتاج اضيّق صلاحيات anon
-- (مثلًا: العميل يقرأ المنيو والطاولة بس، ويكتب تذكرة بحد أقصى) ولفّ التعديلات في Edge Function.
