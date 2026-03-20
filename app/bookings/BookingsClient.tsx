'use client'

import { useState } from 'react'
import Link from 'next/link'
import StarRating from '@/components/StarRating'
import RateSpotModal from '@/components/RateSpotModal'
import type { Booking } from '@/types'

type SlimReview = { id: string; rating: number; comment: string | null }
type BookingWithReview = Omit<Booking, 'reviews'> & {
  reviews: SlimReview[]
  spots: (Booking['spots'] & { host_id?: string }) | undefined
}

type Props = { bookings: BookingWithReview[]; userId: string }

type Tab = 'driver' | 'host'

function StatusBadge({ booking, now }: { booking: BookingWithReview; now: Date }) {
  const active = new Date(booking.start_time) <= now && new Date(booking.end_time) >= now
  const past = new Date(booking.end_time) < now
  return (
    <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${
      active ? 'bg-indigo-100 text-indigo-700'
      : past  ? 'bg-gray-100 text-gray-500'
      : 'bg-green-100 text-green-700'
    }`}>
      {active ? '● Active now' : past ? 'Completed' : 'Upcoming'}
    </span>
  )
}

export default function BookingsClient({ bookings: initial, userId }: Props) {
  const [bookings, setBookings] = useState(initial)
  const [ratingTarget, setRatingTarget] = useState<BookingWithReview | null>(null)
  const [tab, setTab] = useState<Tab>('driver')

  const now = new Date()

  const driverBookings = bookings.filter((b) => b.driver_id === userId)
  const hostBookings   = bookings.filter((b) => b.spots?.host_id === userId && b.driver_id !== userId)

  const shown = tab === 'driver' ? driverBookings : hostBookings

  if (bookings.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <span className="text-5xl">🅿️</span>
        <h1 className="mt-4 text-xl font-bold text-gray-900">No bookings yet</h1>
        <p className="text-sm text-gray-500 mt-1">Find a spot and make your first booking.</p>
        <Link
          href="/listings"
          className="mt-6 inline-block px-6 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700"
        >
          Browse Spots
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">My Bookings</h1>
      <p className="text-sm text-gray-500 mb-6">All parking activity tied to your account.</p>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
        <button
          onClick={() => setTab('driver')}
          className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'driver'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          🚗 Parked ({driverBookings.length})
        </button>
        <button
          onClick={() => setTab('host')}
          className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'host'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          🏠 Hosted ({hostBookings.length})
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
          <span className="text-4xl">{tab === 'driver' ? '🚗' : '🏠'}</span>
          <p className="mt-3 font-semibold text-gray-900">
            {tab === 'driver' ? 'No parking trips yet' : 'No one has booked your spots yet'}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            {tab === 'driver'
              ? 'Find a spot and make your first booking.'
              : 'List a parking space to start earning SOL.'}
          </p>
          <Link
            href={tab === 'driver' ? '/listings' : '/host/new'}
            className="mt-4 inline-block px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700"
          >
            {tab === 'driver' ? 'Browse Spots' : 'List a Spot'}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {shown.map((booking) => {
            const past   = new Date(booking.end_time) < now
            const active = new Date(booking.start_time) <= now && new Date(booking.end_time) >= now
            const reviewed = booking.reviews && booking.reviews.length > 0
            const review = booking.reviews?.[0]
            const isDriverView = tab === 'driver'

            return (
              <div
                key={booking.id}
                className={`bg-white rounded-2xl border shadow-sm overflow-hidden ${
                  active ? 'border-indigo-300 ring-1 ring-indigo-200' : 'border-gray-200'
                }`}
              >
                <div className="px-5 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-gray-900 truncate">
                          {booking.spots?.address ?? 'Unknown location'}
                        </p>
                        <StatusBadge booking={booking} now={now} />
                      </div>

                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-gray-500">
                        <span>
                          {new Date(booking.start_time).toLocaleString([], {
                            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                          })}
                          {' → '}
                          {new Date(booking.end_time).toLocaleString([], {
                            hour: '2-digit', minute: '2-digit',
                          })}
                        </span>

                        {/* Driver view: SOL paid (red); Host view: SOL received (green) */}
                        <span className={`font-semibold ${isDriverView ? 'text-red-500' : 'text-green-600'}`}>
                          {isDriverView ? '-' : '+'}◎ {booking.total_price} SOL
                        </span>
                      </div>

                      {/* Host view: show driver ID (truncated) */}
                      {!isDriverView && (
                        <p className="mt-1 text-xs text-gray-400">
                          Driver: <span className="font-mono">{booking.driver_id.slice(0, 8)}…</span>
                        </p>
                      )}

                      {booking.tx_hash && (
                        <p className="mt-1 font-mono text-xs text-gray-300 truncate">{booking.tx_hash}</p>
                      )}
                    </div>
                  </div>

                  {/* Rating — only for driver's past bookings */}
                  {isDriverView && past && booking.status !== 'cancelled' && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      {reviewed ? (
                        <div className="flex items-start gap-3">
                          <StarRating rating={review.rating} size="sm" />
                          {review.comment && (
                            <p className="text-xs text-gray-500 italic">"{review.comment}"</p>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-gray-500">How was this spot?</p>
                          <button
                            onClick={() => setRatingTarget(booking)}
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 transition-colors"
                          >
                            ★ Rate this spot
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Host view: show review left by driver if any */}
                  {!isDriverView && reviewed && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <p className="text-xs text-gray-400 mb-1">Driver left a review:</p>
                      <div className="flex items-start gap-2">
                        <StarRating rating={review.rating} size="sm" />
                        {review.comment && (
                          <p className="text-xs text-gray-500 italic">"{review.comment}"</p>
                        )}
                      </div>
                    </div>
                  )}

                  {isDriverView && active && (
                    <div className="mt-4 pt-4 border-t border-indigo-100">
                      <p className="text-xs text-indigo-500">
                        You can rate this spot once your parking ends at{' '}
                        <strong>
                          {new Date(booking.end_time).toLocaleTimeString([], {
                            hour: '2-digit', minute: '2-digit',
                          })}
                        </strong>.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {ratingTarget && (
        <RateSpotModal
          booking={ratingTarget as unknown as Booking}
          onClose={() => setRatingTarget(null)}
          onSubmitted={() => {
            setBookings((prev) =>
              prev.map((b) =>
                b.id === ratingTarget.id
                  ? { ...b, reviews: [{ id: 'pending', rating: 0, comment: null }] }
                  : b
              )
            )
            setRatingTarget(null)
          }}
        />
      )}
    </div>
  )
}
