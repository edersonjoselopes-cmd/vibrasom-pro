-- ============================================================================
-- VibraSom PRO — Schema Supabase (Autenticação, Assinaturas e Cotas IA)
-- Cole e execute este script inteiro no SQL Editor do seu projeto Supabase.
-- O script é idempotente: pode ser reexecutado com segurança.
-- ============================================================================

-- 1. Tabela de perfis de usuário e assinatura
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  subscription_status text not null default 'inactive' check (subscription_status in ('active', 'inactive', 'canceled', 'past_due')),
  plan_cycle text check (plan_cycle is null or plan_cycle in ('mensal', 'anual')),
  current_period_end timestamptz,
  payment_provider text,
  ai_daily_count integer not null default 0,
  ai_last_used_date date,
  updated_at timestamptz not null default now()
);

-- Índice para busca rápida case-insensitive por e-mail (usado pelo webhook)
create index if not exists idx_profiles_email_lower on public.profiles (lower(email));

-- 2. Tabela de assinaturas pendentes (quando o cliente compra ANTES de criar conta)
create table if not exists public.pending_subscriptions (
  email text primary key,
  plan_cycle text check (plan_cycle is null or plan_cycle in ('mensal', 'anual')),
  current_period_end timestamptz,
  payment_provider text,
  created_at timestamptz not null default now()
);

-- 3. Trigger para manter updated_at sempre atualizado em profiles
create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_profiles_updated_at();

-- 4. Trigger automático ao cadastrar usuário no Supabase Auth
--    Se o e-mail já existir em pending_subscriptions, já ativa o plano PRO!
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_full_name text;
  v_pending record;
begin
  v_email := lower(trim(coalesce(new.email, '')));
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), '');

  select email, plan_cycle, current_period_end, payment_provider
    into v_pending
    from public.pending_subscriptions
   where lower(email) = v_email
   limit 1;

  if found then
    insert into public.profiles (
      id,
      email,
      full_name,
      plan,
      subscription_status,
      plan_cycle,
      current_period_end,
      payment_provider,
      updated_at
    )
    values (
      new.id,
      v_email,
      v_full_name,
      'pro',
      'active',
      coalesce(v_pending.plan_cycle, 'mensal'),
      v_pending.current_period_end,
      v_pending.payment_provider,
      now()
    )
    on conflict (id) do nothing;

    delete from public.pending_subscriptions where lower(email) = v_email;
  else
    insert into public.profiles (
      id,
      email,
      full_name,
      plan,
      subscription_status,
      updated_at
    )
    values (
      new.id,
      v_email,
      v_full_name,
      'free',
      'inactive',
      now()
    )
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 5. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.pending_subscriptions enable row level security;

-- Remove policies antigas antes de recriar (idempotente)
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_delete_own" on public.profiles;

-- Apenas leitura do próprio perfil para usuários autenticados.
-- IMPORTANTE: Sem policies de INSERT/UPDATE/DELETE para anon/authenticated.
-- Apenas o backend (service_role) e o trigger security definer podem alterar plan/status.
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Nenhuma policy pública em pending_subscriptions:
-- acesso exclusivo do backend (service_role) e do trigger handle_new_user().

-- Reforça privilégios mínimos (garante que usuários comuns não alterem colunas sensíveis)
revoke insert, update, delete on table public.profiles from anon, authenticated;
revoke all on table public.pending_subscriptions from anon, authenticated;
grant select on table public.profiles to authenticated;
