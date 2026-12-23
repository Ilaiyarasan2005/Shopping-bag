-- =====================================================================
-- Shopping Bag: complete database setup (single file)
--
-- Run this whole file once in: Supabase > SQL Editor > New query > Run.
-- Safe to run again on an existing project: it only adds or replaces.
--
-- After running:
--   1. Authentication > Users > Add user (admin email + password, Auto Confirm ON)
--   2. insert into admins (user_id) values ('<that user UID>');
--   3. Authentication > Providers > Email: turn public sign-ups OFF
--   4. Authentication > Providers > Email > Password security: turn leaked password protection ON
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------------------------

create table if not exists products (
  id            text primary key,
  name          text not null,
  description   text default '',
  price         integer not null check (price >= 0),
  original_price integer check (original_price is null or original_price >= 0),
  size          text default '',
  stock         integer not null default 0 check (stock >= 0),
  image_url     text default '',
  category      text not null default '',
  badge         text not null default '',
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

-- Columns added in later versions (safe on existing projects)
alter table products add column if not exists original_price integer;
alter table products add column if not exists category text not null default '';
alter table products add column if not exists badge text not null default '';

alter table products drop constraint if exists products_original_price_check;
alter table products add constraint products_original_price_check
  check (original_price is null or original_price >= 0);

alter table products drop constraint if exists products_id_format;
alter table products add constraint products_id_format
  check (id ~ '^[A-Za-z0-9_-]{1,40}$');

create table if not exists orders (
  id            uuid primary key,
  product_id    text references products(id) on delete set null,
  product_name  text,
  amount        integer,                      -- order total (unit price x quantity)
  quantity      integer not null default 1 check (quantity >= 1),
  size          text,
  customer_name text not null,
  mobile        text not null,
  address       text not null,
  pincode       text not null,
  status        text not null default 'pending'
                check (status in ('pending','confirmed','packed','delivered','cancelled')),
  created_at    timestamptz not null default now()
);

alter table orders add column if not exists quantity integer not null default 1;

create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists serviceable_pincodes (
  pincode text primary key check (pincode ~ '^[0-9]{6}$')
);


-- ---------------------------------------------------------------------
-- 2. ADMIN CHECK (used by row-level security and by the admin screen)
-- ---------------------------------------------------------------------

create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;


-- ---------------------------------------------------------------------
-- 3. ROW-LEVEL SECURITY
-- ---------------------------------------------------------------------

alter table products             enable row level security;
alter table orders               enable row level security;
alter table admins               enable row level security;
alter table serviceable_pincodes enable row level security;

-- products: anyone reads active products; only admins write
drop policy if exists "products_public_read"  on products;
drop policy if exists "products_admin_insert" on products;
drop policy if exists "products_admin_update" on products;
drop policy if exists "products_admin_delete" on products;

create policy "products_public_read" on products
  for select using (is_active = true or is_admin());
create policy "products_admin_insert" on products
  for insert with check (is_admin());
create policy "products_admin_update" on products
  for update using (is_admin()) with check (is_admin());
create policy "products_admin_delete" on products
  for delete using (is_admin());

-- orders: customers cannot read or insert directly (they use place_order);
-- only admins read, update and delete
drop policy if exists "orders_public_insert" on orders;
drop policy if exists "orders_admin_select"  on orders;
drop policy if exists "orders_admin_update"  on orders;
drop policy if exists "orders_admin_delete"  on orders;

create policy "orders_admin_select" on orders
  for select using (is_admin());
create policy "orders_admin_update" on orders
  for update using (is_admin()) with check (is_admin());
create policy "orders_admin_delete" on orders
  for delete using (is_admin());

-- admins: no policies, so nobody can read or change it from the browser.
-- Only the security-definer function above reads it.

-- serviceable pincodes: anyone reads (checkout check); only admins write
drop policy if exists "pin_public_read" on serviceable_pincodes;
drop policy if exists "pin_admin_write" on serviceable_pincodes;

create policy "pin_public_read" on serviceable_pincodes
  for select using (true);
create policy "pin_admin_write" on serviceable_pincodes
  for all using (is_admin()) with check (is_admin());


-- ---------------------------------------------------------------------
-- 4. ORDER PLACEMENT (called by the checkout page)
--    Validates input, pincode, size and stock, reduces stock,
--    reads the real price from the database, and saves the order.
--    products.size holds the sizes offered, comma separated (e.g. "S,M,L").
-- ---------------------------------------------------------------------

drop function if exists place_order(text, text, text, text, text);
drop function if exists place_order(text, text, text, text, text, integer);

create or replace function place_order(
  p_product_id    text,
  p_customer_name text,
  p_mobile        text,
  p_address       text,
  p_pincode       text,
  p_quantity      integer default 1,
  p_size          text default null
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product products%rowtype;
  v_order_id uuid := gen_random_uuid();
  v_total integer;
  v_size text := nullif(trim(coalesce(p_size, '')), '');
  v_matched boolean := false;
  v_option text;
begin
  if p_customer_name is null or length(trim(p_customer_name)) < 2 then raise exception 'invalid_name'; end if;
  if p_mobile is null or p_mobile !~ '^[6-9][0-9]{9}$' then raise exception 'invalid_mobile'; end if;
  if p_address is null or length(trim(p_address)) < 10 then raise exception 'invalid_address'; end if;
  if p_pincode is null or p_pincode !~ '^[0-9]{6}$' then raise exception 'invalid_pincode'; end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 20 then raise exception 'invalid_quantity'; end if;

  -- Delivery area check: only enforced when pincodes have been added
  if exists (select 1 from serviceable_pincodes)
     and not exists (select 1 from serviceable_pincodes where pincode = p_pincode) then
    raise exception 'pincode_not_serviceable';
  end if;

  select * into v_product from products where id = p_product_id and is_active;
  if v_product.id is null then raise exception 'product_not_found'; end if;

  -- Size check: the chosen size must be one of the sizes the product offers
  if coalesce(trim(v_product.size), '') = '' then
    v_size := null;
  else
    if v_size is null then raise exception 'invalid_size'; end if;
    for v_option in select trim(x) from unnest(string_to_array(v_product.size, ',')) as x loop
      if lower(v_option) = lower(v_size) then
        v_size := v_option;
        v_matched := true;
        exit;
      end if;
    end loop;
    if not v_matched then raise exception 'invalid_size'; end if;
  end if;

  -- Atomic stock reduction (fails if stock is not enough)
  update products set stock = stock - p_quantity
   where id = p_product_id and stock >= p_quantity;
  if not found then raise exception 'out_of_stock'; end if;

  v_total := v_product.price * p_quantity;

  insert into orders (id, product_id, product_name, amount, size,
                      customer_name, mobile, address, pincode, status, quantity)
  values (v_order_id, v_product.id, v_product.name, v_total, v_size,
          trim(p_customer_name), p_mobile, trim(p_address), p_pincode, 'pending', p_quantity);

  return json_build_object(
    'order_id',   v_order_id,
    'product_id', v_product.id,
    'name',       v_product.name,
    'price',      v_product.price,
    'quantity',   p_quantity,
    'total',      v_total,
    'size',       v_size,
    'image_url',  v_product.image_url
  );
end;
$$;

revoke all on function place_order(text, text, text, text, text, integer, text) from public;
grant execute on function place_order(text, text, text, text, text, integer, text) to anon, authenticated;


-- ---------------------------------------------------------------------
-- 5. PRODUCT IMAGES (storage bucket)
--    Public read, admin-only write, JPG/PNG/WebP/GIF, max 5 MB
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product_images_public_read"   on storage.objects;
drop policy if exists "product_images_admin_insert"  on storage.objects;
drop policy if exists "product_images_admin_update"  on storage.objects;
drop policy if exists "product_images_admin_delete"  on storage.objects;

create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'products');
create policy "product_images_admin_insert" on storage.objects
  for insert with check (bucket_id = 'products' and is_admin());
create policy "product_images_admin_update" on storage.objects
  for update using (bucket_id = 'products' and is_admin());
create policy "product_images_admin_delete" on storage.objects
  for delete using (bucket_id = 'products' and is_admin());


-- ---------------------------------------------------------------------
-- 6. HARDENING
-- ---------------------------------------------------------------------

-- A helper from the Supabase template should not be callable through the public API
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'rls_auto_enable') then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;


-- ---------------------------------------------------------------------
-- 7. HOMEPAGE BANNERS
--    The newest active banner is shown on the homepage.
--    Public read; admin-only write. Images: JPG/PNG/WebP/GIF, max 5 MB.
-- ---------------------------------------------------------------------

create table if not exists banners (
  id          uuid primary key default gen_random_uuid(),
  image_url   text not null check (image_url ~ '^https://'),
  title       text not null default '',
  link_url    text not null default '' check (link_url = '' or link_url ~ '^https://'),
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

alter table banners enable row level security;

drop policy if exists "banners_public_read" on banners;
drop policy if exists "banners_admin_write" on banners;

create policy "banners_public_read" on banners
  for select using (is_active = true or is_admin());
create policy "banners_admin_write" on banners
  for all using (is_admin()) with check (is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('banners', 'banners', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "banner_images_public_read"  on storage.objects;
drop policy if exists "banner_images_admin_insert" on storage.objects;
drop policy if exists "banner_images_admin_update" on storage.objects;
drop policy if exists "banner_images_admin_delete" on storage.objects;

create policy "banner_images_public_read" on storage.objects
  for select using (bucket_id = 'banners');
create policy "banner_images_admin_insert" on storage.objects
  for insert with check (bucket_id = 'banners' and is_admin());
create policy "banner_images_admin_update" on storage.objects
  for update using (bucket_id = 'banners' and is_admin());
create policy "banner_images_admin_delete" on storage.objects
  for delete using (bucket_id = 'banners' and is_admin());
<<<<<<< HEAD


-- ---------------------------------------------------------------------
-- 8. MULTI-ITEM ORDERS (Bag / cart checkout)
--    One call places every line of the cart, atomically: if any line
--    fails (stock, size, product), nothing is saved and no stock changes.
--    p_items: [{"product_id":"P1023","quantity":2,"size":"M"}, ...]
-- ---------------------------------------------------------------------

alter table orders add column if not exists order_group uuid;

drop function if exists place_order_cart(text, text, text, text, jsonb);

create or replace function place_order_cart(
  p_customer_name text,
  p_mobile        text,
  p_address       text,
  p_pincode       text,
  p_items         jsonb
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group uuid := gen_random_uuid();
  v_item jsonb;
  v_product products%rowtype;
  v_qty integer;
  v_size text;
  v_option text;
  v_matched boolean;
  v_lines jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_count integer;
  v_line_total integer;
begin
  if p_customer_name is null or length(trim(p_customer_name)) < 2 then raise exception 'invalid_name'; end if;
  if p_mobile is null or p_mobile !~ '^[6-9][0-9]{9}$' then raise exception 'invalid_mobile'; end if;
  if p_address is null or length(trim(p_address)) < 10 then raise exception 'invalid_address'; end if;
  if p_pincode is null or p_pincode !~ '^[0-9]{6}$' then raise exception 'invalid_pincode'; end if;

  if jsonb_typeof(p_items) <> 'array' then raise exception 'invalid_items'; end if;
  v_count := jsonb_array_length(p_items);
  if v_count < 1 or v_count > 20 then raise exception 'invalid_items'; end if;

  if exists (select 1 from serviceable_pincodes)
     and not exists (select 1 from serviceable_pincodes where pincode = p_pincode) then
    raise exception 'pincode_not_serviceable';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    if coalesce(v_item->>'quantity', '') !~ '^[0-9]+$' then raise exception 'invalid_quantity'; end if;
    v_qty := (v_item->>'quantity')::integer;
    if v_qty < 1 or v_qty > 20 then raise exception 'invalid_quantity'; end if;

    select * into v_product from products
     where id = v_item->>'product_id' and is_active;
    if v_product.id is null then raise exception 'product_not_found'; end if;

    -- Size: must be one of the sizes the product offers
    v_size := nullif(trim(coalesce(v_item->>'size', '')), '');
    if coalesce(trim(v_product.size), '') = '' then
      v_size := null;
    else
      if v_size is null then raise exception 'invalid_size'; end if;
      v_matched := false;
      for v_option in select trim(x) from unnest(string_to_array(v_product.size, ',')) as x loop
        if lower(v_option) = lower(v_size) then
          v_size := v_option;
          v_matched := true;
          exit;
        end if;
      end loop;
      if not v_matched then raise exception 'invalid_size'; end if;
    end if;

    update products set stock = stock - v_qty
     where id = v_product.id and stock >= v_qty;
    if not found then raise exception 'out_of_stock'; end if;

    v_line_total := v_product.price * v_qty;
    v_total := v_total + v_line_total;

    insert into orders (id, product_id, product_name, amount, size, customer_name, mobile,
                        address, pincode, status, quantity, order_group)
    values (gen_random_uuid(), v_product.id, v_product.name, v_line_total, v_size,
            trim(p_customer_name), p_mobile, trim(p_address), p_pincode, 'pending', v_qty, v_group);

    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id,
      'name',       v_product.name,
      'price',      v_product.price,
      'quantity',   v_qty,
      'size',       v_size,
      'total',      v_line_total
    );
  end loop;

  return json_build_object('group_id', v_group, 'lines', v_lines, 'total', v_total);
end;
$$;

revoke all on function place_order_cart(text, text, text, text, jsonb) from public;
grant execute on function place_order_cart(text, text, text, text, jsonb) to anon, authenticated;
=======
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
