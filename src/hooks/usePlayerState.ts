import { useState } from 'react'
import type { PlayerState } from '../types'
import { getPlayerHierarchyRoot } from '../molot/playerHierarchy'
import { readNumberProperty, writeNumberProperty } from '../molot/DataNodeHelper'

const createInitialPlayerState = (): PlayerState => {
  const root = getPlayerHierarchyRoot()
  const stats = root.getPath(['Player', 'Stats'])
  if (!stats) throw new Error('Player stats node not found')

  return {
    money: readNumberProperty(stats, 'Money', 100),
    currentPlots: readNumberProperty(stats, 'CurrentPlots', 0),
  }
}

export const usePlayerState = () => {
  const [playerState, setPlayerStateInternal] = useState<PlayerState>(() => createInitialPlayerState())

  const setPlayerState = (updater: PlayerState | ((prev: PlayerState) => PlayerState)) => {
    setPlayerStateInternal((prev) => {
      const newState = typeof updater === 'function' ? updater(prev) : updater
      const root = getPlayerHierarchyRoot()
      const stats = root.getPath(['Player', 'Stats'])
      if (stats) {
        writeNumberProperty(stats, 'Money', newState.money)
        writeNumberProperty(stats, 'CurrentPlots', newState.currentPlots)
      }
      return newState
    })
  }

  const addMoney = (amount: number) => {
    setPlayerState((prev) => ({ ...prev, money: prev.money + amount }))
  }

  return {
    playerState,
    setPlayerState,
    addMoney,
  }
}

