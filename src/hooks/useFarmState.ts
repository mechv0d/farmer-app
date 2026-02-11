import { useState } from 'react'
import type { FarmPlot, FarmState } from '../types'

const createInitialFarmState = (): FarmState => {
  const plots: FarmPlot[] = []

  const totalPlots = 9
  const openPlots = 4

  for (let index = 0; index < totalPlots; index++) {
    const id = `plot-${index + 1}`
    const isOpen = index < openPlots

    plots.push({
      id,
      type: isOpen ? 'field' : 'locked',
      plantStatus: isOpen ? 'empty' : 'empty',
      plantedAt: null,
    })
  }

  return plots
}

export const useFarmState = () => {
  const [farmState, setFarmState] = useState<FarmState>(() => createInitialFarmState())

  return {
    farmState,
    setFarmState,
  }
}

