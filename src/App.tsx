import { useState } from 'react'
import './App.css'
import { useFarmState } from './hooks/useFarmState'
import { usePlayerState } from './hooks/usePlayerState'
import { usePlantGrowth } from './hooks/usePlantGrowth'
import { useStableWork } from './hooks/useStableWork'
import { FarmGrid } from './components/FarmGrid'
import { PlayerPanel } from './components/PlayerPanel'
import { TimeControls } from './components/TimeControls'
import { TimeWidget } from './components/TimeWidget'
import { MolotDebugTree } from './components/MolotDebugTree'
import { PlayerStash } from './components/PlayerStash'
import { StashModal } from './components/StashModal'
import { PlantingModal } from './components/PlantingModal'
import { FarmWindowSwitcher } from './components/FarmWindowSwitcher'
import { StablePanel } from './components/StablePanel'
import { BuildingsPanel } from './components/BuildingsPanel'
import { ShopPanel } from './components/ShopPanel'
import { PasturesPanel } from './components/PasturesPanel'
import type { Dispatch, SetStateAction } from 'react'
import type { FarmPlot, FarmState, PlayerState } from './types'
import { PLOT_UNLOCK_PRICE } from './constants'
import { GameTimeProvider, useGameTime } from './hooks/useGameTime'
import { getPlayerHierarchyRoot } from './molot/playerHierarchy'
import type { DataNode } from './molot/DataNode'
import { writeStringProperty, writeNumberProperty, readNumberProperty, readStringProperty } from './molot/DataNodeHelper'
import { removeItemFromStash } from './molot/StashService'
import { ItemCreator } from './molot/ItemCreator'
import { capitalizeFirst } from './utils/ext'
import { NodeTag } from './molot/NodeTag'
import { getPlayerStashRoot } from './molot/StashService'

type HandlePlotClickDeps = {
  farmState: FarmState
  setFarmState: Dispatch<SetStateAction<FarmState>>
  setPlayerState: Dispatch<SetStateAction<PlayerState>>
  setIsPlantingOpen: Dispatch<SetStateAction<boolean>>
  setSelectedPlotId: Dispatch<SetStateAction<string | null>>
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

export const handlePlotClick =
  ({ farmState, setFarmState, setPlayerState, setIsPlantingOpen, setSelectedPlotId }: HandlePlotClickDeps) =>
  (id: string) => {
    const targetPlot = farmState.find((plot) => plot.id === id)
    if (!targetPlot) return

    const molotPlotNode = getMolotPlotNodeById(id)

    // 5.1. Клик по закрытому участку
    if (targetPlot.type === 'locked') {
      setPlayerState((prevPlayer: PlayerState) => {
        if (prevPlayer.money < PLOT_UNLOCK_PRICE) {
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
          money: prevPlayer.money - PLOT_UNLOCK_PRICE,
          currentPlots: prevPlayer.currentPlots + 1,
        }
      })

      return
    }

    // 5.2. Клик по пустому открытому участку
    if (targetPlot.type === 'field' && targetPlot.plantStatus === 'empty') {
      setSelectedPlotId(id)
      setIsPlantingOpen(true)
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

          // Generate drops from planted item
          const plantedItem = molotPlotNode.getAllChildren().find((c: DataNode) => c.getChild('Plantable'))
          if (plantedItem) {
            const drops = ItemCreator.getInstance().generateDrops(plantedItem)
            const stashRoot = getPlayerStashRoot()    
            for (const drop of drops) {
              const typeId = readStringProperty(drop, 'TypeId', '')
              const groupName = capitalizeFirst(typeId)
              const groupNode = stashRoot.getChild(groupName) ?? stashRoot.addChildWithName(groupName, NodeTag.Item)
              groupNode.addChild(drop)
            }
            molotPlotNode.removeChild(plantedItem)
          }
        }

        return nextFarmState
      })

      // addMoney(HARVEST_REWARD) // Removed, using ItemCreator instead
    }
  }

function AppContent() {
  const { farmState, setFarmState } = useFarmState()
  const { playerState, setPlayerState, addMoney } = usePlayerState()
  const { currentTime } = useGameTime()
  const { } = useStableWork() // Initialize stable work to run regardless of StablePanel visibility
  const [isDebugOpen, setIsDebugOpen] = useState(false)
  const [isStashOpen, setIsStashOpen] = useState(false)
  const [isPlantingOpen, setIsPlantingOpen] = useState(false)
  const [isShopOpen, setIsShopOpen] = useState(false)
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null)
  const [activeWindow, setActiveWindow] = useState<'farm' | 'stable' | 'buildings' | 'pastures'>('farm')

  usePlantGrowth({ setFarmState })

  const handlePlant = (itemNode: DataNode) => {
    if (!selectedPlotId) return

    const iid = readNumberProperty(itemNode, 'iid', 0)
    removeItemFromStash(iid)

    const plotNode = getMolotPlotNodeById(selectedPlotId)
    if (!plotNode) return

    // Move item to plot
    itemNode.parent?.removeChild(itemNode)
    plotNode.addChild(itemNode)

    // Set growth time
    const plantable = itemNode.getChild('Plantable')
    const growthTime = plantable ? readNumberProperty(plantable, 'GrowthTime', 0) : 0
    writeNumberProperty(plotNode, 'GrowthTime', growthTime)

    // Set status and plantedAt
    writeStringProperty(plotNode, 'Status', 'planted')

    setFarmState(prev => {
      const index = prev.findIndex(p => p.id === selectedPlotId)
      if (index === -1) return prev
      const updated: FarmPlot = { ...prev[index], plantStatus: 'planted', plantedAt: currentTime }
      const next = [...prev]
      next[index] = updated
      return next
    })
  }

  const handlePlotClickInstance = handlePlotClick({
    farmState,
    setFarmState,
    setPlayerState,
    setIsPlantingOpen,
    setSelectedPlotId,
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

      <PlayerStash 
        onOpenStash={() => setIsStashOpen(true)} 
        onMoneyEarned={(amount) => addMoney(amount)}
      />

      <TimeWidget />
      <TimeControls />

      <div style={{ marginTop: '1rem', textAlign: 'center' }}>
        <button type="button" onClick={() => setIsShopOpen(true)}>
          Магазин
        </button>
      </div>

      <FarmWindowSwitcher activeWindow={activeWindow} setActiveWindow={setActiveWindow} />

      <section>
        {activeWindow === 'farm' && (
          <>
            <h2>Ферма</h2>
            <FarmGrid
              farmState={farmState}
              onPlotClick={handlePlotClickInstance}
              canAffordUnlock={playerState.coins >= PLOT_UNLOCK_PRICE}
            />
          </>
        )}
        {activeWindow === 'stable' && (
          <>
            <h2>Стойла</h2>
            <StablePanel isDebug={true} />
          </>
        )}
        {activeWindow === 'buildings' && (
          <>
            <BuildingsPanel />
          </>
        )}
        {activeWindow === 'pastures' && (
          <>
            <PasturesPanel />
          </>
        )}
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
        onItemSold={(price) => addMoney(price)}
        isDebug={true}
      />

      <PlantingModal
        isOpen={isPlantingOpen}
        onClose={() => setIsPlantingOpen(false)}
        plotId={selectedPlotId || ''}
        onPlant={handlePlant}
      />

      <ShopPanel
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        playerState={playerState}
        addMoney={addMoney}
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
