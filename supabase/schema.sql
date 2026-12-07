create extension if not exists pgcrypto;

create table if not exists public.guest_invitations (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  pin_hash text not null,
  guest_name text not null,
  device_hash text,
  pin_attempts smallint not null default 0 check (pin_attempts >= 0),
  locked_until timestamptz,
  activated_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists guest_invitations_created_at_idx
  on public.guest_invitations (created_at desc);

alter table public.guest_invitations enable row level security;
revoke all on table public.guest_invitations from anon, authenticated;
grant all on table public.guest_invitations to service_role;
