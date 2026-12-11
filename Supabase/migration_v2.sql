-- Run this in Supabase SQL Editor after schema.sql (adds category and badge to products)
alter table products add column if not exists category text not null default '';
alter table products add column if not exists badge text not null default '';
