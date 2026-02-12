import type { DataNode } from '../molot/DataNode'
import { HARVEST_REWARD } from '../constants'
import { ensureNumberProperty, readStringProperty } from '../molot/DataNodeHelper'
import { getPlayerHierarchyRoot } from '../molot/playerHierarchy'
import { getItemIconPath } from '../molot/StashService'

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

  const root = getPlayerHierarchyRoot()
  const anyNode = plotNode as unknown as { _children?: DataNode[] }
  const plantedItem = plantStatus !== 'empty' ? anyNode._children?.find((c: DataNode) => c.getChild('Plantable')) : undefined
  const plantedName = plantedItem ? readStringProperty(plantedItem, 'Name', 'Planted Item') : ''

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
      iconSrc = plantedItem ? getItemIconPath(root, plantedItem) : '/potato_0.png'
      iconAlt = plantedItem ? plantedName : 'Картофель только посажен'
      title = plantedItem ? `${plantedName} — Семя посажено — подождите, пока вырастет` : 'Картофель только посажен — подождите, пока вырастет'
      growthPercent = 33
    }
    if (plantStatus === 'growing') {
      iconSrc = plantedItem ? getItemIconPath(root, plantedItem) : '/potato_1.png'
      iconAlt = plantedItem ? plantedName : 'Картофель подрос'
      title = plantedItem ? `${plantedName} — Растение растёт...` : 'Картофель подрос — растёт...'
      growthPercent = 66
    }
    if (plantStatus === 'ready') {
      iconSrc = plantedItem ? getItemIconPath(root, plantedItem) : '/potato_2.png'
      iconAlt = plantedItem ? plantedName : 'Картофель созрел'
      title = plantedItem ? `${plantedName} — Урожай готов — нажмите, чтобы собрать` : 'Картофель созрел — нажмите, чтобы собрать'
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

