import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { GameTimeContextType } from '../types'
import { DAY_PHASES, DEFAULT_SPEED_MULTIPLIER } from '../constants'
import { playerHierarchyRoot } from '../molot/playerHierarchy'
import { readNumberProperty, writeNumberProperty } from '../molot/DataNodeHelper'
import { applyBodyBackgroundForPhase, type DayPhaseId } from '../theme/backgrounds'

const TICK_INTERVAL_MS = 1000 / 30 // 30 тиков в секунду

// Event system for phase changes
type PhaseChangeCallback = (phaseId: string, dayCounter: number) => void
const phaseChangeListeners = new Set<PhaseChangeCallback>()

export function onPhaseChange(callback: PhaseChangeCallback) {
  phaseChangeListeners.add(callback)
  return () => phaseChangeListeners.delete(callback)
}

function notifyPhaseChange(phaseId: string, dayCounter: number) {
  phaseChangeListeners.forEach(callback => callback(phaseId, dayCounter))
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

// Quick getters for DataNode properties
const getCurrentTime = () => readNumberProperty(timeNode, 'currentTime', 0)
const getDayCounter = () => readNumberProperty(timeNode, 'dayCounter', 1)
const getPhaseIndex = () => readNumberProperty(timeNode, 'phaseIndex', 0)
const getTimeInTOD = () => readNumberProperty(timeNode, 'timeInTOD', 0)

// Quick setters
const setCurrentTime = (value: number) => writeNumberProperty(timeNode, 'currentTime', value)
const setDayCounter = (value: number) => writeNumberProperty(timeNode, 'dayCounter', value)
const setPhaseIndex = (value: number) => writeNumberProperty(timeNode, 'phaseIndex', value)
const setTimeInTOD = (value: number) => writeNumberProperty(timeNode, 'timeInTOD', value)

// Apply correct background as early as possible, based on initial phase
;(() => {
  const clampedIndex = Math.min(Math.max(0, getPhaseIndex()), DAY_PHASES.length - 1)
  const phaseId = DAY_PHASES[clampedIndex].id as DayPhaseId
  applyBodyBackgroundForPhase(phaseId)
})()

const GameTimeContext = createContext<GameTimeContextType | undefined>(undefined)

export const GameTimeProvider = ({ children }: { children: React.ReactNode }) => {
  const [tick, setTick] = useState(0)
  const [previousPhaseIndex, setPreviousPhaseIndex] = useState(getPhaseIndex())

  const [speedMultiplier, setSpeedMultiplier] = useState<number>(DEFAULT_SPEED_MULTIPLIER)
  const [isPaused] = useState<boolean>(false)

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (isPaused) {
        return
      }

      const delta = TICK_INTERVAL_MS * speedMultiplier

      // Read current values from DataNode
      let currentTime = getCurrentTime()
      let dayCounter = getDayCounter()
      let phaseIndex = getPhaseIndex()
      let timeInTOD = getTimeInTOD()

      currentTime += delta
      timeInTOD += delta

      let currentPhase = DAY_PHASES[phaseIndex]
      let phaseChanged = false

      // Возможен переход через несколько фаз, но в нормальном режиме
      // при небольшом delta обычно будет максимум один переход.
      while (timeInTOD >= currentPhase.duration) {
        timeInTOD -= currentPhase.duration
        phaseIndex += 1
        phaseChanged = true

        if (phaseIndex >= DAY_PHASES.length) {
          phaseIndex = 0
          dayCounter += 1
        }

        currentPhase = DAY_PHASES[phaseIndex]
      }

      // Write updated values to DataNode
      setCurrentTime(currentTime)
      setDayCounter(dayCounter)
      setPhaseIndex(phaseIndex)
      setTimeInTOD(timeInTOD)

      // Notify about phase changes
      if (phaseChanged && phaseIndex !== previousPhaseIndex) {
        const phaseId = DAY_PHASES[phaseIndex].id
        notifyPhaseChange(phaseId, dayCounter)
        setPreviousPhaseIndex(phaseIndex)
      }

      // Update body background when the phase changes
      const phaseId = DAY_PHASES[phaseIndex].id as DayPhaseId
      applyBodyBackgroundForPhase(phaseId)

      // Trigger re-render
      setTick(prev => prev + 1)
    }, TICK_INTERVAL_MS)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [speedMultiplier, isPaused, previousPhaseIndex])

  const currentPhase = useMemo(() => DAY_PHASES[getPhaseIndex()], [tick])

  const totalDayDuration = useMemo(
    () => DAY_PHASES.reduce((sum, phase) => sum + phase.duration, 0),
    []
  )

  const dayProgress = useMemo(() => {
    const phaseIndex = getPhaseIndex()
    const timeInTOD = getTimeInTOD()
    const completedPhasesDuration = DAY_PHASES.slice(0, phaseIndex).reduce(
      (sum, phase) => sum + phase.duration,
      0
    )

    const progress = (completedPhasesDuration + timeInTOD) / totalDayDuration
    // ограничим от 0 до 1 на всякий случай
    return Math.min(1, Math.max(0, progress))
  }, [tick, totalDayDuration])

  const contextValue: GameTimeContextType = {
    currentTime: getCurrentTime(),
    dayCounter: getDayCounter(),
    currentPhase,
    timeInTOD: getTimeInTOD(),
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


