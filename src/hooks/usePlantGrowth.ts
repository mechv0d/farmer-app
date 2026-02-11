import { useEffect } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { FarmState, FarmPlot, PlantStatus } from '../types'
import { BASE_GROWTH_TIME } from '../constants'
import { useGameTime } from './useGameTime'
import { getMolotPlotNodeById } from '../molot/farmPlots'
import { readNumberProperty, writeNumberProperty, writeStringProperty } from '../molot/DataNodeHelper'

type UsePlantGrowthParams = {
  setFarmState: Dispatch<SetStateAction<FarmState>>
}

export const usePlantGrowth = ({ setFarmState }: UsePlantGrowthParams) => {
  const { currentTime } = useGameTime()

  useEffect(() => {
    setFarmState((prevFarmState) => {
      let hasChanges = false

      const nextFarmState: FarmState = prevFarmState.map((plot) => {
        const molotNode = getMolotPlotNodeById(plot.id)

        // Закрытые участки/не поля — всегда синхронизируем как locked/empty и без роста.
        if (plot.type !== 'field') {
          if (molotNode) {
            writeStringProperty(molotNode, 'Status', plot.type === 'locked' ? 'locked' : 'empty')
            writeNumberProperty(molotNode, 'GrowthTimeLeft', 0)
          }
          return plot
        }

        if (plot.plantStatus === 'empty' || !plot.plantedAt) {
          if (molotNode) {
            writeStringProperty(molotNode, 'Status', 'empty')
            writeNumberProperty(molotNode, 'GrowthTimeLeft', 0)
          }
          return plot
        }

        const age = currentTime - plot.plantedAt

        const growthDuration =
          molotNode != null ? readNumberProperty(molotNode, 'GrowthTime', BASE_GROWTH_TIME) : BASE_GROWTH_TIME
        const twoIntervals = growthDuration * 2

        let nextStatus: PlantStatus = plot.plantStatus

        if (age >= twoIntervals) {
          nextStatus = 'ready'
        } else if (age >= growthDuration) {
          nextStatus = 'growing'
        } else {
          nextStatus = 'planted'
        }

        const remaining = Math.max(twoIntervals - age, 0)

        if (molotNode) {
          writeStringProperty(molotNode, 'Status', nextStatus)
          writeNumberProperty(molotNode, 'GrowthTimeLeft', remaining)
        }

        if (nextStatus === plot.plantStatus) {
          return plot
        }

        hasChanges = true
        const updatedPlot: FarmPlot = {
          ...plot,
          plantStatus: nextStatus,
        }

        return updatedPlot
      })

      return hasChanges ? nextFarmState : prevFarmState
    })
  }, [currentTime, setFarmState])
}


