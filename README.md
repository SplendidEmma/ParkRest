# ParkRest — Peer-to-Peer Parking Marketplace on Solana

> **Find parking. List your space. Get paid on-chain.**
> ParkRest is a decentralized, peer-to-peer parking marketplace where drivers book real parking spaces and hosts earn SOL — with every transaction settled atomically on Solana.

---

## Live Demo

🌐 **[park-rest.vercel.app/](https://park-rest.vercel.app/)** ← try it here

## The Problem

Urban parking is broken. Drivers waste fuel and time circling blocks looking for a spot, while private driveways and garages sit empty. Existing solutions rely on centralized platforms that take large cuts, delay payouts, and create friction for both sides. There is no trustless, low-fee, real-time alternative.

## The Solution

ParkRest connects drivers directly to hosts. A driver finds a nearby available spot on a live map, books it with a time window, and pays in SOL — instantly, with sub-cent fees and 400ms finality. The host receives the SOL directly to their on-chain wallet. No middlemen. No bank delays. No platform fees eating into earnings.

A community reputation system ensures quality: after every parking session, drivers rate the spot. Highly-rated spots earn a **Top Rated** badge and are visually prioritised on the map, creating a self-governing marketplace where quality rises to the top.

---

## Live Demo

> Run locally following the setup instructions below.
> Supabase Project: `vyvwofmrbiwwrgibcadn.supabase.co`
> Network: Solana Devnet (mock transactions, real UX flow)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Backend / Database | Supabase (PostgreSQL + Auth + RLS) |
| Map | Leaflet + React-Leaflet (OpenStreetMap tiles) |
| Blockchain | Solana Devnet (Phantom Wallet — mock integration) |
| Auth | Supabase Auth (email/password, session cookies) |

---

## Core Features

### For Drivers
- **Interactive Map** — browse all available parking spots in real time on a live Leaflet map
- **Availability Status** — spots currently occupied show a grey marker with a countdown: *"Available in 2.5h"*
- **Reputation Badges** — gold markers and a ⭐ Top Rated badge for spots with ≥ 4.5 avg rating and ≥ 3 reviews
- **One-click Booking** — pick a start/end time, see the live SOL total, pay in one click
- **Balance Guard** — the booking form shows your wallet balance and prevents booking if funds are insufficient
- **Rate After Parking** — once a session ends, a rating prompt appears in My Bookings (1–5 stars + comment)

### For Hosts
- **List a Space** — add address, coordinates (or use browser geolocation), price per hour, and availability toggle
- **Host Dashboard** — see all bookings per spot, SOL earned per spot, and a grand total
- **Spot Status** — real-time Occupied / Available / Paused badges with "Free at HH:MM" when occupied
- **Booking Table** — full history of who booked, when, for how much, and their transaction hash

### Wallet & SOL Economy
- **10 SOL Airdrop** on first wallet connection (Devnet)
- **Atomic Transfers** — a PostgreSQL `transfer_sol` function debits the driver and credits the host in a single transaction with deadlock prevention
- **Live Balance** in the navbar, updated after every booking
- **Insufficient Funds** detection before payment is attempted

### Reputation System
- One review per booking, enforced by a unique constraint
- Spot ratings aggregated in a `spot_ratings` PostgreSQL view
- Hosts can see reviews left by drivers directly in their booking history
- Top Rated threshold: avg ≥ 4.5 with ≥ 3 reviews

### Dashboard (Unified Hub)
Three tabs in one place:
1. **Overview** — 8 live stat cards: Wallet Balance, SOL Earned, SOL Spent, Net SOL, Trips Made, Bookings Hosted, Listed Spots, Active Now
2. **Booking History** — Parked (as driver) and Hosted (as host) sub-tabs in a full data table with totals footer
3. **My Listings** — per-spot earnings cards with inline booking tables and a grand total banner

---

## Architecture

```
parking-marketplace/
├── app/
│   ├── auth/           # Login, Signup (with role selector), OAuth callback
│   ├── bookings/       # Driver + Host booking history (tabbed)
│   ├── dashboard/      # Unified stats hub (server component + client tabs)
│   ├── host/
│   │   ├── new/        # List a new parking spot
│   │   └── listings/   # Host's spots + per-spot booking tables
│   └── listings/       # Full-screen interactive map
├── components/
│   ├── BookingModal    # Date picker, SOL total, payment flow, success screen
│   ├── MapView         # Leaflet map with live spot status + rating popups
│   ├── DashboardClient # Tabbed dashboard (Overview / History / Listings)
│   ├── RateSpotModal   # 1-5 star picker + comment submission
│   ├── StarRating      # Reusable interactive/display star component
│   ├── WalletModal     # Phantom connect modal with airdrop animation
│   └── Navbar          # Sticky nav with live wallet balance pill
├── context/
│   ├── AuthContext     # Supabase session + signOut
│   └── WalletContext   # Wallet address, SOL balance, airdrop, refreshBalance
├── lib/supabase/
│   ├── client.ts       # Browser Supabase client
│   └── server.ts       # Server Supabase client (cookie-based)
├── supabase/migrations/
│   ├── 001_initial_schema.sql   # profiles, spots, bookings tables + RLS
│   ├── 002_reviews.sql          # reviews table + spot_ratings view + RLS
│   └── 003_wallet_balance.sql   # wallet_balance column + transfer_sol RPC
├── types/index.ts      # Shared TypeScript types
└── proxy.ts            # Session refresh on every request (Next.js 16)
```

---

## Database Schema

### Tables

**`profiles`** — extends `auth.users`
| Column | Type | Notes |
|---|---|---|
| id | uuid | References `auth.users` |
| role | text | `'driver'` or `'host'` |
| wallet_address | text | Phantom wallet address |
| wallet_balance | numeric(12,4) | Default 10 SOL (airdrop) |

**`spots`** — parking listings
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| host_id | uuid | References `profiles` |
| lat / lng | float | GPS coordinates |
| address | text | Human-readable location |
| price_per_hour | numeric | In SOL |
| is_available | boolean | Host toggle |

**`bookings`** — reservations
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| spot_id / driver_id | uuid | Foreign keys |
| start_time / end_time | timestamptz | Booking window |
| total_price | numeric | SOL amount |
| status | text | `confirmed`, `cancelled`, `completed` |
| tx_hash | text | Mock Solana transaction hash |

**`reviews`** — reputation
| Column | Type | Notes |
|---|---|---|
| booking_id | uuid | Unique — one review per booking |
| spot_id / driver_id | uuid | Foreign keys |
| rating | int | 1–5, checked constraint |
| comment | text | Optional |

### Key Database Features
- **Row Level Security** on all tables — users only access their own data
- **Auto-profile trigger** — creates a `profiles` row on every new signup, copying `role` from user metadata
- **`spot_ratings` view** — pre-aggregates `avg_rating` and `review_count` per spot
- **`transfer_sol` RPC** — atomic debit/credit with `SELECT FOR UPDATE` to prevent race conditions and double-spends

---

## Row Level Security Summary

| Table | Policy |
|---|---|
| `profiles` | Users read/update their own row only |
| `spots` | **Anyone** can read; only the host can insert/update/delete their own spots |
| `bookings` | Authenticated users can insert; parties (driver OR host) can read; driver can update |
| `reviews` | **Anyone** can read; only the booking's driver can insert |

---


## User Flow

### As a Driver
1. Sign up with the **Driver** role
2. Click **Connect Wallet** in the navbar → receive a 10 SOL airdrop
3. Go to **Find Parking** → map loads with all available spots
4. Click a marker → see address, price, star rating
5. Click **Book This Spot** → pick start/end time, confirm SOL total, click **Pay with Solana**
6. Transaction processes → booking confirmed, SOL deducted from your balance
7. After your session ends → go to **My Bookings** → rate the spot

### As a Host
1. Sign up with the **Host** role
2. Go to **List a Space** → enter address, use geolocation for coordinates, set price
3. Your spot appears on the map for drivers
4. Go to **My Listings** (or **Dashboard → My Listings** tab) to see bookings and earnings
5. Each booking shows time, SOL received, driver, and any review left

---

## What Makes ParkRest Different

| Feature | Traditional Platforms | ParkRest |
|---|---|---|
| Payment settlement | Days via bank | Instant via Solana |
| Transaction fees | 15–30% platform cut | Sub-cent on-chain |
| Trust mechanism | Central moderation | On-chain + community ratings |
| Availability | Manually updated listings | Real-time booking status |
| Payout | Weekly/monthly | Immediate to wallet |
| Data custody | Centralized | User-owned, RLS-protected |

---

## Roadmap

- [ ] Real Phantom wallet integration (replace mock)
- [ ] Solana smart contract escrow for dispute resolution
- [ ] On-chain booking receipts as compressed NFTs
- [ ] GPS-verified check-in/check-out
- [ ] Dynamic pricing based on demand and location
- [ ] Mobile app (React Native)
- [ ] DAO governance for platform fee parameters

---

## Built With

- [Next.js 16](https://nextjs.org/) — App Router, Server Components, Turbopack
- [Supabase](https://supabase.com/) — PostgreSQL, Auth, RLS, Edge Functions
- [React-Leaflet](https://react-leaflet.js.org/) — Interactive map
- [Tailwind CSS v4](https://tailwindcss.com/) — Utility-first styling
- [Solana](https://solana.com/) — Blockchain layer (Devnet)

---

*Built for the Superteam hackathon. ParkRest demonstrates how Web3 payments can solve a real-world coordination problem with a polished, production-grade user experience.*
