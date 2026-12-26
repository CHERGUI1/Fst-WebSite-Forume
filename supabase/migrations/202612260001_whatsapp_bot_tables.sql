-- v2.0.0-alpha Migration: WhatsApp Cloud API Bot tables (sessions & 25-day Meta media cache)
-- Locked down strictly to service_role (Edge Function only) — zero public/client access.

create table if not exists public.whatsapp_sessions (
  phone_number text primary key,
  last_results jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.whatsapp_sessions enable row level security;
revoke all on table public.whatsapp_sessions from public, anon, authenticated;

create table if not exists public.whatsapp_media_cache (
  resource_id uuid primary key references public.resources (id) on delete cascade,
  wa_media_id text not null,
  filename text not null,
  mime_type text not null default 'application/pdf',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists whatsapp_media_cache_expires_idx
  on public.whatsapp_media_cache (expires_at);

alter table public.whatsapp_media_cache enable row level security;
revoke all on table public.whatsapp_media_cache from public, anon, authenticated;
