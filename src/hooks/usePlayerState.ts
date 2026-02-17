import { useState } from 'react'
import type { PlayerState } from '../types'
import { getPlayerHierarchyRoot } from '../molot/playerHierarchy'
import { readNumberProperty, writeNumberProperty } from '../molot/DataNodeHelper'

const getPlayerStats = () => {
  const root = getPlayerHierarchyRoot()
  const stats = root.getPath(['Player', 'Stats'])
  if (!stats) throw new Error('Player stats node not found')
  return stats
}

const createPlayerState = (): PlayerState => {
  const stats = getPlayerStats()
  return {
    coins: readNumberProperty(stats, 'Money', 100), // Using Money property for coins
    money: readNumberProperty(stats, 'Money', 100), // Keep for backward compatibility
    harvested: readNumberProperty(stats, 'Harvested', 0),
    currentPlots: readNumberProperty(stats, 'CurrentPlots', 0),
  }
}

export const usePlayerState = () => {
  const [, forceUpdate] = useState({})

  // Function to trigger re-render when data changes
  const refresh = () => forceUpdate({})

  const playerState = createPlayerState()

  const setPlayerState = (updater: PlayerState | ((prev: PlayerState) => PlayerState)) => {
    const stats = getPlayerStats()
    const newState = typeof updater === 'function' ? updater(playerState) : updater
    
    // Update DataNode with new values
    writeNumberProperty(stats, 'Money', newState.money)
    writeNumberProperty(stats, 'Harvested', newState.harvested)
    writeNumberProperty(stats, 'CurrentPlots', newState.currentPlots)
    
    // Trigger re-render
    refresh()
  }

  const addMoney = (amount: number) => {
    setPlayerState((prev) => ({ ...prev, money: prev.money + amount }))
  }

  const buySomething = (targetMoneyAmount: number): boolean => {
    if (playerState.money >= targetMoneyAmount) {
      setPlayerState((prev) => ({ ...prev, money: prev.money - targetMoneyAmount }))
      return true
    }
    return false
  }

  // New direct DataNode methods
  const getMoney = (): number => playerState.money
  const getCurrentPlots = (): number => playerState.currentPlots
  const setMoney = (amount: number) => setPlayerState(prev => ({ ...prev, money: amount }))
  const setCurrentPlots = (amount: number) => setPlayerState(prev => ({ ...prev, currentPlots: amount }))

  return {
    playerState,
    setPlayerState,
    addMoney,
    buySomething,
    // New direct methods
    getMoney,
    getCurrentPlots,
    setMoney,
    setCurrentPlots,
    refresh
  }
}
