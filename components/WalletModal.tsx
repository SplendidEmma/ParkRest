'use client'

import { useState, useEffect } from 'react'
import { useWallet } from '@/context/WalletContext'

export default function WalletModal() {
  const { walletAddress, balance, isFirstConnect, showModal, setShowModal } = useWallet()
  const [showAirdrop, setShowAirdrop] = useState(false)

  useEffect(() => {
    if (showModal && isFirstConnect) {
      const t = setTimeout(() => setShowAirdrop(true), 400)
      return () => clearTimeout(t)
    } else {
      setShowAirdrop(false)
    }
  }, [showModal, isFirstConnect])

  if (!showModal || !walletAddress) return null

  const short = `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={(e) => e.target === e.currentTarget && setShowModal(false)}
    >
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 text-center">
        {/* Logo */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-linear-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-3xl mb-4 shadow-lg">
          👻
        </div>
        <h2 className="text-xl font-bold text-gray-900">Phantom Wallet Connected</h2>
        <p className="mt-1 text-sm text-gray-500">Your wallet has been linked to ParkRest.</p>

        {/* Airdrop banner */}
        {showAirdrop && (
          <div className="mt-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl px-4 py-3 animate-pulse">
            <p className="text-xs font-semibold uppercase tracking-wide opacity-80">🎉 Devnet Airdrop</p>
            <p className="text-3xl font-extrabold mt-0.5">+10 SOL</p>
            <p className="text-xs opacity-80 mt-0.5">Added to your wallet</p>
          </div>
        )}

        {/* Balance */}
        <div className="mt-4 bg-gray-50 rounded-xl p-4 flex items-center justify-between">
          <div className="text-left">
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Balance</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-0.5">
              ◎ {balance != null ? balance.toFixed(4) : '10.0000'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Network</p>
            <div className="flex items-center gap-1.5 justify-end mt-1">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block" />
              <span className="text-xs text-green-600 font-semibold">Devnet</span>
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="mt-3 bg-gray-50 rounded-xl px-4 py-3">
          <p className="text-xs text-gray-400 mb-1 uppercase tracking-wide font-medium">Wallet Address</p>
          <p className="font-mono text-xs font-semibold text-indigo-700 break-all">{walletAddress}</p>
        </div>

        <button
          onClick={() => setShowModal(false)}
          className="mt-5 w-full py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
        >
          {isFirstConnect ? 'Start Parking!' : 'Continue'}
        </button>

        <p className="mt-2 text-xs text-gray-400">
          Short address: <span className="font-mono font-medium text-gray-600">{short}</span>
        </p>
      </div>
    </div>
  )
}
