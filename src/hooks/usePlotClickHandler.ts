import type { Dispatch, SetStateAction } from 'react'
import type { FarmPlot, FarmState, PlayerState } from '../types'
import { HARVEST_REWARD, PLOT_UNLOCK_PRICE } from '../constants'
import { getMolotPlotNodeById } from '../molot/farmPlots'
import { readNumberProperty, writeNumberProperty, writeStringProperty } from '../molot/DataNodeHelper'

type UsePlotClickHandlerParams = {
  farmState: FarmState
  setFarmState: Dispatch<SetStateAction<FarmState>>
  setPlayerState: Dispatch<SetStateAction<PlayerState>>
  currentTime: number
}

export const usePlotClickHandler = ({
  farmState,
  setFarmState,
  setPlayerState,
  currentTime,
}: UsePlotClickHandlerParams) => {
  const handlePlotClick = (id: string) => {
    const targetPlot = farmState.find((plot) => plot.id === id)
    if (!targetPlot) return

    const molotPlotNode = getMolotPlotNodeById(id)

    // 5.1. Клик по закрытому участку
    if (targetPlot.type === 'locked') {
      setPlayerState((prevPlayer) => {
        if (prevPlayer.coins < PLOT_UNLOCK_PRICE) {
          // Недостаточно монет — ничего не покупаем
          return prevPlayer
        }

        setFarmState((prevFarmState) => {
          const index = prevFarmState.findIndex((plot) => plot.id === id)
          if (index === -1) return prevFarmState

          const plot = prevFarmState[index]
          if (plot.type !== 'locked') return prevFarmState

          const nextFarmState = [...prevFarmState]
          const updatedPlot: FarmPlot = {
            ...plot,
            type: 'field',
            plantStatus: 'empty',
            plantedAt: null,
          }
          nextFarmState[index] = updatedPlot

          if (molotPlotNode) {
            writeStringProperty(molotPlotNode, 'Status', 'empty')
            writeNumberProperty(molotPlotNode, 'GrowthTimeLeft', 0)
          }

          return nextFarmState
        })

        return {
          ...prevPlayer,
          coins: prevPlayer.coins - PLOT_UNLOCK_PRICE,
        }
      })

      return
    }

    // 5.2. Клик по пустому открытому участку
    if (targetPlot.type === 'field' && targetPlot.plantStatus === 'empty') {
      setFarmState((prevFarmState) => {
        const index = prevFarmState.findIndex((plot) => plot.id === id)
        if (index === -1) return prevFarmState

        const plot = prevFarmState[index]
        if (plot.type !== 'field' || plot.plantStatus !== 'empty') return prevFarmState

        const nextFarmState = [...prevFarmState]
        const updatedPlot: FarmPlot = {
          ...plot,
          plantStatus: 'planted',
          plantedAt: currentTime,
        }
        nextFarmState[index] = updatedPlot

        if (molotPlotNode) {
          const growthDuration = readNumberProperty(molotPlotNode, 'GrowthTime', 0)
          const twoIntervals = growthDuration * 2
          writeStringProperty(molotPlotNode, 'Status', 'planted')
          writeNumberProperty(molotPlotNode, 'GrowthTimeLeft', twoIntervals)
        }

        return nextFarmState
      })

      return
    }

    // 5.3. Клик по созревшему растению
    if (targetPlot.type === 'field' && targetPlot.plantStatus === 'ready') {
      setFarmState((prevFarmState) => {
        const index = prevFarmState.findIndex((plot) => plot.id === id)
        if (index === -1) return prevFarmState

        const plot = prevFarmState[index]
        if (plot.type !== 'field' || plot.plantStatus !== 'ready') return prevFarmState

        const nextFarmState = [...prevFarmState]
        const updatedPlot: FarmPlot = {
          ...plot,
          plantStatus: 'empty',
          plantedAt: null,
        }
        nextFarmState[index] = updatedPlot

        if (molotPlotNode) {
          writeStringProperty(molotPlotNode, 'Status', 'empty')
          writeNumberProperty(molotPlotNode, 'GrowthTimeLeft', 0)
        }

        return nextFarmState
      })

      setPlayerState((prevPlayer) => ({
        ...prevPlayer,
        harvested: prevPlayer.harvested + 1,
        coins: prevPlayer.coins + HARVEST_REWARD,
      }))
    }
  }

  return { handlePlotClick }
}





