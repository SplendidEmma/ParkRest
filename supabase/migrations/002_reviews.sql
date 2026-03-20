-- ============================================================
-- ParkRest — Reviews & Reputation Migration
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- 1. REVIEWS TABLE
-- ──────────────────────────────────────────────────────────
create table if not exists public.reviews (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  spot_id    uuid not null references public.spots (id) on delete cascade,
  driver_id  uuid not null references public.profiles (id) on delete cascade,
  rating     int  not null check (rating between 1 and 5),
  comment    text,
  created_at timestamptz not null default now()
);

-- ──────────────────────────────────────────────────────────
-- 2. RLS
-- ──────────────────────────────────────────────────────────
alter table public.reviews enable row level security;

-- Anyone can read reviews
create policy "Anyone can read reviews"
  on public.reviews for select
  using (true);

-- Only the driver of the booking can submit a review
create policy "Drivers can review their own bookings"
  on public.reviews for insert
  with check (auth.uid() = driver_id);

-- ──────────────────────────────────────────────────────────
-- 3. SPOT RATINGS VIEW  (avg + count per spot)
-- ──────────────────────────────────────────────────────────
create or replace view public.spot_ratings as
  select
    spot_id,
    round(avg(rating)::numeric, 1) as avg_rating,
    count(*)::int                  as review_count
  from public.reviews
  group by spot_id;

-- ──────────────────────────────────────────────────────────
-- 4. INDEXES
-- ──────────────────────────────────────────────────────────
create index if not exists reviews_spot_id_idx    on public.reviews (spot_id);
create index if not exists reviews_driver_id_idx  on public.reviews (driver_id);
create index if not exists reviews_booking_id_idx on public.reviews (booking_id);
