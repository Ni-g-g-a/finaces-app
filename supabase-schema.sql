-- Run this entire file in Supabase → SQL Editor → New query

-- BUCKETS
create table buckets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  icon text default '💼',
  color text default '#10b981',
  target_amount numeric(12,2),
  current_amount numeric(12,2) default 0,
  created_at timestamptz default now()
);

alter table buckets enable row level security;
create policy "Users see own buckets" on buckets for all using (auth.uid() = user_id);

-- TRANSACTIONS
create table transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  bucket_id uuid references buckets(id) on delete set null,
  amount numeric(12,2) not null,
  type text check (type in ('income','expense')) not null,
  description text,
  merchant text,
  date date not null,
  source text check (source in ('manual','csv','receipt')) default 'manual',
  mbank_id text,
  created_at timestamptz default now()
);

create unique index transactions_mbank_id_user_idx on transactions(user_id, mbank_id) where mbank_id is not null;

alter table transactions enable row level security;
create policy "Users see own transactions" on transactions for all using (auth.uid() = user_id);

-- FUNCTION: adjust bucket balance atomically
create or replace function adjust_bucket_balance(p_bucket_id uuid, p_delta numeric)
returns void language sql security definer as $$
  update buckets
  set current_amount = current_amount + p_delta
  where id = p_bucket_id;
$$;
