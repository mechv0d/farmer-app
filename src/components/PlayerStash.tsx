import type { MouseEvent } from 'react'
import { getPlayerHierarchyRoot } from '../molot/playerHierarchy'
import type { DataNode } from '../molot/DataNode'
import { PanelIcon } from './PanelIcon'
import { getMostRecentItems, getItemIconPath } from '../molot/StashService'
import {
  readNumberProperty,
  readStringProperty,
} from '../molot/DataNodeHelper'
import { getRarityColor } from '../theme/RarityColors'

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

  return {
    iid,
    name,
    rarityLvl,
    price,
    sellable,
    tradeLocked,
    iconPath,
  }
}

export const PlayerStash = ({ onOpenStash }: PlayerStashProps) => {
  const root = getPlayerHierarchyRoot()
  const recentNodes = getMostRecentItems(root, 5)
  const items = recentNodes.map((n) => mapItemNodeToViewModel(root, n))

  const handleQuickSellClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    // NOTE: Логика продажи пока не реализована — UI‑заглушка.
    // Реальную интеграцию с PlayerState и удалением из иерархии
    // можно добавить отдельно.
    // eslint-disable-next-line no-console
    console.log('[PlayerStash] Quick Sell Unlocked clicked (not implemented yet)')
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
            <div key={item.iid} className="player-stash-item">
              <div className="player-stash-item__icon-wrap">
                {item.iconPath ? (
                  <PanelIcon
                    src={item.iconPath}
                    alt={item.name}
                  />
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
              <div className="player-stash-item__info">
                <div className="player-stash-item__name-row">
                  <span className="player-stash-item__name">{item.name}</span>
                  {!item.sellable && (
                    <span className="player-stash-item__tag player-stash-item__tag--unsellable">
                      Нельзя продать
                    </span>
                  )}
                  {item.tradeLocked && (
                    <span className="player-stash-item__tag player-stash-item__tag--locked">
                      🔒
                    </span>
                  )}
                </div>
                <div className="player-stash-item__meta">
                  <span className="player-stash-item__price">
                    Цена:{' '}
                    {item.sellable ? (
                      <strong>{item.price}</strong>
                    ) : (
                      <span className="player-stash-item__price--dash">—</span>
                    )}
                  </span>
                  <span className="player-stash-item__iid">#{item.iid}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}


