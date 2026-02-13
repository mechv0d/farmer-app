import React, { useState } from 'react'
import type { DataNode } from '../molot/DataNode'
import { BuildingService } from '../molot/BuildingService'
import { getBuildingRarityColor } from '../theme/RarityColors'
import { readNumberProperty, readStringProperty } from '../molot/DataNodeHelper'
import { usePlayerState } from '../hooks/usePlayerState'
import { ITEM_DEFINITIONS } from '../molot/ItemDefinitions'
import './BuildingsPanel.css'

// Function to get item name by typeId
const getItemName = (typeId: string): string => {
  const item = ITEM_DEFINITIONS.find(item => item.typeId === typeId)
  return item ? item.name : typeId
}

// Function to get icon path for building
const getBuildingIconPath = (building: DataNode): string => {
  // Check for CustomIcon first
  const customIcon = readStringProperty(building, 'CustomIcon', '')
  if (customIcon && customIcon !== 'undefined') {
    return customIcon
  }
  
  // Fall back to TypeId from ItemDefinitions
  const typeId = readStringProperty(building, 'TypeId', '')
  const item = ITEM_DEFINITIONS.find(item => item.typeId === typeId)
  return item ? item.iconPath : ''
}

interface BuildingCardProps {
  building: DataNode
  onDestroy: (building: DataNode, reward: number) => void
}

const BuildingCard: React.FC<BuildingCardProps> = ({ building, onDestroy }) => {
  const name = readStringProperty(building, 'Name', 'Неизвестное здание')
  const price = readNumberProperty(building, 'Price', 0)
  const rarityLvl = readNumberProperty(building, 'RarityLvl', 1)
  const rarityColor = getBuildingRarityColor(rarityLvl)
  const iconPath = getBuildingIconPath(building)
  const altText = name.charAt(0).toUpperCase()
  
  // Find Building subnode for DestroyAward
  const buildingSubnode = building.getAllChildren().find(child => 
    child.localName === 'Building' || child.fullName.includes('.Building')
  )
  const destroyAward = buildingSubnode ? 
    readNumberProperty(buildingSubnode, 'DestroyAward', price) : 
    price
  
  // Find Storage subnode
  const storageNode = building.getAllChildren().find(child => 
    child.localName === 'Storage' || child.fullName.includes('.Storage')
  )
  
  let storageInfo = null
  if (storageNode) {
    const itemTypeId = readStringProperty(storageNode, 'ItemTypeId', '')
    const maxCount = readNumberProperty(storageNode, 'MaxCount', 0)
    const currentCount = readNumberProperty(storageNode, 'CurrentCount', 0)
    const itemName = getItemName(itemTypeId)
    
    storageInfo = { itemTypeId, itemName, maxCount, currentCount, storageNode }
  }
  
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  
  const handleDestroyClick = () => {
    setShowConfirmDialog(true)
  }
  
  const handleConfirmDestroy = () => {
    onDestroy(building, destroyAward)
    setShowConfirmDialog(false)
  }
  
  const handleCancelDestroy = () => {
    setShowConfirmDialog(false)
  }
  
  return (
    <>
      <div className="building-card" style={{
        borderColor: rarityColor,
        borderStyle: 'solid',
        borderWidth: '2px'
      }}>
        {/* Building Icon */}
        <div className="building-card__icon" style={{
          border: `1px solid ${rarityColor}A0`
        }}>
          {iconPath ? (
            <img 
              src={iconPath} 
              alt={altText}
            />
          ) : (
            <span style={{ fontSize: '24px', fontWeight: 'bold' }}>
              {altText}
            </span>
          )}
        </div>
        
        {/* Building Info */}
        <div className="building-card__info">
          <h3 className="building-card__name" style={{ color: rarityColor }}>
            {name}
          </h3>
          
          <div className="building-card__rarity">
            Редкость: {rarityLvl}
          </div>
          
          {storageInfo && (
            <div className="building-card__storage">
              <span className="building-card__storage-label">Хранилище:</span>
              <div className="building-card__storage-control">
                <span className="building-card__storage-values">
                  {storageInfo.itemName} ({storageInfo.currentCount}/{storageInfo.maxCount})
                </span>
                <div className="building-card__storage-progress" style={{ borderColor: rarityColor }}>
                  <div 
                    className="building-card__storage-progress-bar"
                    style={{
                      width: `${(storageInfo.currentCount / storageInfo.maxCount) * 100}%`,
                      background: `linear-gradient(90deg, ${rarityColor}, ${rarityColor}dd)`
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Destroy Button */}
        <button
          type="button"
          onClick={handleDestroyClick}
          className="building-card__destroy-btn"
        >
          Уничтожить (+{destroyAward} монет)
        </button>
      </div>
      
      {/* Confirmation Dialog - moved outside card */}
      {showConfirmDialog && (
        <div className="building-confirm-dialog">
          <div className="building-confirm-dialog__content">
            <h3 className="building-confirm-dialog__title">Подтверждение уничтожения</h3>
            <p className="building-confirm-dialog__message">
              Вы уверены, что хотите уничтожить здание "{name}"? Вы получите {destroyAward} монет.
            </p>
            <div className="building-confirm-dialog__actions">
              <button
                type="button"
                onClick={handleCancelDestroy}
                className="building-confirm-dialog__btn building-confirm-dialog__btn--cancel"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleConfirmDestroy}
                className="building-confirm-dialog__btn building-confirm-dialog__btn--confirm"
              >
                Уничтожить
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

interface BuildingsPanelProps {
  className?: string
}

export const BuildingsPanel: React.FC<BuildingsPanelProps> = ({ className }) => {
  const [buildings, setBuildings] = useState<DataNode[]>([])
  const { addMoney } = usePlayerState()
  
  React.useEffect(() => {
    const playerBuildings = BuildingService.getPlayerBuildings()
    setBuildings(playerBuildings)
  }, [])
  
  const handleDestroyBuilding = (building: DataNode, reward: number) => {
    console.log(`Destroying building: ${building.fullName} for ${reward} coins`)
    
    // Add money to player using new API
    addMoney(reward)
    
    // Remove building from BuildingService
    BuildingService.removeBuilding(building)
    
    // Update local state
    setBuildings(prev => prev.filter(b => b.fullName !== building.fullName))
    
    console.log(`Building destroyed and ${reward} coins earned!`)
  }
  
  return (
    <div className={className}>
      <div className="buildings-panel">
        <h2>Здания</h2>
        
        {buildings.length === 0 ? (
          <p className="buildings-panel__empty">У вас пока нет зданий.</p>
        ) : (
          <div className="buildings-list">
            {buildings.map((building) => (
              <BuildingCard
                key={building.fullName}
                building={building}
                onDestroy={handleDestroyBuilding}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
