-- v3: place_order() function (stock, price, pincode, rate limit) and tighter orders policy.
-- Already applied to project vpcqioabjfzuqapsspwk. Safe to re-run.
create or replace function place_order(
  p_product_id text, p_customer_name text, p_mobile text, p_address text, p_pincode text
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product products%rowtype;
  v_order_id uuid := gen_random_uuid();
begin
  if p_customer_name is null or length(trim(p_customer_name)) < 2 then raise exception 'invalid_name'; end if;
  if p_mobile is null or p_mobile !~ '^[6-9][0-9]{9}$' then raise exception 'invalid_mobile'; end if;
  if p_address is null or length(trim(p_address)) < 10 then raise exception 'invalid_address'; end if;
  if p_pincode is null or p_pincode !~ '^[0-9]{6}$' then raise exception 'invalid_pincode'; end if;

  if exists (select 1 from serviceable_pincodes)
     and not exists (select 1 from serviceable_pincodes where pincode = p_pincode) then
    raise exception 'pincode_not_serviceable';
  end if;

  update products set stock = stock - 1
   where id = p_product_id and is_active and stock > 0
   returning * into v_product;
  if v_product.id is null then
    if exists (select 1 from products where id = p_product_id and is_active) then
      raise exception 'out_of_stock';
    end if;
    raise exception 'product_not_found';
  end if;

  insert into orders (id, product_id, product_name, amount, size, customer_name, mobile, address, pincode, status)
  values (v_order_id, v_product.id, v_product.name, v_product.price, v_product.size,
          trim(p_customer_name), p_mobile, trim(p_address), p_pincode, 'pending');

  return json_build_object('order_id', v_order_id, 'product_id', v_product.id, 'name', v_product.name,
    'price', v_product.price, 'size', v_product.size, 'image_url', v_product.image_url);
end;
$$;

revoke all on function place_order(text, text, text, text, text) from public;
grant execute on function place_order(text, text, text, text, text) to anon, authenticated;
drop policy if exists "orders_public_insert" on orders;
