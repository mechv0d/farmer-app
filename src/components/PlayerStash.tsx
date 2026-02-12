import { useState, type MouseEvent } from 'react'
import { getPlayerHierarchyRoot } from '../molot/playerHierarchy'
import type { DataNode } from '../molot/DataNode'
import { PanelIcon } from './PanelIcon'
import { getMostRecentItems, getItemIconPath } from '../molot/StashService'
import {
  readNumberProperty,
  readStringProperty,
} from '../molot/DataNodeHelper'
import { getRarityColor } from '../theme/RarityColors'
import { RECENT_ITEMS_COUNT } from '../constants'

type PlayerStashProps = {
  onOpenStash: () => void
}

type StashItemViewModel = {
  iid: number
  name: string
  rarityLvl: number
  price: number
  sellable: boolean
  tradeLocked: boolean
  iconPath: string
}

// --- Вспомогательный компонент для одного предмета ---
const StashItem = ({ item }: { item: StashItemViewModel }) => {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <div 
      className="player-stash-item"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ 
        position: 'relative', 
        backgroundColor: (!item.sellable || item.tradeLocked) ? '#ff000025' : undefined 
      }}
    >
      <div className="player-stash-item__icon-wrap">
        {item.iconPath ? (
          <PanelIcon src={item.iconPath} alt={item.name} />
        ) : (
          <div className="player-stash-item__icon-placeholder">?</div>
        )}
        <span
          className="player-stash-item__rarity"
          style={{ background: getRarityColor(item.rarityLvl) }}
        >
          &nbsp;
        </span>
      </div>

      {/* Показываем информацию только при наведении */}
      {isHovered && (
        <div className="player-stash-item__info">
          <div className="player-stash-item__name-row">
            <span className="player-stash-item__name">{item.name}</span>
            {item.tradeLocked && (
              <span className="player-stash-item__tag player-stash-item__tag--locked">
                🔒
              </span>
            )}
          </div>
          <div className="player-stash-item__meta">
            <span className="player-stash-item__price">
              {item.sellable ? (
                'Цена: '
              ) : (
                <span className="player-stash-item__tag player-stash-item__tag--unsellable">
                  Нельзя продать
                </span>
              )}
              {item.sellable ? (
                <strong>{item.price}</strong>
              ) : null}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

// --- Основной компонент ---
function mapItemNodeToViewModel(root: DataNode, node: DataNode): StashItemViewModel {
  const iid = readNumberProperty(node, 'iid', 0)
  const name = readStringProperty(node, 'Name', `Item #${iid}`)
  const rarityLvl = readNumberProperty(node, 'RarityLvl', 1)
  const price = readNumberProperty(node, 'Price', 0)
  const sellableStr = readStringProperty(node, 'Sellable', 'false')
  const tradeLockedStr = readStringProperty(node, 'TradeLocked', 'false')

  const sellable = sellableStr === 'true'
  const tradeLocked = tradeLockedStr === 'true'
  const iconPath = getItemIconPath(root, node)

  return { iid, name, rarityLvl, price, sellable, tradeLocked, iconPath }
}

export const PlayerStash = ({ onOpenStash }: PlayerStashProps) => {
  const root = getPlayerHierarchyRoot()
  const recentNodes = getMostRecentItems(root, RECENT_ITEMS_COUNT)
  const items = recentNodes.map((n) => mapItemNodeToViewModel(root, n))

  const handleQuickSellClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    console.log('[PlayerStash] Quick Sell Unlocked clicked')
  }

  return (
    <section className="player-stash">
      <div className="player-stash__header">
        <h2 className="player-stash__title">Инвентарь</h2>
        <div className="player-stash__actions">
          <button type="button" className="btn-secondary" onClick={onOpenStash}>
            Открыть стэш
          </button>
          <button
            type="button"
            className="btn-secondary btn-secondary--danger"
            onClick={handleQuickSellClick}
          >
            Быстрая продажа (разблок.)
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="player-stash__empty">В стэше пока нет предметов.</p>
      ) : (
        <div className="player-stash__items">
          {items.map((item) => (
            <StashItem key={item.iid} item={item} />
          ))}
        </div>
      )}
    </section>
  )
}