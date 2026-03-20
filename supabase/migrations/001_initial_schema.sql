-- ============================================================
-- ParkRest — Initial Schema Migration
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- 1. PROFILES
-- ──────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  role           text not null default 'driver' check (role in ('driver', 'host')),
  wallet_address text,
  created_at     timestamptz not null default now()
);

-- Auto-create a profile row whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'role', 'driver')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ──────────────────────────────────────────────────────────
-- 2. SPOTS
-- ──────────────────────────────────────────────────────────
create table if not exists public.spots (
  id             uuid primary key default gen_random_uuid(),
  host_id        uuid not null references public.profiles (id) on delete cascade,
  lat            float not null,
  lng            float not null,
  address        text not null,
  price_per_hour numeric(10, 2) not null check (price_per_hour > 0),
  is_available   boolean not null default true,
  created_at     timestamptz not null default now()
);

-- ──────────────────────────────────────────────────────────
-- 3. BOOKINGS
-- ──────────────────────────────────────────────────────────
create table if not exists public.bookings (
  id           uuid primary key default gen_random_uuid(),
  spot_id      uuid not null references public.spots (id) on delete cascade,
  driver_id    uuid not null references public.profiles (id) on delete cascade,
  start_time   timestamptz not null,
  end_time     timestamptz not null,
  total_price  numeric(10, 2) not null,
  status       text not null default 'confirmed' check (status in ('confirmed', 'cancelled', 'completed')),
  tx_hash      text,
  created_at   timestamptz not null default now(),
  constraint bookings_time_check check (end_time > start_time)
);

-- ──────────────────────────────────────────────────────────
-- 4. ROW LEVEL SECURITY
-- ──────────────────────────────────────────────────────────

-- profiles ------------------------------------------------
alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- spots ---------------------------------------------------
alter table public.spots enable row level security;

-- Anyone (including anonymous) can read available spots
create policy "Anyone can read spots"
  on public.spots for select
  using (true);

-- Only the host who owns the spot can update it
create policy "Hosts can update their own spots"
  on public.spots for update
  using (auth.uid() = host_id);

-- Authenticated hosts can insert spots
create policy "Authenticated hosts can insert spots"
  on public.spots for insert
  with check (auth.uid() = host_id);

-- Hosts can delete their own spots
create policy "Hosts can delete their own spots"
  on public.spots for delete
  using (auth.uid() = host_id);

-- bookings ------------------------------------------------
alter table public.bookings enable row level security;

-- Authenticated drivers can create bookings
create policy "Authenticated users can create bookings"
  on public.bookings for insert
  with check (auth.uid() = driver_id);

-- Users can read bookings they are a party to (driver OR host via spot)
create policy "Users can read their own bookings"
  on public.bookings for select
  using (
    auth.uid() = driver_id
    or auth.uid() = (select host_id from public.spots where id = spot_id)
  );

-- Drivers can cancel their own bookings
create policy "Drivers can update their own bookings"
  on public.bookings for update
  using (auth.uid() = driver_id);

-- ──────────────────────────────────────────────────────────
-- 5. USEFUL INDEXES
-- ──────────────────────────────────────────────────────────
create index if not exists spots_host_id_idx      on public.spots    (host_id);
create index if not exists spots_is_available_idx on public.spots    (is_available);
create index if not exists bookings_spot_id_idx   on public.bookings (spot_id);
create index if not exists bookings_driver_id_idx on public.bookings (driver_id);
