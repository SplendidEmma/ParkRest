'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/context/AuthContext'
import { useWallet } from '@/context/WalletContext'
import type { Spot } from '@/types'

type Props = {
  spot: Spot
  onClose: () => void
}

type Phase = 'form' | 'paying' | 'success'

function randomTxHash() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = 'mock_tx_'
  for (let i = 0; i < 32; i++) result += chars.charAt(Math.floor(Math.random() * chars.length))
  return result
}

export default function BookingModal({ spot, onClose }: Props) {
  const { user } = useAuth()
  const { balance, refreshBalance } = useWallet()
  const supabase = createClient()

  const now = new Date()
  now.setMinutes(0, 0, 0)
  now.setHours(now.getHours() + 1)
  const defaultStart = now.toISOString().slice(0, 16)
  const end = new Date(now)
  end.setHours(end.getHours() + 1)
  const defaultEnd = end.toISOString().slice(0, 16)

  const [startTime, setStartTime] = useState(defaultStart)
  const [endTime, setEndTime] = useState(defaultEnd)
  const [phase, setPhase] = useState<Phase>('form')
  const [txHash, setTxHash] = useState('')
  const [balanceAfter, setBalanceAfter] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const hours = Math.max(
    0,
    (new Date(endTime).getTime() - new Date(startTime).getTime()) / 3_600_000
  )
  const totalPrice = parseFloat((spot.price_per_hour * hours).toFixed(4))
  const hasEnoughBalance = balance == null || balance >= totalPrice

  const handlePay = async () => {
    if (!user) { setError('You must be logged in to book.'); return }
    if (hours <= 0) { setError('End time must be after start time.'); return }
    if (balance != null && balance < totalPrice) {
      setError(`Insufficient balance. You have ◎ ${balance.toFixed(4)} SOL but need ◎ ${totalPrice} SOL.`)
      return
    }
    setError(null)
    setPhase('paying')

    // Mock 2-second "transaction"
    await new Promise((r) => setTimeout(r, 2000))
    const hash = randomTxHash()

    // Atomic SOL transfer: driver → host
    const { error: transferErr } = await supabase.rpc('transfer_sol', {
      p_from_id: user.id,
      p_to_id: spot.host_id,
      p_amount: totalPrice,
    })

    if (transferErr) {
      setError(transferErr.message)
      setPhase('form')
      return
    }

    // Insert booking record
    const { error: dbErr } = await supabase.from('bookings').insert({
      spot_id: spot.id,
      driver_id: user.id,
      start_time: new Date(startTime).toISOString(),
      end_time: new Date(endTime).toISOString(),
      total_price: totalPrice,
      status: 'confirmed',
      tx_hash: hash,
    })

    if (dbErr) {
      setError(dbErr.message)
      setPhase('form')
      return
    }

    // Refresh balance and capture new value for success screen
    await refreshBalance()
    const { data: profile } = await supabase
      .from('profiles')
      .select('wallet_balance')
      .eq('id', user.id)
      .single()
    setBalanceAfter(profile?.wallet_balance != null ? Number(profile.wallet_balance) : null)

    setTxHash(hash)
    setPhase('success')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6">

        {/* ── SUCCESS ── */}
        {phase === 'success' && (
          <div className="text-center">
            <span className="text-5xl">🎉</span>
            <h2 className="mt-4 text-xl font-bold text-gray-900">Booking Confirmed!</h2>
            <p className="mt-2 text-sm text-gray-500">
              Your spot at <strong>{spot.address}</strong> has been reserved.
            </p>

            <div className="mt-4 bg-gray-50 rounded-xl p-3 text-left">
              <p className="text-xs font-medium text-gray-500 mb-1">Transaction Hash</p>
              <p className="text-xs font-mono text-indigo-600 break-all">{txHash}</p>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-400">Duration</p>
                <p className="font-semibold text-gray-900">{hours.toFixed(1)}h</p>
              </div>
              <div className="bg-red-50 rounded-lg p-3">
                <p className="text-xs text-red-400">Paid</p>
                <p className="font-bold text-red-600">-◎ {totalPrice}</p>
              </div>
              <div className="bg-indigo-50 rounded-lg p-3">
                <p className="text-xs text-indigo-400">Balance</p>
                <p className="font-bold text-indigo-700">
                  ◎ {balanceAfter != null ? balanceAfter.toFixed(2) : '—'}
                </p>
              </div>
            </div>

            <div className="mt-4 bg-indigo-50 rounded-xl px-4 py-3 text-left flex items-start gap-3">
              <span className="text-lg mt-0.5">⭐</span>
              <div>
                <p className="text-xs font-semibold text-indigo-700">Rate after parking</p>
                <p className="text-xs text-indigo-500 mt-0.5">
                  Once your time ends, visit{' '}
                  <Link href="/bookings" onClick={onClose} className="underline font-medium">
                    My Bookings
                  </Link>{' '}
                  to leave a review and help other drivers.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="mt-4 w-full py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors"
            >
              Done
            </button>
          </div>
        )}

        {/* ── PAYING ── */}
        {phase === 'paying' && (
          <div className="text-center py-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-50 mb-4">
              <svg className="animate-spin w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            </div>
            <p className="font-semibold text-gray-900">Processing Solana Transaction…</p>
            <p className="mt-1 text-sm text-gray-500">Transferring ◎ {totalPrice} SOL to host.</p>
          </div>
        )}

        {/* ── FORM ── */}
        {phase === 'form' && (
          <>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-gray-900">Book This Spot</h2>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>

            <div className="bg-gray-50 rounded-xl p-3 mb-5">
              <p className="text-sm font-medium text-gray-900">{spot.address}</p>
              <p className="text-xs text-gray-500 mt-0.5">{spot.price_per_hour} SOL / hour</p>
            </div>

            {/* Wallet balance indicator */}
            {balance != null && (
              <div className={`flex items-center justify-between text-xs rounded-lg px-3 py-2 mb-4 ${
                hasEnoughBalance ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
              }`}>
                <span>Your wallet balance</span>
                <span className="font-bold">◎ {balance.toFixed(4)} SOL</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                <input
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                <input
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {hours > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-400">Duration</p>
                  <p className="font-semibold text-gray-900">{hours.toFixed(1)} hours</p>
                </div>
                <div className={`rounded-lg p-3 ${!hasEnoughBalance ? 'bg-red-50' : 'bg-indigo-50'}`}>
                  <p className={`text-xs ${!hasEnoughBalance ? 'text-red-400' : 'text-indigo-400'}`}>Total</p>
                  <p className={`font-bold ${!hasEnoughBalance ? 'text-red-600' : 'text-indigo-700'}`}>
                    ◎ {totalPrice} SOL
                  </p>
                </div>
              </div>
            )}

            {!hasEnoughBalance && hours > 0 && (
              <p className="mt-2 text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                Insufficient balance. You need ◎ {totalPrice} SOL but only have ◎ {balance?.toFixed(4)}.
              </p>
            )}

            {error && (
              <p className="mt-3 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}

            <button
              onClick={handlePay}
              disabled={hours <= 0 || !hasEnoughBalance}
              className="mt-5 w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm font-semibold rounded-xl hover:from-purple-700 hover:to-indigo-700 disabled:opacity-40 transition-all flex items-center justify-center gap-2"
            >
              <span>◎</span>
              Pay {hours > 0 ? `${totalPrice} SOL` : ''} with Solana
            </button>
          </>
        )}
      </div>
    </div>
  )
}
