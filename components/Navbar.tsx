'use client'

import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { useWallet } from '@/context/WalletContext'
import { useRouter } from 'next/navigation'

export default function Navbar() {
  const { user, loading, signOut } = useAuth()
  const { walletAddress, balance, connecting, connectWallet } = useWallet()
  const router = useRouter()

  const handleSignOut = async () => {
    await signOut()
    router.push('/')
  }

  const shortAddress = walletAddress
    ? `${walletAddress.slice(0, 4)}…${walletAddress.slice(-4)}`
    : null

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">🅿️</span>
            <span className="font-bold text-xl text-gray-900">ParkRest</span>
          </Link>

          {/* Nav links */}
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-600">
            <Link href="/listings" className="hover:text-gray-900 transition-colors">
              Find Parking
            </Link>
            <Link href="/host/new" className="hover:text-gray-900 transition-colors">
              List a Space
            </Link>
            {user && (
              <Link href="/bookings" className="hover:text-gray-900 transition-colors">
                My Bookings
              </Link>
            )}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Wallet button */}
            {shortAddress ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-purple-200 bg-purple-50 text-purple-700 text-xs">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block shrink-0" />
                <span className="font-mono">{shortAddress}</span>
                {balance != null && (
                  <>
                    <span className="text-purple-300">|</span>
                    <span className="font-bold text-indigo-700">◎ {balance.toFixed(2)}</span>
                  </>
                )}
              </div>
            ) : (
              <button
                onClick={connectWallet}
                disabled={connecting}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-300 bg-purple-50 text-purple-700 text-sm font-medium hover:bg-purple-100 disabled:opacity-50 transition-colors"
              >
                {connecting ? (
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                ) : (
                  <span>👻</span>
                )}
                {connecting ? 'Connecting…' : 'Connect Wallet'}
              </button>
            )}

            {/* Auth */}
            {loading ? (
              <div className="h-8 w-20 bg-gray-100 rounded animate-pulse" />
            ) : user ? (
              <>
                <Link
                  href="/dashboard"
                  className="hidden sm:block text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
                >
                  Dashboard
                </Link>
                <button
                  onClick={handleSignOut}
                  className="text-sm font-medium px-3 py-1.5 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  href="/auth/signup"
                  className="text-sm font-medium px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
