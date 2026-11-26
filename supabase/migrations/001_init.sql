-- RiskLog MVP 1.0: Skema PostgreSQL, RLS, Trigger Profil, dan Storage Bucket

create extension if not exists "pgcrypto";

-- 1. Tabel trading_profiles
create table if not exists public.trading_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  initial_balance numeric(12,2) not null default 1000.00 check (initial_balance >= 0),
  account_type text not null default 'standard' check (account_type in ('standard', 'cent')),
  default_risk_pct numeric(4,2) not null default 1.00 check (default_risk_pct > 0 and default_risk_pct <= 100),
  max_daily_loss_pct numeric(4,2) not null default 3.00 check (max_daily_loss_pct > 0 and max_daily_loss_pct <= 100),
  updated_at timestamptz not null default now()
);

-- 2. Tabel trades
create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  instrument text not null,
  direction text not null check (direction in ('BUY', 'SELL')),
  entry_price numeric(12,5) not null,
  stop_loss numeric(12,5) not null,
  take_profit numeric(12,5),
  lot_size numeric(8,2) not null check (lot_size >= 0),
  risk_amount numeric(12,2) not null default 0,
  rr_ratio numeric(6,2) not null default 0,
  status text not null default 'planned' check (status in ('planned', 'running', 'win', 'loss', 'breakeven')),
  pnl_amount numeric(12,2),
  session text not null default 'london' check (session in ('asian', 'london', 'new_york', 'overlap')),
  news_tag text not null default 'none' check (news_tag in ('none', 'cpi', 'nfp', 'fomc', 'retail_sales', 'other')),
  emotion_tag text not null default 'disciplined' check (emotion_tag in ('disciplined', 'fomo', 'revenge', 'hesitant', 'early_close')),
  notes text not null default '',
  chart_image_url text,
  traded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists trades_user_traded_idx on public.trades (user_id, traded_at desc);

-- 3. Row Level Security (RLS)
alter table public.trading_profiles enable row level security;
alter table public.trades enable row level security;

create policy "Users can view own profile"
  on public.trading_profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.trading_profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.trading_profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can view own trades"
  on public.trades for select
  using (auth.uid() = user_id);

create policy "Users can insert own trades"
  on public.trades for insert
  with check (auth.uid() = user_id);

create policy "Users can update own trades"
  on public.trades for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own trades"
  on public.trades for delete
  using (auth.uid() = user_id);

-- 4. Buat trading_profiles otomatis saat user baru mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.trading_profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 5. Storage bucket untuk screenshot chart (maks 2 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'trade-charts',
  'trade-charts',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

create policy "Users can upload own chart images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'trade-charts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own chart images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'trade-charts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Public read access for chart images"
  on storage.objects for select
  using (bucket_id = 'trade-charts');
