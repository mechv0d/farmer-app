export type PlantStatus = 'empty' | 'planted' | 'growing' | 'ready'

export type PlotType = 'locked' | 'field'

export type FarmPlot = {
  id: string
  type: PlotType
  plantStatus: PlantStatus
  /**
   * Момент посадки растения в игровых единицах времени (GameTime.currentTime).
   * null — если участок пустой или закрытый.
   */
  plantedAt: number | null
}

export type FarmState = FarmPlot[]

// Player stats computed from DataNode Player.Stats
export type PlayerState = {
  coins: number
  money: number
  harvested: number
  currentPlots: number
}

// --- Система игрового времени ---

export interface TimeOfDay {
  id: 'morning' | 'day' | 'evening' | 'night'
  name: string // Название на русском (Утро, День...)
  duration: number // Длительность этого периода в игровых единицах
}

export interface GameTimeContextType {
  currentTime: number // Общее игровое время (счетчик)
  dayCounter: number // Номер дня (начинается с 1)
  currentPhase: TimeOfDay // Текущий объект времени суток
  timeInTOD: number // Время, прошедшее в текущей фазе
  dayProgress: number // Процент завершения дня (0.0 - 1.0)
  speedMultiplier: number // Модификатор скорости
  setSpeedMultiplier: (v: number) => void // Управление скоростью
  isPaused: boolean // (Опционально) Пауза
}

