import type { DataNode } from '../molot/DataNode'
import { HARVEST_REWARD } from '../constants'
import { ensureNumberProperty, readStringProperty } from '../molot/DataNodeHelper'

type FarmPlotCellProps = {
  plotNode: DataNode
  plotId: string
  onClick: (id: string) => void
  canAffordUnlock: boolean
}

export const FarmPlotCell = ({ plotNode, plotId, onClick, canAffordUnlock }: FarmPlotCellProps) => {
  const handleClick = () => {
    onClick(plotId)
  }

  const rawStatus = readStringProperty(plotNode, 'Status', 'locked') as
    | 'locked'
    | 'empty'
    | 'planted'
    | 'growing'
    | 'ready'

  const isLocked = rawStatus === 'locked'
  const type: 'locked' | 'field' = isLocked ? 'locked' : 'field'
  const plantStatus: 'empty' | 'planted' | 'growing' | 'ready' =
    isLocked || rawStatus === 'empty' ? 'empty' : rawStatus

  const priceProp = ensureNumberProperty(plotNode, 'Price', 0)
  const effectivePrice = priceProp.getValue()

  let iconSrc = ''
  let iconAlt = ''
  let title = ''
  let growthPercent = 0

  if (type === 'locked') {
    iconSrc = '/state_tobuy.png'
    iconAlt = 'Участок можно купить'
    title = 'Закрытый участок — нажмите, чтобы купить'
  } else {
    if (plantStatus === 'empty') {
      iconSrc = '/state_empty.png'
      iconAlt = 'Пустой участок'
      title = 'Пустой участок — нажмите, чтобы посадить'
    }
    if (plantStatus === 'planted') {
      iconSrc = '/potato_0.png'
      iconAlt = 'Картофель только посажен'
      title = 'Семя посажено — подождите, пока вырастет'
      growthPercent = 33
    }
    if (plantStatus === 'growing') {
      iconSrc = '/potato_1.png'
      iconAlt = 'Картофель подрос'
      title = 'Растение растёт...'
      growthPercent = 66
    }
    if (plantStatus === 'ready') {
      iconSrc = '/potato_2.png'
      iconAlt = 'Картофель созрел'
      title = 'Урожай готов — нажмите, чтобы собрать'
      growthPercent = 100
    }
  }

  return (
    <button
      type="button"
      className={`farm-plot farm-plot--${type} farm-plot--${plantStatus} ${
        type === 'locked' && !canAffordUnlock ? 'farm-plot--locked-unaffordable' : ''
      }`}
      onClick={handleClick}
      title={title}
    >
      {type === 'locked' && (
        <div
          className={`plot-badge plot-badge--price ${
            !canAffordUnlock ? 'plot-badge--price-insufficient' : ''
          }`}
        >
          {effectivePrice} м.
        </div>
      )}
      {type === 'field' && plantStatus !== 'empty' && (
        <div className="growth-bar">
          <div className="growth-bar__fill" style={{ width: `${growthPercent}%` }} />
        </div>
      )}
      {type === 'field' && plantStatus === 'ready' && (
        <div className="plot-badge plot-badge--reward">{HARVEST_REWARD} м.</div>
      )}
      {iconSrc && (
        <img
          className="farm-plot__icon pixel-icon not-draggable"
          src={iconSrc}
          alt={iconAlt}
          aria-hidden={false}
        />
      )}
    </button>
  )
}

