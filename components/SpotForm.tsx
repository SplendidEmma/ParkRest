'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/context/AuthContext'

export default function SpotForm() {
  const { user } = useAuth()
  const router = useRouter()
  const supabase = createClient()

  const [address, setAddress] = useState('')
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [pricePerHour, setPricePerHour] = useState('')
  const [isAvailable, setIsAvailable] = useState(true)
  const [loading, setLoading] = useState(false)
  const [geoLoading, setGeoLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const useMyLocation = () => {
    setGeoLoading(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLat(coords.latitude.toString())
        setLng(coords.longitude.toString())
        setGeoLoading(false)
      },
      () => {
        setError('Could not get your location. Enter coordinates manually.')
        setGeoLoading(false)
      }
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) { setError('Not authenticated'); return }
    setError(null)
    setLoading(true)

    const { error: dbErr } = await supabase.from('spots').insert({
      host_id: user.id,
      address,
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      price_per_hour: parseFloat(pricePerHour),
      is_available: isAvailable,
    })

    if (dbErr) {
      setError(dbErr.message)
    } else {
      setSuccess(true)
      setTimeout(() => {
        router.push('/host/listings')
        router.refresh()
      }, 1200)
    }
    setLoading(false)
  }

  if (success) {
    return (
      <div className="text-center py-8">
        <span className="text-4xl">✅</span>
        <p className="mt-3 font-semibold text-gray-900">Spot listed successfully!</p>
        <p className="text-sm text-gray-500">Redirecting to your listings…</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
        <input
          type="text"
          required
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="123 Main St, New York, NY"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
          <input
            type="number"
            step="any"
            required
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            placeholder="40.7128"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
          <input
            type="number"
            step="any"
            required
            value={lng}
            onChange={(e) => setLng(e.target.value)}
            placeholder="-74.0060"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={useMyLocation}
        disabled={geoLoading}
        className="text-sm text-indigo-600 font-medium hover:underline disabled:opacity-50 flex items-center gap-1"
      >
        {geoLoading ? (
          <>
            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Getting location…
          </>
        ) : (
          <>📍 Use my current location</>
        )}
      </button>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Price per hour (SOL)
        </label>
        <input
          type="number"
          step="0.01"
          min="0.01"
          required
          value={pricePerHour}
          onChange={(e) => setPricePerHour(e.target.value)}
          placeholder="0.05"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
        <div>
          <p className="text-sm font-medium text-gray-900">Available for booking</p>
          <p className="text-xs text-gray-500">Toggle off to pause bookings</p>
        </div>
        <button
          type="button"
          onClick={() => setIsAvailable(!isAvailable)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            isAvailable ? 'bg-indigo-600' : 'bg-gray-300'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              isAvailable ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors"
      >
        {loading ? 'Listing spot…' : 'List My Parking Spot'}
      </button>
    </form>
  )
}
