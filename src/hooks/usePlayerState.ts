import { useState } from 'react'
import type { PlayerState } from '../types'

export const PLAYER_INITIAL_COINS = 100

const createInitialPlayerState = (): PlayerState => ({
  coins: PLAYER_INITIAL_COINS,
  harvested: 0,
})

export const usePlayerState = () => {
  const [playerState, setPlayerState] = useState<PlayerState>(() => createInitialPlayerState())

  return {
    playerState,
    setPlayerState,
  }
}

