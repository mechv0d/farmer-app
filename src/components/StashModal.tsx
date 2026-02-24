import { useState } from 'react'
import type { DataNode } from '../molot/DataNode'
import { ITEM_DEFINITIONS } from '../molot/ItemDefinitions'
import {
  getItemsByTypeId,
  getItemIconPath,
  removeItemFromStash,
  addItemToStash,
} from '../molot/StashService'
import {
  readNumberProperty,
  readStringProperty,
  writeStringProperty,
} from '../molot/DataNodeHelper'
import { ItemCreator } from '../molot/ItemCreator'
import { PanelIcon } from './PanelIcon'
import { getRarityColor } from '../theme/RarityColors'

type StashModalProps = {
  isOpen: boolean
  onClose: () => void
  /**
   * Callback для зачисления монет игроку при продаже предмета.
   */
  onItemSold?: (price: number) => void
  /**
   * Enable debug features like loot generation from items.
   */
  isDebug?: boolean
}

type ItemRowViewModel = {
  iid: number
  name: string
  rarityLvl: number
  price: number
  sellable: boolean
  tradeLocked: boolean
  iconPath: string
  extraProps: { key: string; value: string }[]
}

const KNOWN_ITEM_PROP_KEYS = new Set([
  'iid',
  'TypeId',
  'Name',
  'Sellable',
  'Price',
  'TradeLocked',
  'RarityLvl',
  'CustomIcon',
  'CreatedAt',
])

function mapItemNodeToRow(node: DataNode): ItemRowViewModel {
  const iid = readNumberProperty(node, 'iid', 0)
  const name = readStringProperty(node, 'Name', `Item #${iid}`)
  const rarityLvl = readNumberProperty(node, 'RarityLvl', 1)
  const price = readNumberProperty(node, 'Price', 0)
  const sellableStr = readStringProperty(node, 'Sellable', 'false')
  const tradeLockedStr = readStringProperty(node, 'TradeLocked', 'false')

  const sellable = sellableStr === 'true'
  const tradeLocked = tradeLockedStr === 'true'
  const iconPath = getItemIconPath(node)

  const extraProps =
    node.properties
      ?.filter((p) => !KNOWN_ITEM_PROP_KEYS.has(p.key))
      .map((p) => ({
        key: p.key,
        value: String(p.getValue()),
      })) ?? []

  return {
    iid,
    name,
    rarityLvl,
    price,
    sellable,
    tradeLocked,
    iconPath,
    extraProps,
  }
}

export const StashModal = ({ isOpen, onClose, onItemSold, isDebug = false }: StashModalProps) => {
  const [expandedTypeId, setExpandedTypeId] = useState<string | null>(null)
  const [pendingSellTypeId, setPendingSellTypeId] = useState<string | null>(null)
  const [pendingDeleteIid, setPendingDeleteIid] = useState<number | null>(null)
  // Локальный счетчик, чтобы форсировать перерисовку после изменений Molot-иерархии.
  const [, forceRefresh] = useState(0)

  // Сбрасываем состояние ожидания при закрытии модального окна
  const handleClose = () => {
    setPendingSellTypeId(null)
    setPendingDeleteIid(null)
    onClose()
  }

  // Обработчик быстрой продажи категории
  const handleQuickSellCategory = (typeId: string) => {
    if (pendingSellTypeId === typeId) {
      // Второе нажатие - выполняем продажу
      const items = getItemsByTypeId(typeId)
      const sellableItems = items.filter(item => {
        const sellableStr = readStringProperty(item, 'Sellable', 'false')
        const tradeLockedStr = readStringProperty(item, 'TradeLocked', 'false')
        return sellableStr === 'true' && tradeLockedStr === 'false'
      })

      if (sellableItems.length === 0) {
        console.log(`[StashModal] No sellable items in category ${typeId}`)
        setPendingSellTypeId(null)
        return
      }

      let totalMoney = 0
      sellableItems.forEach(item => {
        const iid = readNumberProperty(item, 'iid', 0)
        const price = readNumberProperty(item, 'Price', 0)
        const removed = removeItemFromStash(iid)
        if (removed) {
          totalMoney += price
          console.log(`[StashModal] Sold item from category ${typeId}: iid ${iid} for ${price}`)
        }
      })

      if (totalMoney > 0) {
        onItemSold?.(totalMoney)
        console.log(`[StashModal] Quick sell category ${typeId}: earned ${totalMoney} coins`)
      }

      forceRefresh((v) => v + 1)
      setPendingSellTypeId(null)
    } else {
      // Первое нажатие - устанавливаем состояние ожидания
      setPendingSellTypeId(typeId)
    }
  }

  if (!isOpen) return null

  return (
    <div className="debug-modal-backdrop">
      <div className="stash-modal">
        <div className="stash-modal__header">
          <h2 className="stash-modal__title">Стэш игрока</h2>
          <div className="stash-modal__actions">
            <button type="button" onClick={handleClose}>
              Закрыть
            </button>
          </div>
        </div>

        <div className="stash-modal__content">
          {ITEM_DEFINITIONS.map((typeDef) => {
            const items = getItemsByTypeId(typeDef.typeId)
            const count = items.length
            if (count === 0) {
              return null
            }

            const isExpanded = expandedTypeId === typeDef.typeId
            
            // Проверяем, есть ли в категории предметы, которые можно продать
            const hasSellableItems = items.some(item => {
              const sellableStr = readStringProperty(item, 'Sellable', 'false')
              const tradeLockedStr = readStringProperty(item, 'TradeLocked', 'false')
              return sellableStr === 'true' && tradeLockedStr === 'false'
            })
            
            const toggle = () => {
              setPendingSellTypeId(null) // Сбрасываем состояние при переключении
              setPendingDeleteIid(null)
              setExpandedTypeId((prev) =>
                prev === typeDef.typeId ? null : typeDef.typeId,
              )
            }

            return (
              <div key={typeDef.typeId} className="stash-category">
                <button
                  type="button"
                  className="stash-category__header"
                  onClick={toggle}
                >
                  <div className="stash-category__icon-wrap">
                    {typeDef.iconPath ? (
                      <PanelIcon
                        src={typeDef.iconPath}
                        alt={typeDef.name}
                      />
                    ) : (
                      <div className="stash-category__icon-placeholder">?</div>
                    )}
                  </div>
                  <div className="stash-category__main">
                    <span className="stash-category__name">
                      {typeDef.name}
                    </span>
                    <span className="stash-category__count">
                      Предметов: <strong>{count}</strong>
                    </span>
                  </div>
                  <span className="stash-category__chevron">
                    {isExpanded ? '▲' : '▼'}
                  </span>
                </button>

                {/* Кнопка быстрой продажи категории */}
                {hasSellableItems && (
                  <div className="stash-category__actions">
                    <button
                      type="button"
                      className={`btn-secondary btn-secondary--danger ${pendingSellTypeId === typeDef.typeId ? 'btn-secondary--warning' : ''}`}
                      onClick={() => handleQuickSellCategory(typeDef.typeId)}
                    >
                      {pendingSellTypeId === typeDef.typeId 
                        ? 'Нажмите ещё раз' 
                        : 'Быстрая продажа (разблок.)'
                      }
                    </button>
                  </div>
                )}

                {isExpanded && (
                  <div className="stash-category__items">
                    {items.map((node) => {
                      const row = mapItemNodeToRow(node)

                      const handleToggleLock = () => {
                        const nextLocked = !row.tradeLocked
                        writeStringProperty(
                          node,
                          'TradeLocked',
                          nextLocked ? 'true' : 'false',
                        )
                        forceRefresh((v) => v + 1)
                      }

                      const handleSell = () => {
                        if (!row.sellable || row.tradeLocked) return
                        const removed = removeItemFromStash(row.iid)
                        if (!removed) return

                        onItemSold?.(row.price)
                        forceRefresh((v) => v + 1)
                      }

                      const handleGenerateLoot = async () => {
                        try {
                          const drops = await ItemCreator.getInstance().generateDrops(node)
                          for (const drop of drops) {
                            addItemToStash(drop)
                          }
                          forceRefresh((v) => v + 1)
                        } catch (error) {
                          console.error('Error generating loot from item:', error)
                        }
                      }

                      return (
                        <div
                          key={row.iid}
                          className="stash-item-row"
                        >
                          <div className="stash-item-row__icon-wrap">
                            {row.iconPath ? (
                              <PanelIcon
                                src={row.iconPath}
                                alt={row.name}
                                size={32}
                              />
                            ) : (
                              <div className="stash-item-row__icon-placeholder">
                                ?
                              </div>
                            )}
                          </div>
                          <div className="stash-item-row__main">
                            <div className="stash-item-row__top">
                              <span className="stash-item-row__name">
                                {row.name}
                              </span>
                              <span
                                className="stash-item-row__rarity"
                                style={{ color: getRarityColor(row.rarityLvl) }}
                              >
                                Редкость: <strong>{row.rarityLvl}</strong>
                              </span>
                            </div>
                            <div className="stash-item-row__middle">
                              <span className="stash-item-row__price">
                                Цена:{' '}
                                {row.sellable ? (
                                  <strong>{row.price}</strong>
                                ) : (
                                  <span className="stash-item-row__price--dash">
                                    —
                                  </span>
                                )}
                              </span>
                              <div className="stash-item-row__flags">
                                <button
                                  type="button"
                                  className="stash-item-row__lock-btn"
                                  onClick={handleToggleLock}
                                >
                                  {row.tradeLocked ? '🔒' : '🔓'}
                                </button>
                                {row.sellable && (
                                  <button
                                    type="button"
                                    className="stash-item-row__sell-btn"
                                    disabled={row.tradeLocked}
                                    onClick={handleSell}
                                  >
                                    Продать
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className={`stash-item-row__delete-btn ${row.tradeLocked ? 'btn-secondary' : (pendingDeleteIid === row.iid ? 'btn-secondary--warning' : 'btn-secondary--danger')}`}
                                  disabled={row.tradeLocked}
                                  onClick={() => {
                                    if (pendingDeleteIid === row.iid) {
                                      const removed = removeItemFromStash(row.iid)
                                      if (removed) {
                                        console.log(`[StashModal] Deleted item iid ${row.iid}`)
                                        forceRefresh(v => v + 1)
                                      }
                                      setPendingDeleteIid(null)
                                    } else {
                                      setPendingDeleteIid(row.iid)
                                    }
                                  }}
                                >
                                  🗑️
                                </button>
                                {isDebug && (
                                  <button
                                    type="button"
                                    className="stash-item-row__debug-btn"
                                    onClick={handleGenerateLoot}
                                  >
                                    [Debug] Создать лут из этого предмета
                                  </button>
                                )}
                              </div>
                            </div>
                            {row.extraProps.length > 0 && (
                              <div className="stash-item-row__extra">
                                {row.extraProps.map((p) => (
                                  <div
                                    key={p.key}
                                    className="stash-item-row__extra-prop"
                                  >
                                    <span className="stash-item-row__extra-key">
                                      {p.key}:
                                    </span>
                                    <span className="stash-item-row__extra-value">
                                      {p.value}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}


