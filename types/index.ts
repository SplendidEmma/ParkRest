export type Role = 'driver' | 'host'

export type Profile = {
  id: string
  role: Role
  wallet_address: string | null
  created_at: string
}

export type Spot = {
  id: string
  host_id: string
  lat: number
  lng: number
  address: string
  price_per_hour: number
  is_available: boolean
  created_at: string
}

export type Booking = {
  id: string
  spot_id: string
  driver_id: string
  start_time: string
  end_time: string
  total_price: number
  status: 'confirmed' | 'cancelled' | 'completed'
  tx_hash: string | null
  created_at: string
  spots?: Spot
  reviews?: Review[]
}

export type Review = {
  id: string
  booking_id: string
  spot_id: string
  driver_id: string
  rating: number
  comment: string | null
  created_at: string
}

export type SpotRating = {
  spot_id: string
  avg_rating: number
  review_count: number
}
