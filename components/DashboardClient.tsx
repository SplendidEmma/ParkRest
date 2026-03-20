'use client'

import { useState } from 'react'
import Link from 'next/link'
import StarRating from '@/components/StarRating'

// ── Types ──────────────────────────────────────────────────
type SlimReview  = { id: string; rating: number; comment: string | null }
type SlimSpot    = { id: string; address: string; price_per_hour: number; host_id: string }
type SlimBooking = {
  id: string; spot_id: string; driver_id: string
  start_time: string; end_time: string
  total_price: number; status: string; tx_hash?: string | null
  spots: SlimSpot | null
  reviews: SlimReview[]
}
type SpotBooking = { id: string; total_price: number; status: string; start_time: string; end_time: string; driver_id: string }
type OwnedSpot   = {
  id: string; address: string; price_per_hour: number
  is_available: boolean; lat: number; lng: number; created_at: string
  bookings: SpotBooking[]
}
type Profile = { role: string; wallet_address: string | null; wallet_balance: number }

type Props = {
  user:     { id: string; email: string }
  profile:  Profile
  bookings: SlimBooking[]
  spots:    OwnedSpot[]
}

type Tab = 'overview' | 'history' | 'listings'
type HistoryTab = 'driver' | 'host'

// ── Helpers ────────────────────────────────────────────────
function fmt(d: string) {
  return new Date(d).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
function fmtTime(d: string) {
  return new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function BookingStatus({ start, end }: { start: string; end: string }) {
  const now = new Date()
  const active = new Date(start) <= now && new Date(end) >= now
  const past   = new Date(end) < now
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${
      active ? 'bg-indigo-100 text-indigo-700'
      : past  ? 'bg-gray-100 text-gray-500'
      : 'bg-green-100 text-green-700'
    }`}>
      {active ? '● Active' : past ? 'Done' : 'Upcoming'}
    </span>
  )
}

// ── Main component ─────────────────────────────────────────
export default function DashboardClient({ user, profile, bookings, spots }: Props) {
  const [tab, setTab] = useState<Tab>('overview')
  const [historyTab, setHistoryTab] = useState<HistoryTab>('driver')

  const now = new Date()

  // Derived stats
  const driverBookings = bookings.filter(b => b.driver_id === user.id)
  const hostBookings   = bookings.filter(b => b.spots?.host_id === user.id && b.driver_id !== user.id)

  const paid = (b: { status: string }) => b.status === 'confirmed' || b.status === 'completed'

  // solSpent — sum of driver's own bookings (direct from bookings list)
  const solSpent  = driverBookings.filter(paid).reduce((s, b) => s + Number(b.total_price), 0)

  // solEarned — sum from owned spots' bookings (most reliable source, no join ambiguity)
  const solEarned = spots.reduce((sum, spot) =>
    sum + spot.bookings.filter(paid).reduce((s, b) => s + Number(b.total_price), 0)
  , 0)
  const activeNow   = bookings.filter(b => new Date(b.start_time) <= now && new Date(b.end_time) >= now).length
  const totalSpots  = spots.length
  const availSpots  = spots.filter(s => s.is_available).length

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: '🏠 Overview' },
    { key: 'history',  label: `📋 Booking History (${bookings.length})` },
    { key: 'listings', label: `🏘️ My Listings (${totalSpots})` },
  ]

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Welcome back, <strong>{user.email}</strong>
          {profile.role && (
            <> · <span className="capitalize text-indigo-600 font-medium">{profile.role}</span></>
          )}
          {profile.wallet_balance != null && (
            <> · <span className="text-purple-600 font-medium">◎ {Number(profile.wallet_balance).toFixed(4)} SOL</span></>
          )}
        </p>
      </div>

      {/* Tab nav */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-8 w-fit overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              tab === t.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {/* Stats grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Wallet Balance" value={`◎ ${Number(profile.wallet_balance).toFixed(4)}`} sub="current balance" color="indigo" />
            <StatCard label="SOL Earned"     value={`◎ ${solEarned.toFixed(4)}`}  sub="as host"    color="green" />
            <StatCard label="SOL Spent"      value={`◎ ${solSpent.toFixed(4)}`}   sub="as driver"  color="red" />
            <StatCard label="Net SOL"        value={`◎ ${(solEarned - solSpent).toFixed(4)}`} sub="earned − spent" color={(solEarned - solSpent) >= 0 ? 'green' : 'red'} />
          </div>

          {/* Second row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Trips Made"      value={String(driverBookings.length)} sub="as driver"   color="gray" />
            <StatCard label="Bookings Hosted" value={String(hostBookings.length)}   sub="on my spots" color="gray" />
            <StatCard label="Listed Spots"    value={`${availSpots} / ${totalSpots}`} sub="available" color="gray" />
            <StatCard label="Active Now"      value={String(activeNow)}             sub="in progress" color={activeNow > 0 ? 'green' : 'gray'} />
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
            <ActionCard icon="🔍" title="Find Parking"    desc="Browse available spots on the map."         href="/listings" />
            <ActionCard icon="📋" title="Booking History" desc="See all your trips and hosted bookings."    onClick={() => setTab('history')} />
            <ActionCard icon="➕" title="List a Space"    desc="Add a parking spot to earn SOL."            href="/host/new" />
            <ActionCard icon="🏘️" title="My Listings"    desc="Manage spots and see per-spot earnings."    onClick={() => setTab('listings')} />
          </div>
        </div>
      )}

      {/* ── BOOKING HISTORY ── */}
      {tab === 'history' && (
        <div>
          {/* Sub-tabs */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
            <button
              onClick={() => setHistoryTab('driver')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                historyTab === 'driver' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              🚗 Parked ({driverBookings.length})
            </button>
            <button
              onClick={() => setHistoryTab('host')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                historyTab === 'host' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              🏠 Hosted ({hostBookings.length})
            </button>
          </div>

          {(() => {
            const list = historyTab === 'driver' ? driverBookings : hostBookings
            if (list.length === 0) return (
              <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
                <p className="text-gray-400 text-sm">
                  {historyTab === 'driver' ? 'No parking trips yet.' : 'No one has booked your spots yet.'}
                </p>
                <Link
                  href={historyTab === 'driver' ? '/listings' : '/host/new'}
                  className="mt-3 inline-block text-sm text-indigo-600 font-medium hover:underline"
                >
                  {historyTab === 'driver' ? 'Find a spot →' : 'List a spot →'}
                </Link>
              </div>
            )

            return (
              <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                      <th className="px-5 py-3 text-left font-medium">Location</th>
                      <th className="px-5 py-3 text-left font-medium">When</th>
                      <th className="px-5 py-3 text-left font-medium">Amount</th>
                      <th className="px-5 py-3 text-left font-medium">Status</th>
                      {historyTab === 'driver' && <th className="px-5 py-3 text-left font-medium">Rating</th>}
                      {historyTab === 'host'   && <th className="px-5 py-3 text-left font-medium">Driver</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {list.map(b => {
                      const review = b.reviews?.[0]
                      return (
                        <tr key={b.id} className="hover:bg-gray-50">
                          <td className="px-5 py-3 font-medium text-gray-900 max-w-[180px] truncate">
                            {b.spots?.address ?? '—'}
                          </td>
                          <td className="px-5 py-3 text-gray-500 text-xs whitespace-nowrap">
                            {fmt(b.start_time)}<br />→ {fmtTime(b.end_time)}
                          </td>
                          <td className={`px-5 py-3 font-bold text-xs ${historyTab === 'driver' ? 'text-red-500' : 'text-green-600'}`}>
                            {historyTab === 'driver' ? '-' : '+'}◎ {b.total_price}
                          </td>
                          <td className="px-5 py-3">
                            <BookingStatus start={b.start_time} end={b.end_time} />
                          </td>
                          {historyTab === 'driver' && (
                            <td className="px-5 py-3">
                              {review
                                ? <StarRating rating={review.rating} size="sm" />
                                : <span className="text-xs text-gray-300">—</span>}
                            </td>
                          )}
                          {historyTab === 'host' && (
                            <td className="px-5 py-3 font-mono text-xs text-gray-400">
                              {b.driver_id.slice(0, 8)}…
                            </td>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>

                {/* Totals footer */}
                <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex justify-between text-xs font-semibold text-gray-600">
                  <span>{list.length} booking{list.length !== 1 ? 's' : ''}</span>
                  <span className={historyTab === 'driver' ? 'text-red-500' : 'text-green-600'}>
                    {historyTab === 'driver' ? 'Total spent' : 'Total earned'}:{' '}
                    ◎ {list.filter(b => b.status === 'confirmed').reduce((s, b) => s + Number(b.total_price), 0).toFixed(4)} SOL
                  </span>
                </div>
              </div>
            )
          })()}
        </div>
      )}

      {/* ── MY LISTINGS ── */}
      {tab === 'listings' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">{totalSpots} spot{totalSpots !== 1 ? 's' : ''} listed · {availSpots} available</p>
            <Link
              href="/host/new"
              className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
            >
              + New Spot
            </Link>
          </div>

          {totalSpots === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
              <span className="text-4xl">🏠</span>
              <p className="mt-3 font-semibold text-gray-900">No spots listed yet</p>
              <Link href="/host/new" className="mt-3 inline-block text-sm text-indigo-600 font-medium hover:underline">
                List your first spot →
              </Link>
            </div>
          ) : (
            <>
              {/* Per-spot cards */}
              <div className="space-y-3">
                {spots.map(spot => {
                  const confirmed = spot.bookings.filter(b => b.status === 'confirmed')
                  const earned = confirmed.reduce((s, b) => s + Number(b.total_price), 0)
                  const activeBooking = spot.bookings.find(b =>
                    b.status === 'confirmed' &&
                    new Date(b.start_time) <= now &&
                    new Date(b.end_time) >= now
                  )

                  return (
                    <div key={spot.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                      <div className="px-5 py-4 flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-gray-900 truncate">{spot.address}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              !spot.is_available  ? 'bg-gray-100 text-gray-500'
                              : activeBooking     ? 'bg-red-100 text-red-600'
                              : 'bg-green-100 text-green-700'
                            }`}>
                              {!spot.is_available ? 'Paused' : activeBooking ? 'Occupied' : 'Available'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-1">
                            ◎ {spot.price_per_hour} / hr · {confirmed.length} booking{confirmed.length !== 1 ? 's' : ''}
                            {activeBooking && (
                              <span className="text-red-400"> · Free at {fmtTime(activeBooking.end_time)}</span>
                            )}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xl font-extrabold text-indigo-600">◎ {earned.toFixed(3)}</p>
                          <p className="text-xs text-gray-400">earned</p>
                        </div>
                      </div>

                      {/* Mini bookings table */}
                      {spot.bookings.length > 0 && (
                        <div className="overflow-x-auto border-t border-gray-100">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="bg-gray-50 text-gray-400 uppercase tracking-wide">
                                <th className="px-5 py-2 text-left font-medium">Start</th>
                                <th className="px-5 py-2 text-left font-medium">End</th>
                                <th className="px-5 py-2 text-left font-medium">Amount</th>
                                <th className="px-5 py-2 text-left font-medium">Status</th>
                                <th className="px-5 py-2 text-left font-medium">Driver</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {spot.bookings.map(b => (
                                <tr key={b.id} className="hover:bg-gray-50">
                                  <td className="px-5 py-2 text-gray-600">{fmt(b.start_time)}</td>
                                  <td className="px-5 py-2 text-gray-600">{fmtTime(b.end_time)}</td>
                                  <td className="px-5 py-2 font-semibold text-green-600">+◎ {b.total_price}</td>
                                  <td className="px-5 py-2">
                                    <BookingStatus start={b.start_time} end={b.end_time} />
                                  </td>
                                  <td className="px-5 py-2 font-mono text-gray-300">{b.driver_id.slice(0, 8)}…</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Grand total */}
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl px-6 py-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-indigo-200">Total earned across all spots</p>
                  <p className="text-3xl font-extrabold mt-0.5">
                    ◎ {spots.reduce((sum, s) =>
                      sum + s.bookings.filter(b => b.status === 'confirmed').reduce((ss, b) => ss + Number(b.total_price), 0)
                    , 0).toFixed(4)} SOL
                  </p>
                </div>
                <span className="text-5xl opacity-30">◎</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ── Sub-components ─────────────────────────────────────────
function StatCard({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  const colors: Record<string, string> = {
    indigo: 'bg-indigo-50 border-indigo-100',
    green:  'bg-green-50 border-green-100',
    red:    'bg-red-50 border-red-100',
    gray:   'bg-white border-gray-200',
  }
  const text: Record<string, string> = {
    indigo: 'text-indigo-700',
    green:  'text-green-700',
    red:    'text-red-600',
    gray:   'text-gray-900',
  }
  return (
    <div className={`rounded-2xl border p-4 ${colors[color] ?? colors.gray}`}>
      <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-extrabold mt-1 ${text[color] ?? text.gray}`}>{value}</p>
      <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
    </div>
  )
}

function ActionCard({ icon, title, desc, href, onClick }: {
  icon: string; title: string; desc: string; href?: string; onClick?: () => void
}) {
  const cls = "flex items-start gap-4 bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer"
  const inner = (
    <>
      <span className="text-3xl">{icon}</span>
      <div>
        <p className="font-semibold text-gray-900">{title}</p>
        <p className="mt-0.5 text-sm text-gray-500">{desc}</p>
      </div>
    </>
  )
  if (href) return <Link href={href} className={cls}>{inner}</Link>
  return <button onClick={onClick} className={`${cls} text-left w-full`}>{inner}</button>
}
