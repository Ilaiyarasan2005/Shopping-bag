-- =========================================================
-- Shopping Bag: database, security and storage setup
-- Run this whole file in Supabase > SQL Editor
-- =========================================================

-- 1. TABLES
create table if not exists products (
  id          text primary key,              -- e.g. P1023 (admin decides)
  name        text not null,
  description text default '',
  price       integer not null check (price >= 0),
  size        text default '',
  stock       integer not null default 0 check (stock >= 0),
  image_url   text default '',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists orders (
  id            uuid primary key,            -- generated in the browser
  product_id    text references products(id) on delete set null,
  product_name  text,                        -- snapshot at order time
  amount        integer,
  size          text,
  customer_name text not null,
  mobile        text not null,
  address       text not null,
  pincode       text not null,
  status        text not null default 'pending'
                check (status in ('pending','confirmed','packed','delivered','cancelled')),
  created_at    timestamptz not null default now()
);

create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists serviceable_pincodes (
  pincode text primary key check (pincode ~ '^[0-9]{6}$')
);

-- 2. ADMIN CHECK FUNCTION
create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- 3. ROW LEVEL SECURITY
alter table products            enable row level security;
alter table orders              enable row level security;
alter table admins              enable row level security;
alter table serviceable_pincodes enable row level security;

-- products: public can read active items; only admin can write
create policy "products_public_read" on products
  for select using (is_active = true or is_admin());
create policy "products_admin_insert" on products
  for insert with check (is_admin());
create policy "products_admin_update" on products
  for update using (is_admin()) with check (is_admin());
create policy "products_admin_delete" on products
  for delete using (is_admin());

-- orders: anyone can place an order (as pending); only admin can read/update/delete
create policy "orders_public_insert" on orders
  for insert with check (status = 'pending');
create policy "orders_admin_select" on orders
  for select using (is_admin());
create policy "orders_admin_update" on orders
  for update using (is_admin()) with check (is_admin());
create policy "orders_admin_delete" on orders
  for delete using (is_admin());

-- admins table: no policies, so nobody can read or change it from the browser

-- serviceable pincodes: public can read (for the checkout check), only admin can write
create policy "pin_public_read" on serviceable_pincodes
  for select using (true);
create policy "pin_admin_write" on serviceable_pincodes
  for all using (is_admin()) with check (is_admin());

-- 4. STORAGE: product images bucket
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do nothing;

create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'products');
create policy "product_images_admin_insert" on storage.objects
  for insert with check (bucket_id = 'products' and is_admin());
create policy "product_images_admin_update" on storage.objects
  for update using (bucket_id = 'products' and is_admin());
create policy "product_images_admin_delete" on storage.objects
  for delete using (bucket_id = 'products' and is_admin());

-- =========================================================
-- AFTER RUNNING THIS:
-- 1. Supabase > Authentication > Users > "Add user" (create the admin email + password).
--    Turn OFF public signups in Authentication > Providers > Email.
-- 2. Copy that user's UID and run:
--    insert into admins (user_id) values ('PASTE-USER-UID-HERE');
-- =========================================================
