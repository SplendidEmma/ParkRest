import Link from 'next/link'
import ConnectWalletCTA from '@/components/ConnectWalletCTA'

export default function Home() {
  return (
    <div className="flex flex-col">

      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 text-white">
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-1/4 w-96 h-96 rounded-full bg-purple-400 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 rounded-full bg-indigo-400 blur-3xl" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 py-28 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 text-white/90 text-sm font-medium px-4 py-1.5 rounded-full mb-8 border border-white/20">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Powered by Solana — instant, low-fee payments
          </div>

          <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-tight">
            The smarter way<br />
            to <span className="text-indigo-300">park</span> &amp;{' '}
            <span className="text-purple-300">earn</span>
          </h1>

          <p className="mt-6 text-lg text-indigo-200 max-w-2xl mx-auto">
            ParkRest is a peer-to-peer parking marketplace. Drivers find and book nearby
            spots. Hosts list their driveways and earn SOL — no banks, no middlemen.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/auth/signup"
              className="px-7 py-3 bg-white text-indigo-800 font-semibold rounded-xl hover:bg-indigo-50 transition-colors shadow-lg"
            >
              Get Started Free
            </Link>
            <Link
              href="/listings"
              className="px-7 py-3 border border-white/30 text-white font-semibold rounded-xl hover:bg-white/10 transition-colors"
            >
              Browse Spots →
            </Link>
          </div>

          {/* Wallet CTA — client component */}
          <ConnectWalletCTA />
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="bg-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900">How It Works</h2>
          <p className="mt-3 text-gray-500">Three steps, on-chain settlement, zero friction.</p>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                icon: '🔍',
                title: 'Find a Spot',
                desc: 'Browse the map to find available parking near your destination in real time.',
              },
              {
                step: '02',
                icon: '◎',
                title: 'Pay with SOL',
                desc: 'Choose your time window and pay instantly with Solana — sub-cent fees, 400ms finality.',
              },
              {
                step: '03',
                icon: '✅',
                title: 'Park & Go',
                desc: 'Your booking is confirmed on-chain. Show the host your tx hash and you\'re done.',
              },
            ].map((item) => (
              <div key={item.step} className="flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-2xl mb-4">
                  {item.icon}
                </div>
                <span className="text-xs font-bold text-indigo-400 tracking-widest">{item.step}</span>
                <h3 className="mt-1 text-lg font-bold text-gray-900">{item.title}</h3>
                <p className="mt-2 text-sm text-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FOR HOSTS ── */}
      <section className="bg-gray-50 py-20 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest">For Hosts</span>
            <h2 className="mt-2 text-3xl font-bold text-gray-900">
              Your driveway is worth money
            </h2>
            <p className="mt-4 text-gray-500">
              List your unused parking space in under 2 minutes. Set your price,
              toggle availability, and start earning SOL directly to your wallet —
              no invoices, no waiting.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-gray-600">
              {[
                '🏠 List any space — driveway, garage, lot',
                '💸 Receive SOL payments instantly on-chain',
                '📊 Track all bookings from your dashboard',
                '🔒 RLS-protected data — only you see your earnings',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">{item}</li>
              ))}
            </ul>
            <Link
              href="/host/new"
              className="mt-8 inline-block px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
            >
              Start Hosting →
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="text-center mb-6">
              <span className="text-4xl">📊</span>
              <p className="mt-2 font-bold text-gray-900">Example Host Earnings</p>
            </div>
            {[
              { label: 'Downtown spot · 4h/day', price: '0.2', period: 'SOL / day' },
              { label: 'Suburb driveway · weekends', price: '0.8', period: 'SOL / week' },
              { label: 'Airport lot · daily', price: '3.5', period: 'SOL / week' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <span className="text-sm text-gray-600">{row.label}</span>
                <span className="text-sm font-bold text-indigo-600">
                  {row.price} <span className="font-normal text-gray-400">{row.period}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="bg-indigo-900 text-white py-16 px-4">
        <div className="max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          {[
            { value: '<0.001$', label: 'Transaction Fee' },
            { value: '400ms', label: 'Settlement Time' },
            { value: '100%', label: 'Non-custodial' },
            { value: '24/7', label: 'Availability' },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="text-3xl font-extrabold text-indigo-300">{stat.value}</p>
              <p className="mt-1 text-sm text-indigo-200">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="bg-white py-20 px-4 text-center">
        <h2 className="text-3xl font-bold text-gray-900">Ready to park smarter?</h2>
        <p className="mt-3 text-gray-500 max-w-md mx-auto">
          Join ParkRest today — connect your Phantom wallet, sign up, and find your first spot in minutes.
        </p>
        <div className="mt-8 flex flex-wrap gap-4 justify-center">
          <Link
            href="/auth/signup"
            className="px-7 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
          >
            Create Account
          </Link>
          <Link
            href="/listings"
            className="px-7 py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
          >
            View Map
          </Link>
        </div>
      </section>

    </div>
  )
}
