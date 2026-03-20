import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import StarRating from '@/components/StarRating'
import type { Spot, Booking, SpotRating } from '@/types'

type SpotWithBookings = Spot & { bookings: Booking[] }

export default async function HostListingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: spots } = await supabase
    .from('spots')
    .select(`
      *,
      bookings (
        id,
        driver_id,
        start_time,
        end_time,
        total_price,
        status,
        tx_hash
      )
    `)
    .eq('host_id', user.id)
    .order('created_at', { ascending: false })

  // Fetch ratings for host's spots
  const spotIds = (spots ?? []).map((s) => s.id)
  const { data: ratingsData } = spotIds.length
    ? await supabase.from('spot_ratings').select('*').in('spot_id', spotIds)
    : { data: [] }

  const ratingsMap: Record<string, SpotRating> = {}
  for (const r of ratingsData ?? []) {
    ratingsMap[r.spot_id] = r as SpotRating
  }

  const typedSpots = (spots ?? []) as SpotWithBookings[]

  // Aggregate stats
  const totalEarned = typedSpots.reduce((sum, spot) => {
    return sum + spot.bookings
      .filter((b) => b.status === 'confirmed' || b.status === 'completed')
      .reduce((s, b) => s + Number(b.total_price), 0)
  }, 0)

  const totalBookings = typedSpots.reduce((sum, spot) => sum + spot.bookings.length, 0)

  const activeBookings = typedSpots.reduce((sum, spot) => {
    const now = new Date()
    return sum + spot.bookings.filter((b) => {
      return b.status === 'confirmed' &&
        new Date(b.start_time) <= now &&
        new Date(b.end_time) >= now
    }).length
  }, 0)

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Listings</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your spots and view bookings</p>
        </div>
        <Link
          href="/host/new"
          className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
        >
          + New Spot
        </Link>
      </div>

      {/* Earnings summary */}
      {typedSpots.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <div className="bg-gradient-to-br from-indigo-600 to-purple-600 text-white rounded-2xl p-4 col-span-2 sm:col-span-1">
            <p className="text-xs text-indigo-200 font-medium uppercase tracking-wide">Total Earned</p>
            <p className="mt-1 text-3xl font-extrabold">{totalEarned.toFixed(3)}</p>
            <p className="text-xs text-indigo-200 mt-0.5">SOL</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Spots</p>
            <p className="mt-1 text-3xl font-extrabold text-gray-900">{typedSpots.length}</p>
            <p className="text-xs text-gray-400 mt-0.5">listed</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Bookings</p>
            <p className="mt-1 text-3xl font-extrabold text-gray-900">{totalBookings}</p>
            <p className="text-xs text-gray-400 mt-0.5">total</p>
          </div>
          <div className={`rounded-2xl p-4 shadow-sm border ${activeBookings > 0 ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'}`}>
            <p className={`text-xs font-medium uppercase tracking-wide ${activeBookings > 0 ? 'text-green-500' : 'text-gray-400'}`}>Active Now</p>
            <p className={`mt-1 text-3xl font-extrabold ${activeBookings > 0 ? 'text-green-600' : 'text-gray-900'}`}>{activeBookings}</p>
            <p className={`text-xs mt-0.5 ${activeBookings > 0 ? 'text-green-400' : 'text-gray-400'}`}>in progress</p>
          </div>
        </div>
      )}

      {typedSpots.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
          <span className="text-5xl">🏠</span>
          <p className="mt-4 font-semibold text-gray-900">No spots listed yet</p>
          <p className="text-sm text-gray-500 mt-1">Add your first parking space to start earning SOL.</p>
          <Link
            href="/host/new"
            className="mt-6 inline-block px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700"
          >
            List a Spot
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {typedSpots.map((spot) => {
            const spotEarned = spot.bookings
              .filter((b) => b.status === 'confirmed' || b.status === 'completed')
              .reduce((s, b) => s + Number(b.total_price), 0)

            const rating = ratingsMap[spot.id]
            const now = new Date()
            const activeBooking = spot.bookings.find(
              (b) =>
                b.status === 'confirmed' &&
                new Date(b.start_time) <= now &&
                new Date(b.end_time) >= now
            )

            return (
              <div key={spot.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                {/* Spot header */}
                <div className="px-5 py-4 flex items-start justify-between gap-4 border-b border-gray-100">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-gray-900">{spot.address}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        !spot.is_available
                          ? 'bg-gray-100 text-gray-500'
                          : activeBooking
                          ? 'bg-red-100 text-red-600'
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {!spot.is_available ? 'Paused' : activeBooking ? 'Occupied' : 'Available'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {spot.lat.toFixed(5)}, {spot.lng.toFixed(5)} · {spot.price_per_hour} SOL/hr
                    </p>
                    {rating ? (
                      <div className="flex items-center gap-1.5 mt-1">
                        <StarRating rating={rating.avg_rating} size="sm" />
                        <span className="text-xs text-gray-400">
                          {rating.avg_rating} · {rating.review_count} review{rating.review_count !== 1 ? 's' : ''}
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 mt-1 italic">No reviews yet</p>
                    )}
                    {activeBooking && (
                      <p className="text-xs text-red-500 mt-1">
                        Free at {new Date(activeBooking.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-extrabold text-indigo-600">{spotEarned.toFixed(3)} SOL</p>
                    <p className="text-xs text-gray-400">
                      from {spot.bookings.length} booking{spot.bookings.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                {/* Bookings table */}
                {spot.bookings.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                          <th className="px-5 py-2 text-left font-medium">Start</th>
                          <th className="px-5 py-2 text-left font-medium">End</th>
                          <th className="px-5 py-2 text-left font-medium">Price</th>
                          <th className="px-5 py-2 text-left font-medium">Status</th>
                          <th className="px-5 py-2 text-left font-medium">Tx Hash</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {spot.bookings.map((booking) => {
                          const isActive =
                            booking.status === 'confirmed' &&
                            new Date(booking.start_time) <= now &&
                            new Date(booking.end_time) >= now
                          return (
                            <tr key={booking.id} className={isActive ? 'bg-red-50' : 'hover:bg-gray-50'}>
                              <td className="px-5 py-3 text-gray-700">
                                {new Date(booking.start_time).toLocaleString()}
                              </td>
                              <td className="px-5 py-3 text-gray-700">
                                {new Date(booking.end_time).toLocaleString()}
                              </td>
                              <td className="px-5 py-3 font-semibold text-indigo-600">
                                {booking.total_price} SOL
                              </td>
                              <td className="px-5 py-3">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                  isActive
                                    ? 'bg-red-100 text-red-600'
                                    : booking.status === 'confirmed'
                                    ? 'bg-green-100 text-green-700'
                                    : booking.status === 'cancelled'
                                    ? 'bg-red-100 text-red-600'
                                    : 'bg-blue-100 text-blue-700'
                                }`}>
                                  {isActive ? 'active now' : booking.status}
                                </span>
                              </td>
                              <td className="px-5 py-3 font-mono text-xs text-gray-400 truncate max-w-[160px]">
                                {booking.tx_hash ?? '—'}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="px-5 py-4 text-sm text-gray-400 italic">No bookings yet for this spot.</p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
