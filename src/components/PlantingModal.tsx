import { getPlayerHierarchyRoot } from '../molot/playerHierarchy'
import type { DataNode } from '../molot/DataNode'
import { getAllPlantableItems, getItemIconPath } from '../molot/StashService'
import { readNumberProperty, readStringProperty } from '../molot/DataNodeHelper'
import './PlantingModal.css'
import { PlantableItemCard } from './PlantableItemCard'

type PlantingModalProps = {
  isOpen: boolean
  onClose: () => void
  plotId: string
  onPlant: (itemNode: DataNode) => void
}

type PlantableItemViewModel = {
  iid: number
  name: string
  iconPath: string
  growthTime: number
  rarity: number
}

function mapPlantableItemToVM(root: DataNode, itemNode: DataNode): PlantableItemViewModel {
  const iid = readNumberProperty(itemNode, 'iid', 0)
  const name = readStringProperty(itemNode, 'Name', `Item #${iid}`)
  const iconPath = getItemIconPath(root, itemNode)
  const plantable = itemNode.getChild('Plantable')
  const growthTime = plantable ? readNumberProperty(plantable, 'GrowthTime', 0) : 0
  const rarity = readNumberProperty(itemNode, 'RarityLvl', 1)

  return {
    iid,
    name,
    iconPath,
    growthTime,
    rarity,
  }
}

export const PlantingModal = ({ isOpen, onClose, plotId, onPlant }: PlantingModalProps) => {
  if (!isOpen) return null

  const root = getPlayerHierarchyRoot()
  const plantableItems = getAllPlantableItems(root)
  const filteredItems = plantableItems.filter(item => readStringProperty(item, 'TradeLocked', 'false') !== 'true')
  const itemsVM = filteredItems.map(item => mapPlantableItemToVM(root, item))

  const handlePlant = (itemNode: DataNode) => {
    onPlant(itemNode)
    onClose()
  }

  return (
    <div className="planting-modal-backdrop">
      <div className="planting-modal">
        <div className="planting-modal__header">
          <h2 className="planting-modal__title">Выберите семя для посадки на участке {plotId}</h2>
          <div className="planting-modal__actions">
            <button type="button" onClick={onClose}>
              Закрыть
            </button>
          </div>
        </div>
        <div className="planting-modal__content">
          {itemsVM.length === 0 ? (
            <p>Нет доступных семян для посадки.</p>
          ) : (
            <div className="planting-modal__items">
              {itemsVM.map((item) => (
                <PlantableItemCard
                  key={item.iid}
                  item={item}
                  onClick={() => {
                    const itemNode = filteredItems.find(i => readNumberProperty(i, 'iid', 0) === item.iid)
                    if (itemNode) handlePlant(itemNode)
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
