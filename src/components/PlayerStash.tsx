import { useState, type MouseEvent } from 'react'
import type { DataNode } from '../molot/DataNode'
import { PanelIcon } from './PanelIcon'
import { 
  getMostRecentItems, 
  getItemIconPath, 
  removeItemFromStash,
  getPlayerStashRoot
} from '../molot/StashService'
import {
  readNumberProperty,
  readStringProperty,
} from '../molot/DataNodeHelper'
import { getRarityColor } from '../theme/RarityColors'
import { RECENT_ITEMS_COUNT } from '../constants'

type PlayerStashProps = {
  onOpenStash: () => void
  onMoneyEarned?: (amount: number) => void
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

// --- Вспомогательные функции ---

// Получить все предметы из стэша, которые можно продать (sellable=true и tradeLocked=false)
const getAllSellableItems = (): StashItemViewModel[] => {
  const stashRoot = getPlayerStashRoot()
  const allItems: DataNode[] = []
  const queue: DataNode[] = [stashRoot]

  while (queue.length > 0) {
    const current = queue.shift()!
    const iidProp = current.getProperty('iid')
    if (iidProp) {
      const sellableStr = readStringProperty(current, 'Sellable', 'false')
      const tradeLockedStr = readStringProperty(current, 'TradeLocked', 'false')
      
      const sellable = sellableStr === 'true'
      const tradeLocked = tradeLockedStr === 'true'
      
      // Добавляем только те, что можно продать
      if (sellable && !tradeLocked) {
        allItems.push(current)
      }
      continue
    }
    current.getAllChildren().forEach((c: DataNode) => queue.push(c))
  }

  return allItems.map((n) => mapItemNodeToViewModel(n))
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
function mapItemNodeToViewModel(node: DataNode): StashItemViewModel {
  const iid = readNumberProperty(node, 'iid', 0)
  const name = readStringProperty(node, 'Name', `Item #${iid}`)
  const rarityLvl = readNumberProperty(node, 'RarityLvl', 1)
  const price = readNumberProperty(node, 'Price', 0)
  const sellableStr = readStringProperty(node, 'Sellable', 'false')
  const tradeLockedStr = readStringProperty(node, 'TradeLocked', 'false')

  const sellable = sellableStr === 'true'
  const tradeLocked = tradeLockedStr === 'true'
  const iconPath = getItemIconPath(node)

  return { iid, name, rarityLvl, price, sellable, tradeLocked, iconPath }
}

export const PlayerStash = ({ onOpenStash, onMoneyEarned }: PlayerStashProps) => {
  const [isPendingSell, setIsPendingSell] = useState(false)
  const recentNodes = getMostRecentItems(RECENT_ITEMS_COUNT)
  const items = recentNodes.map((n) => mapItemNodeToViewModel(n))
  
  // Проверяем, есть ли продаваемые предметы
  const sellableItems = getAllSellableItems()
  const hasSellableItems = sellableItems.length > 0

  const handleQuickSellClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    
    const sellableItems = getAllSellableItems()
    
    if (sellableItems.length === 0) {
      console.log('[PlayerStash] No items available for quick sell')
      return
    }

    if (isPendingSell) {
      // Второе нажатие - выполняем продажу
      const totalMoney = sellableItems.reduce((sum, item) => sum + item.price, 0)
      const soldItems = sellableItems.map(item => item.name).join(', ')
      
      console.log(`[PlayerStash] Quick selling ${sellableItems.length} items: ${soldItems}`)
      console.log(`[PlayerStash] Total money earned: ${totalMoney}`)
      
      // Удаляем проданные предметы из стэша
      sellableItems.forEach(item => {
        const removed = removeItemFromStash(item.iid)
        if (removed) {
          console.log(`[PlayerStash] Sold item: ${item.name} (iid: ${item.iid}) for ${item.price}`)
        } else {
          console.warn(`[PlayerStash] Failed to remove item: ${item.name} (iid: ${item.iid})`)
        }
      })
      
      // Вызываем callback для обновления денег игрока
      if (onMoneyEarned) {
        onMoneyEarned(totalMoney)
      }
      
      console.log(`[PlayerStash] Quick sell completed. Earned ${totalMoney} coins.`)
      setIsPendingSell(false) // Сбрасываем состояние после продажи
    } else {
      // Первое нажатие - устанавливаем состояние ожидания
      setIsPendingSell(true)
      console.log('[PlayerStash] Quick sell confirmation required. Click again to confirm.')
    }
  }

  // Сбрасываем состояние ожидания при открытии модального окна
  const handleOpenStash = () => {
    setIsPendingSell(false)
    onOpenStash()
  }

  return (
    <section className="player-stash">
      <div className="player-stash__header">
        <h2 className="player-stash__title">Инвентарь</h2>
        <div className="player-stash__actions">
          <button type="button" className="btn-secondary" onClick={handleOpenStash}>
            Открыть стэш
          </button>
          {hasSellableItems && (
            <button
              type="button"
              className={`btn-secondary btn-secondary--danger ${isPendingSell ? 'btn-secondary--warning' : ''}`}
              onClick={handleQuickSellClick}
            >
              {isPendingSell ? 'Нажмите ещё раз' : 'Быстрая продажа'}
            </button>
          )}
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