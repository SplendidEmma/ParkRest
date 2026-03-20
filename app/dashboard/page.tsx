import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DashboardClient from '@/components/DashboardClient'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // Profile + balance
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, wallet_address, wallet_balance')
    .eq('id', user.id)
    .single()

  // All bookings (RLS returns driver + host bookings)
  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      *,
      spots ( id, address, price_per_hour, host_id ),
      reviews ( id, rating, comment )
    `)
    .order('start_time', { ascending: false })

  // All spots owned by user + their bookings
  const { data: spots } = await supabase
    .from('spots')
    .select(`
      *,
      bookings ( id, total_price, status, start_time, end_time, driver_id )
    `)
    .eq('host_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <DashboardClient
      user={{ id: user.id, email: user.email ?? '' }}
      profile={profile ?? { role: 'driver', wallet_address: null, wallet_balance: 0 }}
      bookings={bookings ?? []}
      spots={spots ?? []}
    />
  )
}
