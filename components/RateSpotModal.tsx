'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/context/AuthContext'
import StarRating from './StarRating'
import type { Booking } from '@/types'

type Props = {
  booking: Booking
  onClose: () => void
  onSubmitted: () => void
}

export default function RateSpotModal({ booking, onClose, onSubmitted }: Props) {
  const { user } = useAuth()
  const supabase = createClient()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || rating === 0) return
    setError(null)
    setLoading(true)

    const { error: dbErr } = await supabase.from('reviews').insert({
      booking_id: booking.id,
      spot_id: booking.spot_id,
      driver_id: user.id,
      rating,
      comment: comment.trim() || null,
    })

    if (dbErr) {
      setError(dbErr.message)
    } else {
      onSubmitted()
    }
    setLoading(false)
  }

  const address = booking.spots?.address ?? 'this spot'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">Rate Your Parking</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>

        <p className="text-sm text-gray-500 mb-5">
          How was your experience at <strong className="text-gray-800">{address}</strong>?
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Star picker */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Your rating</label>
            <div className="flex items-center gap-3">
              <StarRating rating={rating} interactive onChange={setRating} size="lg" />
              {rating > 0 && (
                <span className="text-sm text-gray-500">
                  {['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'][rating]}
                </span>
              )}
            </div>
            {rating === 0 && (
              <p className="mt-1 text-xs text-gray-400">Tap a star to rate</p>
            )}
          </div>

          {/* Comment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Comment <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Easy access, good lighting…"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || rating === 0}
            className="w-full py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-40 transition-colors"
          >
            {loading ? 'Submitting…' : 'Submit Review'}
          </button>
        </form>
      </div>
    </div>
  )
}
