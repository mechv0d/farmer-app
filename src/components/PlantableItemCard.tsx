import React from 'react'
import { PanelIcon } from './PanelIcon'
import { getRarityColor } from '../theme/RarityColors'

export interface PlantableItemCardProps {
  item: {
    iid: number
    name: string
    iconPath: string
    growthTime: number
    rarity: number
  }
  onClick: () => void
}

export const PlantableItemCard: React.FC<PlantableItemCardProps> = ({ item, onClick }) => {
  const rarityColor = getRarityColor(item.rarity)

  return (
    <div className="planting-modal__item">
      <button
        type="button"
        className="planting-modal__item-button"
        onClick={onClick}
      >
        <PanelIcon
          src={item.iconPath}
          alt={item.name}
          size={36}
        />
        <div className="planting-modal__item-info">
          <div className="planting-modal__item-name">{item.name}</div>
          {/* <div className="planting-modal__item-dash">—</div> */}
          <div className="planting-modal__item-rarity" style={{ color: rarityColor }}>
            Редкость {item.rarity}
          </div>
          <div className="planting-modal__item-growth">
            Время роста: {item.growthTime} мс
          </div>
        </div>
      </button>
    </div>
  )
}
