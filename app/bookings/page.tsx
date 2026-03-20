import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import BookingsClient from './BookingsClient'

export default async function BookingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // RLS returns all bookings where user is driver OR host of the spot
  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      *,
      spots ( id, address, price_per_hour, lat, lng, is_available, host_id ),
      reviews ( id, rating, comment )
    `)
    .order('start_time', { ascending: false })

  return <BookingsClient bookings={bookings ?? []} userId={user.id} />
}
