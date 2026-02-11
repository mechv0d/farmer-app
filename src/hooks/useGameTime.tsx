import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { GameTimeContextType } from '../types'
import { DAY_PHASES, DEFAULT_SPEED_MULTIPLIER } from '../constants'
import { playerHierarchyRoot } from '../molot/playerHierarchy'
import { readNumberProperty, writeNumberProperty } from '../molot/DataNodeHelper'
import { applyBodyBackgroundForPhase, type DayPhaseId } from '../theme/backgrounds'

const TICK_INTERVAL_MS = 1000 / 30 // 30 тиков в секунду

type TimeState = {
  currentTime: number
  dayCounter: number
  phaseIndex: number
  timeInTOD: number
}

// --- Molot DataNode integration ---
// We use the global playerHierarchyRoot singleton and its "Time" child node
// to store the same time data as properties, so any part of the app can
// read/write it via the Molot hierarchy.

const timeNode = (() => {
  const node = playerHierarchyRoot.getChild('Time')
  if (!node) {
    throw new Error('Molot Time node (Game.Time) is missing in playerHierarchyRoot')
  }
  return node
})()

// Apply correct background as early as possible, based on initial phase
const initialPhaseIndexForBackground = (() => {
  const phaseIndex = readNumberProperty(timeNode, 'phaseIndex', 0)
  const clampedIndex = Math.min(Math.max(0, phaseIndex), DAY_PHASES.length - 1)
  const phaseId = DAY_PHASES[clampedIndex].id as DayPhaseId
  applyBodyBackgroundForPhase(phaseId)
  return clampedIndex
})()

const readInitialTimeState = (): TimeState => {
  return {
    currentTime: readNumberProperty(timeNode, 'currentTime', 0),
    dayCounter: readNumberProperty(timeNode, 'dayCounter', 1),
    phaseIndex: readNumberProperty(timeNode, 'phaseIndex', initialPhaseIndexForBackground),
    timeInTOD: readNumberProperty(timeNode, 'timeInTOD', 0),
  }
}

const GameTimeContext = createContext<GameTimeContextType | undefined>(undefined)

export const GameTimeProvider = ({ children }: { children: React.ReactNode }) => {
  const [timeState, setTimeState] = useState<TimeState>(readInitialTimeState)

  const [speedMultiplier, setSpeedMultiplier] = useState<number>(DEFAULT_SPEED_MULTIPLIER)
  const [isPaused] = useState<boolean>(false)

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (isPaused) {
        return
      }

      const delta = TICK_INTERVAL_MS * speedMultiplier

      setTimeState((prev) => {
        let { currentTime, dayCounter, phaseIndex, timeInTOD } = prev

        currentTime += delta
        timeInTOD += delta

        let currentPhase = DAY_PHASES[phaseIndex]

        // Возможен переход через несколько фаз, но в нормальном режиме
        // при небольшом delta обычно будет максимум один переход.
        while (timeInTOD >= currentPhase.duration) {
          timeInTOD -= currentPhase.duration
          phaseIndex += 1

          if (phaseIndex >= DAY_PHASES.length) {
            phaseIndex = 0
            dayCounter += 1
          }

          currentPhase = DAY_PHASES[phaseIndex]
        }

        const newState: TimeState = {
          currentTime,
          dayCounter,
          phaseIndex,
          timeInTOD,
        }

        // Sync to Molot Time node properties so they are globally visible
        writeNumberProperty(timeNode, 'currentTime', newState.currentTime)
        writeNumberProperty(timeNode, 'dayCounter', newState.dayCounter)
        writeNumberProperty(timeNode, 'phaseIndex', newState.phaseIndex)
        writeNumberProperty(timeNode, 'timeInTOD', newState.timeInTOD)

        // Update body background when the phase changes
        const phaseId = DAY_PHASES[newState.phaseIndex].id as DayPhaseId
        applyBodyBackgroundForPhase(phaseId)

        return newState
      })
    }, TICK_INTERVAL_MS)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [speedMultiplier, isPaused])

  const currentPhase = useMemo(() => DAY_PHASES[timeState.phaseIndex], [timeState.phaseIndex])

  const totalDayDuration = useMemo(
    () => DAY_PHASES.reduce((sum, phase) => sum + phase.duration, 0),
    []
  )

  const dayProgress = useMemo(() => {
    const completedPhasesDuration = DAY_PHASES.slice(0, timeState.phaseIndex).reduce(
      (sum, phase) => sum + phase.duration,
      0
    )

    const progress = (completedPhasesDuration + timeState.timeInTOD) / totalDayDuration
    // ограничим от 0 до 1 на всякий случай
    return Math.min(1, Math.max(0, progress))
  }, [timeState.phaseIndex, timeState.timeInTOD, totalDayDuration])

  const contextValue: GameTimeContextType = {
    currentTime: timeState.currentTime,
    dayCounter: timeState.dayCounter,
    currentPhase,
    timeInTOD: timeState.timeInTOD,
    dayProgress,
    speedMultiplier,
    setSpeedMultiplier,
    isPaused,
  }

  return <GameTimeContext.Provider value={contextValue}>{children}</GameTimeContext.Provider>
}

export const useGameTime = (): GameTimeContextType => {
  const context = useContext(GameTimeContext)
  if (!context) {
    throw new Error('useGameTime must be used within a GameTimeProvider')
  }
  return context
}


