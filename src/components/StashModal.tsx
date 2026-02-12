import { useState } from 'react'
import { getPlayerHierarchyRoot } from '../molot/playerHierarchy'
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

function mapItemNodeToRow(root: DataNode, node: DataNode): ItemRowViewModel {
  const iid = readNumberProperty(node, 'iid', 0)
  const name = readStringProperty(node, 'Name', `Item #${iid}`)
  const rarityLvl = readNumberProperty(node, 'RarityLvl', 1)
  const price = readNumberProperty(node, 'Price', 0)
  const sellableStr = readStringProperty(node, 'Sellable', 'false')
  const tradeLockedStr = readStringProperty(node, 'TradeLocked', 'false')

  const sellable = sellableStr === 'true'
  const tradeLocked = tradeLockedStr === 'true'
  const iconPath = getItemIconPath(root, node)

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
  // Локальный счетчик, чтобы форсировать перерисовку после изменений Molot-иерархии.
  const [, forceRefresh] = useState(0)

  if (!isOpen) return null

  const root = getPlayerHierarchyRoot()

  return (
    <div className="debug-modal-backdrop">
      <div className="stash-modal">
        <div className="stash-modal__header">
          <h2 className="stash-modal__title">Стэш игрока</h2>
          <div className="stash-modal__actions">
            <button type="button" onClick={onClose}>
              Закрыть
            </button>
          </div>
        </div>

        <div className="stash-modal__content">
          {ITEM_DEFINITIONS.map((typeDef) => {
            const items = getItemsByTypeId(root, typeDef.typeId)
            const count = items.length
            if (count === 0) {
              return null
            }

            const isExpanded = expandedTypeId === typeDef.typeId
            const toggle = () =>
              setExpandedTypeId((prev) =>
                prev === typeDef.typeId ? null : typeDef.typeId,
              )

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

                {isExpanded && (
                  <div className="stash-category__items">
                    {items.map((node) => {
                      const row = mapItemNodeToRow(root, node)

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
                        const removed = removeItemFromStash(root, row.iid)
                        if (!removed) return

                        onItemSold?.(row.price)
                        forceRefresh((v) => v + 1)
                      }

                      const handleGenerateLoot = async () => {
                        try {
                          const drops = await ItemCreator.getInstance().generateDrops(node)
                          for (const drop of drops) {
                            addItemToStash(root, drop)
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


