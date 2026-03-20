import MapLoader from '@/components/MapLoader'

export default function ListingsPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center justify-between">
        <div>
          <h1 className="font-bold text-gray-900">Find Parking</h1>
          <p className="text-xs text-gray-500">Click a marker to see details and book</p>
        </div>
      </div>

      <div className="flex-1 p-3">
        <MapLoader />
      </div>
    </div>
  )
}
