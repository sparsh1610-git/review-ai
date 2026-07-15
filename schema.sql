-- Review AI — Supabase schema. Run this once in Supabase: SQL Editor → New query → paste → Run.

create table if not exists cafes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  place_id text default '',
  cashier_pin text default '',
  pos_secret text default '',
  created_at timestamptz default now()
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  cafe_slug text not null references cafes(slug) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text default '',
  phone text default '',
  source text default 'qr',
  created_at timestamptz default now()
);

create table if not exists sends (
  id uuid primary key default gen_random_uuid(),
  cafe_slug text not null references cafes(slug) on delete cascade,
  phone text not null,
  status text default 'demo',
  detail text default '',
  created_at timestamptz default now()
);

create index if not exists reviews_cafe_idx on reviews (cafe_slug, created_at desc);
create index if not exists sends_cafe_idx on sends (cafe_slug, created_at desc);

-- The app talks to the DB with the service key only; keep RLS on and add no public policies.
alter table cafes enable row level security;
alter table reviews enable row level security;
alter table sends enable row level security;
