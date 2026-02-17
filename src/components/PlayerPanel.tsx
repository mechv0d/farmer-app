import type { PlayerState } from '../types'
import type { FarmState } from '../types'
import { StatPill } from './StatPill'

type PlayerPanelProps = {
  playerState: PlayerState
  farmState: FarmState
}

export const PlayerPanel = ({ playerState, farmState }: PlayerPanelProps) => {
  const openPlots = farmState.filter((plot) => plot.type === 'field').length
  const totalPlots = farmState.length

  return (
    <section>
      <h2>Состояние игрока</h2>
      <div className="info-row">
        <StatPill
          className="info-pill info-pill--coins"
          iconSrc="/money.png"
          iconAlt="Монеты"
        >
          Монеты:&nbsp;<strong>{playerState.coins}</strong>
        </StatPill>
        {/* <StatPill
          className="info-pill info-pill--harvest"
          iconSrc="/potato_1.png"
          iconAlt="Текущие участки"
        >
          Текущие участки:&nbsp;<strong>{playerState.currentPlots}</strong>
        </StatPill> */}
        <StatPill
          className="info-pill info-pill--plots"
          iconSrc="/potato_1.png"
          iconAlt="Открытые участки"
        >
          Участки:&nbsp;
          <strong>
            {openPlots} / {totalPlots}
          </strong>
        </StatPill>
        {/* <span className="info-pill info-pill--speed">
          ⏱ Скорость: <strong>x{speedMultiplier}</strong>
        </span> */}
      </div>
    </section>
  )
}

