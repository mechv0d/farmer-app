import { useState } from 'react'
import './App.css'
import { useFarmState } from './hooks/useFarmState'
import { usePlayerState } from './hooks/usePlayerState'
import { usePlantGrowth } from './hooks/usePlantGrowth'
import { FarmGrid } from './components/FarmGrid'
import { PlayerPanel } from './components/PlayerPanel'
import { TimeControls } from './components/TimeControls'
import { TimeWidget } from './components/TimeWidget'
import { MolotDebugTree } from './components/MolotDebugTree'
import { PlayerStash } from './components/PlayerStash'
import { StashModal } from './components/StashModal'
import type { Dispatch, SetStateAction } from 'react'
import type { FarmPlot, FarmState, PlayerState } from './types'
import { HARVEST_REWARD, PLOT_UNLOCK_PRICE } from './constants'
import { GameTimeProvider, useGameTime } from './hooks/useGameTime'
import { getPlayerHierarchyRoot } from './molot/playerHierarchy'
import type { DataNode } from './molot/DataNode'
import { writeStringProperty } from './molot/DataNodeHelper'

type HandlePlotClickDeps = {
  farmState: FarmState
  setFarmState: Dispatch<SetStateAction<FarmState>>
  setPlayerState: Dispatch<SetStateAction<PlayerState>>
  currentTime: number
}

const getMolotPlotNodeById = (id: string): DataNode | null => {
  const root = getPlayerHierarchyRoot()
  const plotsRoot = root.getPath(['Player', 'Farm', 'Plots'])
  if (!plotsRoot) return null

  const numericPart = id.replace('plot-', '')
  const index = Number.parseInt(numericPart, 10) - 1
  if (!Number.isFinite(index) || index < 0) return null

  return plotsRoot.getChild(String(index)) ?? null
}

export const createHandlePlotClick =
  ({ farmState, setFarmState, setPlayerState, currentTime }: HandlePlotClickDeps) =>
  (id: string) => {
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
          writeStringProperty(molotPlotNode, 'Status', 'planted')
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

function AppContent() {
  const { farmState, setFarmState } = useFarmState()
  const { playerState, setPlayerState } = usePlayerState()
  const { currentTime } = useGameTime()
  const [isDebugOpen, setIsDebugOpen] = useState(false)
  const [isStashOpen, setIsStashOpen] = useState(false)

  usePlantGrowth({ setFarmState })

  const handlePlotClick = createHandlePlotClick({
    farmState,
    setFarmState,
    setPlayerState,
    currentTime,
  })

  return (
    <div className="App">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <h1 style={{ marginBottom: 0 }}>Весёлая Ферма</h1>
        <button type="button" onClick={() => setIsDebugOpen(true)}>
          Открыть Molot debug
        </button>
      </div>

      <PlayerPanel playerState={playerState} farmState={farmState} />

      <PlayerStash onOpenStash={() => setIsStashOpen(true)} />

      <TimeWidget />
      <TimeControls />

      <section>
        <h2>Ферма</h2>
        <FarmGrid
          farmState={farmState}
          onPlotClick={handlePlotClick}
          canAffordUnlock={playerState.coins >= PLOT_UNLOCK_PRICE}
        />
      </section>

      {isDebugOpen && (
        <div className="debug-modal-backdrop">
          <div className="debug-modal">
            <div className="debug-modal__header">
              <h2 className="debug-modal__title">Molot playerHierarchy debug</h2>
              <div className="debug-modal__actions">
                <button type="button" onClick={() => setIsDebugOpen(false)}>
                  Закрыть
                </button>
              </div>
            </div>
            <div className="debug-modal__content">
              <MolotDebugTree />
            </div>
          </div>
        </div>
      )}

      <StashModal
        isOpen={isStashOpen}
        onClose={() => setIsStashOpen(false)}
        onItemSold={(price) =>
          setPlayerState((prev) => ({
            ...prev,
            coins: prev.coins + price,
          }))
        }
      />
    </div>
  )
}

function App() {
  return (
    <GameTimeProvider>
      <AppContent />
    </GameTimeProvider>
  )
}

export default App
