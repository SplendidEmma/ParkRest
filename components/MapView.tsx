'use client'

import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/context/AuthContext'
import BookingModal from './BookingModal'
import StarRating from './StarRating'
import type { Spot, SpotRating } from '@/types'

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const availableIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
})

const bookedIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-grey.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
})

const topRatedIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
})

type ActiveBooking = { end_time: string }
type SpotWithStatus = Spot & { active_booking: ActiveBooking | null }

function getAvailabilityLabel(endTime: string): string {
  const diffMins = Math.ceil((new Date(endTime).getTime() - Date.now()) / 60_000)
  if (diffMins <= 0) return 'Available soon'
  if (diffMins < 60) return `Available in ${diffMins} min`
  return `Available in ${(diffMins / 60).toFixed(1)}h`
}

function FlyToUser() {
  const map = useMap()
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(({ coords }) => {
      map.flyTo([coords.latitude, coords.longitude], 14, { duration: 1.5 })
    })
  }, [map])
  return null
}

export default function MapView() {
  const [spots, setSpots] = useState<SpotWithStatus[]>([])
  const [ratings, setRatings] = useState<Record<string, SpotRating>>({})
  const [selectedSpot, setSelectedSpot] = useState<Spot | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()
  const { user } = useAuth()

  useEffect(() => {
    async function fetchAll() {
      let query = supabase.from('spots').select('*').eq('is_available', true)

      // Don't show the current user's own spots
      if (user) query = query.neq('host_id', user.id)

      const { data: spotsData, error } = await query

      if (error || !spotsData) { setLoading(false); return }

      const now = new Date().toISOString()

      // Active bookings + ratings in parallel
      const [withBookings, ratingsData] = await Promise.all([
        Promise.all(
          spotsData.map(async (spot) => {
            const { data: bookings } = await supabase
              .from('bookings')
              .select('end_time')
              .eq('spot_id', spot.id)
              .eq('status', 'confirmed')
              .lte('start_time', now)
              .gte('end_time', now)
              .order('end_time', { ascending: false })
              .limit(1)
            return { ...spot, active_booking: bookings?.[0] ?? null }
          })
        ),
        supabase.from('spot_ratings').select('*'),
      ])

      // Index ratings by spot_id
      const ratingsMap: Record<string, SpotRating> = {}
      for (const r of ratingsData.data ?? []) {
        ratingsMap[r.spot_id] = r as SpotRating
      }

      setSpots(withBookings)
      setRatings(ratingsMap)
      setLoading(false)
    }
    fetchAll()
  }, [user])

  const isTopRated = (spotId: string) => {
    const r = ratings[spotId]
    return r && r.avg_rating >= 4.5 && r.review_count >= 3
  }

  const availableCount = spots.filter((s) => !s.active_booking).length

  return (
    <div className="relative w-full h-full">
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80">
          <div className="flex flex-col items-center gap-3">
            <svg className="animate-spin w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            <p className="text-sm text-gray-500">Loading spots…</p>
          </div>
        </div>
      )}

      <MapContainer
        center={[40.7128, -74.006]}
        zoom={13}
        className="w-full h-full rounded-xl z-0"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FlyToUser />

        {spots.map((spot) => {
          const isBooked = !!spot.active_booking
          const topRated = !isBooked && isTopRated(spot.id)
          const rating = ratings[spot.id]
          const icon = isBooked ? bookedIcon : topRated ? topRatedIcon : availableIcon

          return (
            <Marker key={spot.id} position={[spot.lat, spot.lng]} icon={icon}>
              <Popup maxWidth={260}>
                <div className="p-1 space-y-2">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-gray-900 text-sm leading-snug">{spot.address}</p>
                    {topRated && (
                      <span className="shrink-0 text-xs bg-yellow-100 text-yellow-700 font-semibold px-2 py-0.5 rounded-full">
                        ⭐ Top Rated
                      </span>
                    )}
                  </div>

                  {/* Price */}
                  <p className="text-indigo-600 font-bold">
                    {spot.price_per_hour} SOL
                    <span className="text-gray-400 font-normal text-xs"> / hour</span>
                  </p>

                  {/* Rating */}
                  {rating ? (
                    <div className="flex items-center gap-2">
                      <StarRating rating={rating.avg_rating} size="sm" />
                      <span className="text-xs text-gray-500">
                        {rating.avg_rating} ({rating.review_count} review{rating.review_count !== 1 ? 's' : ''})
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic">No reviews yet</p>
                  )}

                  {/* Availability */}
                  {isBooked ? (
                    <div>
                      <div className="flex items-center gap-1.5 bg-red-50 text-red-600 text-xs font-semibold px-3 py-2 rounded-lg">
                        <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                        Unavailable
                      </div>
                      <p className="mt-1 text-xs text-gray-500 text-center">
                        {getAvailabilityLabel(spot.active_booking!.end_time)}
                      </p>
                    </div>
                  ) : (
                    <button
                      onClick={() => setSelectedSpot(spot)}
                      className="w-full py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                      Book This Spot
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      {/* Legend badge */}
      {!loading && (
        <div className="absolute top-3 right-3 z-10 bg-white rounded-xl shadow-md px-3 py-2 text-xs font-medium text-gray-700 border border-gray-200 space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-yellow-400" />
            Top rated
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-indigo-500" />
            {availableCount} available
          </div>
          {spots.length - availableCount > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-gray-400" />
              {spots.length - availableCount} booked
            </div>
          )}
        </div>
      )}

      {selectedSpot && (
        <BookingModal spot={selectedSpot} onClose={() => setSelectedSpot(null)} />
      )}
    </div>
  )
}
