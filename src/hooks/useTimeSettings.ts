import { useState } from 'react'
import { DEFAULT_SPEED_MULTIPLIER } from '../constants'

export const useTimeSettings = () => {
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(DEFAULT_SPEED_MULTIPLIER)

  return {
    speedMultiplier,
    setSpeedMultiplier,
  }
}

