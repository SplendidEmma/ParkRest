'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from './AuthContext'

type WalletContextType = {
  walletAddress: string | null
  balance: number | null
  isFirstConnect: boolean
  connecting: boolean
  connectWallet: () => Promise<void>
  refreshBalance: () => Promise<void>
  showModal: boolean
  setShowModal: (v: boolean) => void
}

const WalletContext = createContext<WalletContextType>({
  walletAddress: null,
  balance: null,
  isFirstConnect: false,
  connecting: false,
  connectWallet: async () => {},
  refreshBalance: async () => {},
  showModal: false,
  setShowModal: () => {},
})

function fakeSolanaAddress() {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  let addr = ''
  for (let i = 0; i < 44; i++) addr += chars.charAt(Math.floor(Math.random() * chars.length))
  return addr
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const supabase = createClient()

  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [balance, setBalance] = useState<number | null>(null)
  const [isFirstConnect, setIsFirstConnect] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [showModal, setShowModal] = useState(false)

  // Load wallet address + balance from profile when user logs in
  useEffect(() => {
    if (!user) { setWalletAddress(null); setBalance(null); return }
    supabase
      .from('profiles')
      .select('wallet_address, wallet_balance')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        if (data?.wallet_address) setWalletAddress(data.wallet_address)
        if (data?.wallet_balance != null) setBalance(Number(data.wallet_balance))
      })
  }, [user])

  const refreshBalance = async () => {
    if (!user) return
    const { data } = await supabase
      .from('profiles')
      .select('wallet_balance')
      .eq('id', user.id)
      .single()
    if (data?.wallet_balance != null) setBalance(Number(data.wallet_balance))
  }

  const connectWallet = async () => {
    setConnecting(true)
    await new Promise((r) => setTimeout(r, 1000))
    const address = fakeSolanaAddress()
    setWalletAddress(address)

    // Check if this is a first-time wallet connection
    let firstTime = false
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('wallet_address, wallet_balance')
        .eq('id', user.id)
        .single()

      firstTime = !profile?.wallet_address
      setIsFirstConnect(firstTime)

      await supabase
        .from('profiles')
        .update({ wallet_address: address })
        .eq('id', user.id)

      // Set balance — will be 10 SOL from DB default for new profiles
      if (profile?.wallet_balance != null) {
        setBalance(Number(profile.wallet_balance))
      }
    } else {
      // Not logged in — show a mock 10 SOL balance
      firstTime = true
      setIsFirstConnect(true)
      setBalance(10)
    }

    setShowModal(true)
    setConnecting(false)
  }

  return (
    <WalletContext.Provider value={{
      walletAddress,
      balance,
      isFirstConnect,
      connecting,
      connectWallet,
      refreshBalance,
      showModal,
      setShowModal,
    }}>
      {children}
    </WalletContext.Provider>
  )
}

export const useWallet = () => useContext(WalletContext)
