-- v5: quantity support. Already applied to project vpcqioabjfzuqapsspwk.
alter table orders add column if not exists quantity integer not null default 1 check (quantity >= 1);
-- place_order now takes p_quantity (default 1); see the project SQL history for the full function.
