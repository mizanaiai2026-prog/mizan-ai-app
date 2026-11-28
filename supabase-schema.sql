-- =========================================================
-- Mizan AI Android SaaS - Complete Supabase Schema
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor
-- =========================================================

create extension if not exists "pgcrypto";

-- 1. جدول الملفات الشخصية (Profiles)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text default 'مستخدم ميزان',
  role text not null default 'user' check (role in ('user', 'admin')),
  plan text not null default 'free' check (plan in ('free', 'plus')),
  currency text not null default 'EGP',
  monthly_budget numeric not null default 15000,
  ai_requests_used integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. جدول المعاملات المالية (Transactions)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric not null check (amount > 0),
  category text not null default 'عام',
  note text default '',
  wallet text not null default 'كاش',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 3. جدول أهداف الادخار (Goals)
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  target_amount numeric not null check (target_amount > 0),
  saved_amount numeric not null default 0,
  created_at timestamptz not null default now()
);

-- 4. جدول طلبات الترقية (Manual / Test / Play Store Records)
create table if not exists public.manual_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text not null,
  plan text not null default 'plus',
  method text not null default 'Google Play',
  amount numeric not null default 99,
  reference_number text default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

-- =========================================================
-- تفعيل Row Level Security (RLS)
-- =========================================================
alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.goals enable row level security;
alter table public.manual_payments enable row level security;

-- منح الصلاحيات الكاملة لـ service_role (لمنع خطأ permission denied في لوحة الإدارة)
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select, insert, update, delete on public.profiles, public.transactions, public.goals, public.manual_payments to authenticated;

-- سياسات profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- سياسات transactions
drop policy if exists "transactions_all_own" on public.transactions;
create policy "transactions_all_own" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- سياسات goals
drop policy if exists "goals_all_own" on public.goals;
create policy "goals_all_own" on public.goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- سياسات manual_payments
drop policy if exists "payments_select_own" on public.manual_payments;
create policy "payments_select_own" on public.manual_payments
  for select using (auth.uid() = user_id);

drop policy if exists "payments_insert_own" on public.manual_payments;
create policy "payments_insert_own" on public.manual_payments
  for insert with check (auth.uid() = user_id);

-- =========================================================
-- Trigger لإنشاء البروفايل تلقائياً عند تسجيل أي مستخدم جديد
-- =========================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, plan)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', 'مستخدم ميزان'),
    'user',
    'free'
  )
  on conflict (id) do update
  set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
