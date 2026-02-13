import type { TimeOfDay } from './types'

export const BASE_GROWTH_TIME = 10_000

export const DEFAULT_SPEED_MULTIPLIER = 1

// Стоимость покупки закрытого участка
export const PLOT_UNLOCK_PRICE = 100

// Награда за сбор урожая (в монетах)
export const HARVEST_REWARD = 10

export const ANIMAL_ITEM_PREFIX = 'AnimalItem_'

// Количество выводимых последних предметов в инвентаре
export const RECENT_ITEMS_COUNT = 6

// Фазы суток и их длительности в игровых единицах времени
export const DAY_PHASES: TimeOfDay[] = [
  { id: 'morning', name: 'Утро', duration: 10_000 },
  { id: 'day', name: 'День', duration: 20_000 },
  { id: 'evening', name: 'Вечер', duration: 10_000 },
  { id: 'night', name: 'Ночь', duration: 15_000 },
]

