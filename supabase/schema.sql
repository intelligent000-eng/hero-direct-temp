-- Hero.direct PostgreSQL / Supabase Production Schema
-- Mirror of the local SQLite schema in src/lib/db.ts

create table if not exists public.contractors (
  id text primary key,
  business_name text not null,
  city text not null,
  rating numeric(2,1) not null default 4.9,
  review_count integer not null default 0,
  years_in_gta integer not null default 1,
  credential_badge text not null,
  eta_text text not null,
  service_slugs jsonb not null default '[]'::jsonb,
  regions jsonb not null default '[]'::jsonb,
  status text not null default 'verified',
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id text primary key,
  created_at timestamptz not null default now(),
  service_slug text not null,
  service_name text not null,
  sub_task text not null,
  city_slug text not null,
  city_name text not null,
  region text not null,
  postal_code text not null,
  property_type text not null,
  urgency text not null,
  budget_range text not null,
  notes text not null,
  homeowner_name text not null,
  homeowner_phone text not null,
  homeowner_email text not null,
  contact_method text not null check (contact_method in ('Call', 'SMS', 'Email')),
  casl_consent boolean not null default true,
  max_cap integer not null default 3,
  quality_score integer not null default 90
);

create index if not exists idx_leads_region_service on public.leads (region, service_slug, created_at desc);

create table if not exists public.lead_claims (
  id bigserial primary key,
  lead_id text not null references public.leads(id) on delete cascade,
  contractor_id text not null references public.contractors(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  unique (lead_id, contractor_id)
);

create table if not exists public.contractor_applications (
  id text primary key,
  business_name text not null,
  trade_slug text not null,
  primary_region text not null,
  license_number text not null default '',
  contact_email text not null,
  contact_phone text not null,
  fsa_prefixes text not null default '',
  status text not null default 'pending_review',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications_log (
  id text primary key,
  lead_id text references public.leads(id) on delete set null,
  recipient_type text not null check (recipient_type in ('homeowner', 'contractor')),
  recipient_name text not null,
  recipient_contact text not null,
  channel text not null check (channel in ('SMS', 'Email')),
  subject text not null,
  body text not null,
  provider text not null,
  status text not null,
  external_id text,
  created_at timestamptz not null default now()
);

-- Atomic 3-pro cap claim function for Supabase RPC
create or replace function public.claim_lead_slot(p_lead_id text, p_contractor_id text)
returns jsonb
language plpgsql
as $$
declare
  v_max_cap integer;
  v_current_count integer;
begin
  select max_cap into v_max_cap
  from public.leads
  where id = p_lead_id
  for update;

  if v_max_cap is null then
    raise exception 'Lead not found';
  end if;

  select count(*) into v_current_count
  from public.lead_claims
  where lead_id = p_lead_id;

  if v_current_count >= v_max_cap then
    return jsonb_build_object('ok', false, 'reason', 'CAP_REACHED', 'claimed_count', v_current_count);
  end if;

  insert into public.lead_claims (lead_id, contractor_id)
  values (p_lead_id, p_contractor_id);

  return jsonb_build_object('ok', true, 'claimed_count', v_current_count + 1);
end;
$$;
