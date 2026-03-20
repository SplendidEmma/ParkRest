'use client'

import { useWallet } from '@/context/WalletContext'

export default function ConnectWalletCTA() {
  const { walletAddress, connecting, connectWallet } = useWallet()

  if (walletAddress) {
    return (
      <div className="mt-6 inline-flex items-center gap-2 bg-white/10 text-white/90 text-sm px-4 py-2 rounded-full border border-white/20">
        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        Wallet connected · {walletAddress.slice(0, 6)}…{walletAddress.slice(-4)}
      </div>
    )
  }

  return (
    <div className="mt-6">
      <button
        onClick={connectWallet}
        disabled={connecting}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-purple-500 hover:bg-purple-400 disabled:opacity-50 text-white font-semibold rounded-xl transition-colors shadow-lg"
      >
        {connecting ? (
          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        ) : (
          <span>👻</span>
        )}
        {connecting ? 'Connecting…' : 'Connect Phantom Wallet'}
      </button>
      <p className="mt-2 text-xs text-indigo-300">No real wallet needed — demo mode</p>
    </div>
  )
}
