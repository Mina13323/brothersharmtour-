-- Blog posts + staff (writer / SEO) accounts.
--
-- Run this once in the Supabase SQL editor — it is safe to re-run.
--
-- The website server writes with SUPABASE_SERVICE_ROLE_KEY, which bypasses
-- Row Level Security. RLS is enabled on both tables so the public (anon) key
-- can never write to them, and can never read staff password hashes.

-- ─────────────────────────── blog_posts ───────────────────────────
create table if not exists public.blog_posts (
  id            text primary key,
  slug          text not null unique,
  title         text not null,
  excerpt       text not null default '',
  body          text not null default '',
  cover_image   jsonb,
  category      text not null default 'Travel tips',
  tags          jsonb not null default '[]'::jsonb,
  author        text not null default '',
  related_tours jsonb not null default '[]'::jsonb,
  status        text not null default 'draft' check (status in ('draft', 'published')),
  seo           jsonb,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  updated_by    text
);

create index if not exists blog_posts_status_published_idx
  on public.blog_posts (status, published_at desc);

alter table public.blog_posts enable row level security;

-- Visitors may read published posts only; drafts stay private.
drop policy if exists "blog published read" on public.blog_posts;
create policy "blog published read" on public.blog_posts
  for select using (status = 'published');

-- ─────────────────────────── staff_users ──────────────────────────
-- CMS logins for blog writers and SEO editors.
-- permissions is a JSON array containing "blog" and/or "seo".
create table if not exists public.staff_users (
  id            text primary key,
  email         text not null unique,
  name          text not null default '',
  permissions   jsonb not null default '[]'::jsonb,
  password_hash text not null,
  created_at    timestamptz not null default now()
);

-- RLS on and NO policies: only the service-role key can read or write.
alter table public.staff_users enable row level security;
revoke all on public.staff_users from anon, authenticated;

notify pgrst, 'reload schema';
