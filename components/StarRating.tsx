'use client'

type Props = {
  rating: number      // current value
  max?: number
  interactive?: boolean
  size?: 'sm' | 'md' | 'lg'
  onChange?: (rating: number) => void
}

export default function StarRating({
  rating,
  max = 5,
  interactive = false,
  size = 'md',
  onChange,
}: Props) {
  const sizes = { sm: 'text-sm', md: 'text-xl', lg: 'text-3xl' }

  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }, (_, i) => i + 1).map((star) => {
        const filled = star <= Math.round(rating)
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange?.(star)}
            className={`${sizes[size]} leading-none transition-transform ${
              interactive ? 'cursor-pointer hover:scale-125' : 'cursor-default'
            } ${filled ? 'text-yellow-400' : 'text-gray-200'}`}
          >
            ★
          </button>
        )
      })}
    </div>
  )
}
