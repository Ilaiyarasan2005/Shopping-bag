-- v4: optional original price for strikethrough and % off display
alter table products add column if not exists original_price integer
  check (original_price is null or original_price >= 0);
