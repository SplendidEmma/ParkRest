import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SpotForm from '@/components/SpotForm'
import Link from 'next/link'

export default async function NewSpotPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="mb-6">
        <Link href="/host/listings" className="text-sm text-indigo-600 hover:underline">
          ← My Listings
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-gray-900">List a Parking Spot</h1>
        <p className="mt-1 text-sm text-gray-500">
          Add your parking space to start earning SOL.
        </p>
      </div>
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <SpotForm />
      </div>
    </div>
  )
}
