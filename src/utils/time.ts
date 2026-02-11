import { BASE_GROWTH_TIME } from '../constants'

export const getGrowthDuration = (speedMultiplier: number): number => {
  if (speedMultiplier <= 0) return BASE_GROWTH_TIME
  return BASE_GROWTH_TIME / speedMultiplier
}

