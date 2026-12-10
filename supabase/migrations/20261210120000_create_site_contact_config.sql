-- Public, read-only configuration for the Synapse website.
-- Contact and payment values are deliberately excluded from Git history.
-- Populate the single row privately in the Supabase SQL Editor after applying this schema.

create table if not exists public.site_contact_config (
  id text primary key check (id = 'synapse'),
  coordinator_1_name text not null,
  coordinator_1_phone text not null,
  coordinator_2_name text not null,
  coordinator_2_phone text not null,
  faculty_coordinator_name text not null,
  faculty_coordinator_role text not null,
  faculty_coordinator_linkedin text,
  contact_email text not null,
  instagram_url text,
  whatsapp_group_url text,
  upi_id text not null,
  upi_payee_name text not null,
  payment_qr_url text not null,
  updated_at timestamptz not null default now()
);

alter table public.site_contact_config enable row level security;

revoke all on table public.site_contact_config from anon, authenticated;
grant select on table public.site_contact_config to anon, authenticated;

drop policy if exists "Public can read Synapse contact configuration"
  on public.site_contact_config;

create policy "Public can read Synapse contact configuration"
  on public.site_contact_config
  for select
  to anon, authenticated
  using (id = 'synapse');
