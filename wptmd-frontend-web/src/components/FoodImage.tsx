import { useState } from 'react'
import { createFoodPlaceholder } from '../utils/format'

interface FoodImageProps {
  src?: string
  alt: string
  className?: string
}

export function FoodImage({ src, alt, className = '' }: FoodImageProps) {
  const [failed, setFailed] = useState(false)
  const fallback = createFoodPlaceholder(alt)

  return (
    <img
      src={!src || failed ? fallback : src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  )
}
