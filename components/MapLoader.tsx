'use client'

import dynamic from 'next/dynamic'

const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-xl">
      <p className="text-sm text-gray-500 animate-pulse">Loading map…</p>
    </div>
  ),
})

export default function MapLoader() {
  return <MapView />
}
