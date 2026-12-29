-- Hero.direct PostgreSQL / Supabase Production Schema
-- Synchronized with runtime DDL, constraints, indexes, triggers, and RLS in src/lib/db.ts

create table if not exists public.contractors (
  id text primary key,
  business_name text not null,
  city text not null,
  rating double precision not null default 4.9,
  review_count integer not null default 0,
  years_in_gta integer not null default 1,
  credential_badge text not null,
  eta_text text not null,
  service_slugs jsonb not null default '[]'::jsonb,
  regions jsonb not null default '[]'::jsonb,
  status text not null default 'verified',
  access_code text not null default '',
  dispatch_email text not null default '',
  dispatch_phone text not null default '',
  lead_credits integer not null default 2 check (lead_credits >= 0),
  credit_deficit integer not null default 0 check (credit_deficit >= 0),
  password_hash text not null default '',
  email_verified boolean not null default false,
  is_demo boolean not null default false,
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
  homeowner_id text,
  contact_method text not null check (contact_method in ('Call', 'SMS', 'Email')),
  casl_consent boolean not null default true,
  max_cap integer not null default 3 check (max_cap >= 0 and max_cap <= 3),
  quality_score integer not null default 90,
  is_demo boolean not null default false
);

create index if not exists idx_leads_region_service on public.leads (region, service_slug, created_at desc);

create table if not exists public.homeowners (
  id text primary key,
  full_name text not null,
  email text not null,
  phone text not null,
  password_hash text not null,
  email_verified boolean not null default false,
  created_at timestamptz not null default now()
);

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
  password_hash text not null default '',
  email_verified boolean not null default false,
  status text not null default 'pending_review',
  created_at timestamptz not null default now()
);

create table if not exists public.email_verification_codes (
  id text primary key,
  email text not null,
  code_hash text not null,
  purpose text not null default 'pro_signup',
  expires_at timestamptz not null,
  verified_at timestamptz,
  attempts integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_email_codes_lookup
  on public.email_verification_codes (lower(email), purpose, created_at desc);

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

create table if not exists public.payment_orders (
  id text primary key,
  contractor_id text not null references public.contractors(id) on delete cascade,
  pack_id text not null,
  pack_name text not null,
  credits integer not null check (credits > 0),
  amount_cad_cents integer not null check (amount_cad_cents > 0),
  payment_method text not null,
  reference_code text not null,
  status text not null default 'pending_verification',
  stripe_session_id text,
  stripe_payment_intent_id text,
  stripe_refund_id text,
  refund_reason text not null default '',
  refunded_amount_cad_cents integer not null default 0,
  refunded_credits integer not null default 0,
  shortfall_credits integer not null default 0,
  requested_refund_cad_cents integer not null default 0,
  requested_refund_credits integer not null default 0,
  dispute_id text,
  dispute_status text not null default '',
  disputed_amount_cad_cents integer not null default 0,
  dispute_credits_held integer not null default 0,
  dispute_reason text not null default '',
  disputed_at timestamptz,
  dispute_closed_at timestamptz,
  refund_lock_until timestamptz,
  refund_lock_token text,
  payer_reference text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  refunded_at timestamptz,
  constraint chk_payment_orders_amounts check (
    amount_cad_cents > 0
    and credits > 0
    and refunded_amount_cad_cents >= 0
    and refunded_amount_cad_cents <= amount_cad_cents
    and refunded_credits >= 0
    and refunded_credits <= credits
  ),
  constraint chk_payment_orders_dispute_bounds check (
    disputed_amount_cad_cents >= 0
    and disputed_amount_cad_cents <= amount_cad_cents
    and dispute_credits_held >= 0
    and dispute_credits_held <= credits
  ),
  constraint chk_payment_orders_shortfall_bounds check (
    shortfall_credits >= 0
    and shortfall_credits <= credits
  )
);

create index if not exists idx_payment_orders_contractor
  on public.payment_orders (contractor_id, created_at desc);

create unique index if not exists idx_payment_orders_reference_code
  on public.payment_orders (reference_code);

create unique index if not exists idx_payment_orders_stripe_session
  on public.payment_orders (stripe_session_id)
  where stripe_session_id is not null;

-- HD-001: Enforce 1:1 Stripe PaymentIntent uniqueness across payment orders
create unique index if not exists idx_payment_orders_stripe_payment_intent
  on public.payment_orders (stripe_payment_intent_id)
  where stripe_payment_intent_id is not null;

create table if not exists public.payment_refunds (
  id text primary key,
  order_id text not null references public.payment_orders(id) on delete cascade,
  stripe_refund_id text unique,
  amount_cad_cents integer not null check (amount_cad_cents > 0),
  credits_deducted integer not null check (credits_deducted >= 0),
  credit_shortfall integer not null default 0 check (credit_shortfall >= 0),
  source text not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_refunds_order
  on public.payment_refunds (order_id, created_at desc);

create table if not exists public.payment_disputes (
  id text primary key,
  order_id text not null references public.payment_orders(id) on delete cascade,
  stripe_dispute_id text not null unique,
  charge_id text not null default '',
  amount_cad_cents integer not null check (amount_cad_cents >= 0),
  credits_held integer not null default 0 check (credits_held >= 0),
  credit_shortfall integer not null default 0 check (credit_shortfall >= 0),
  status text not null,
  reason text not null default '',
  funds_withdrawn boolean not null default false,
  last_event_created bigint not null default 0,
  last_action text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);

create index if not exists idx_payment_disputes_order
  on public.payment_disputes (order_id, created_at desc);

create table if not exists public.stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

create table if not exists public.application_documents (
  id text primary key,
  application_id text not null references public.contractor_applications(id) on delete cascade,
  doc_type text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes integer not null,
  content_base64 text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_application_documents_app
  on public.application_documents (application_id, created_at asc);

create table if not exists public.site_visits (
  id bigserial primary key,
  path text not null,
  visitor_hash text not null,
  visited_at timestamptz not null default now()
);

create index if not exists idx_site_visits_time_path
  on public.site_visits (visited_at desc, path);

-- Atomic trigger enforcing maximum 3 claims per lead
create or replace function public.hero_direct_enforce_lead_cap()
returns trigger
language plpgsql
as $$
declare
  current_count integer;
  lead_cap integer;
begin
  perform pg_advisory_xact_lock(hashtext('claim_lead:' || new.lead_id));
  select least(max_cap, 3) into lead_cap from public.leads where id = new.lead_id;
  if lead_cap is null then
    raise exception 'LEAD_NOT_FOUND';
  end if;
  select count(*)::int into current_count from public.lead_claims where lead_id = new.lead_id;
  if current_count >= lead_cap then
    raise exception 'LEAD_CAP_REACHED';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_lead_claims_cap on public.lead_claims;
create trigger trg_lead_claims_cap
before insert on public.lead_claims
for each row
execute function public.hero_direct_enforce_lead_cap();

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

  if v_current_count >= least(v_max_cap, 3) then
    return jsonb_build_object('ok', false, 'reason', 'CAP_REACHED', 'claimed_count', v_current_count);
  end if;

  insert into public.lead_claims (lead_id, contractor_id)
  values (p_lead_id, p_contractor_id);

  return jsonb_build_object('ok', true, 'claimed_count', v_current_count + 1);
end;
$$;

-- HD-006: Enable fail-closed Row Level Security across all application tables.
-- Server-side connections via DATABASE_URL use the privileged table owner / service_role,
-- while Supabase anon/authenticated and non-owner roles are denied direct table access.
do $$
declare
  tbl text;
  pol text;
  r text;
begin
  foreach tbl in array array[
    'contractors',
    'leads',
    'homeowners',
    'lead_claims',
    'contractor_applications',
    'email_verification_codes',
    'notifications_log',
    'payment_orders',
    'payment_refunds',
    'payment_disputes',
    'stripe_webhook_events',
    'application_documents',
    'site_visits'
  ]
  loop
    execute format('alter table public.%I enable row level security', tbl);
    pol := 'deny_all_public_' || tbl;
    execute format('drop policy if exists %I on public.%I', pol, tbl);
    execute format(
      'create policy %I on public.%I as restrictive for all to public using (false) with check (false)',
      pol,
      tbl
    );
  end loop;

  foreach r in array array['anon', 'authenticated']
  loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on all tables in schema public from %I', r);
      execute format('revoke all on all sequences in schema public from %I', r);
    end if;
  end loop;
end $$;
