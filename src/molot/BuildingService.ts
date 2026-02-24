import { DataNode } from "./DataNode";
import { readNumberProperty, readStringProperty, writeNumberProperty } from "./DataNodeHelper";
import { NodeTag } from "./NodeTag";
import { StringProperty, NumberProperty, DateTimeProperty } from "./Properties";
import { TemplateItem, TemplateExtra } from "./ShopTypes";

/**
 * Сервис для управления зданиями в игре
 * Отвечает за добавление стартовых зданий и будущее управление ими
 */
export class BuildingService {

  private static buildingsNode: DataNode | null = null;
  private static playerBuildings: DataNode[] = [];
  
  /**
   * Добавляет здание в иерархию игрока
   * @param buildingNode - узел здания со всеми дочерними элементами
   */
  static addBuildingToPlayer(buildingNode: DataNode): void {
    if (this.buildingsNode) {
      this.buildingsNode.addChild(buildingNode);
      // Запоминаем здание в массиве
      this.playerBuildings.push(buildingNode);
      console.log('Added building:', buildingNode.fullName);
    } else {
      console.error("Buildings node not found in hierarchy");
    }
  }

  /**
   * Загружает стартовые здания из kitstart данных
   * @param gameRoot - корневой узел игры
   * @param kitStartData - данные из player_kitstart.json
   */
  static loadStartBuildings(gameRoot: DataNode, kitStartData: any[]): void {
    this.buildingsNode = gameRoot.getPath(["Player", "Farm", "Buildings"]);
    this.playerBuildings = []; // Очищаем массив при загрузке
    
    // Find the Buildings node in the kitstart data
    const buildingsNode = kitStartData.find(node => node.fullName === "Buildings");
    if (buildingsNode && buildingsNode.children) {
      for (const buildingData of buildingsNode.children) {
        const buildingNode = createDataNodeFromJson(buildingData);
        this.addBuildingToPlayer(buildingNode);
      }
    }
  }

  /**
   * Получает все здания игрока
   * @returns массив узлов зданий
   */
  static getPlayerBuildings(): DataNode[] {
    return this.playerBuildings;
  }

  /**
   * Удаляет здание из иерархии игрока и из сервиса
   * @param buildingNode - узел здания для удаления
   */
  static removeBuilding(buildingNode: DataNode): void {
    // Remove from service's stored buildings array first
    const serviceIndex = this.playerBuildings.findIndex(building => building.fullName === buildingNode.fullName)
    if (serviceIndex !== -1) {
      this.playerBuildings.splice(serviceIndex, 1)
      console.log('Removed building from service:', buildingNode.fullName)
    }
    
    // Remove from buildings node in hierarchy using removeChild method
    if (this.buildingsNode) {
      this.buildingsNode.removeChild(buildingNode)
      console.log('Removed building from hierarchy:', buildingNode.fullName)
    }
    
    console.log('Building destruction completed for:', buildingNode.fullName)
  }

  // Storage management methods

  /**
   * Finds a building that has storage with the specified ItemTypeId
   * @param itemTypeId The ItemTypeId to search for
   * @returns DataNode of the building or null if not found
   */
  static hasBuildingWithStorageTypeId(itemTypeId: string): DataNode | null {
    for (const building of this.playerBuildings) {
      const storageNode = building.getAllChildren().find(child => 
        child.localName === 'Storage' || child.fullName.includes('.Storage')
      )
      
      if (storageNode) {
        const storedItemTypeId = readStringProperty(storageNode, 'ItemTypeId', '')
        if (storedItemTypeId === itemTypeId) {
          return building
        }
      }
    }
    return null
  }

  /**
   * Removes amount from building's storage
   * @param building The building node
   * @param removeAmount Amount to remove
   * @returns true if successful, false if insufficient amount
   */
  static removeFromBuildingStorage(building: DataNode, removeAmount: number): boolean {
    const storageNode = building.getAllChildren().find(child => 
      child.localName === 'Storage' || child.fullName.includes('.Storage')
    )
    
    if (!storageNode) return false
    
    const currentCount = readNumberProperty(storageNode, 'CurrentCount', 0)
    if (currentCount < removeAmount) return false
    
    const newCount = currentCount - removeAmount
    writeNumberProperty(storageNode, 'CurrentCount', newCount)
    
    console.log(`Removed ${removeAmount} from building storage. New count: ${newCount}`)
    return true
  }

  /**
   * Adds amount to building's storage (clamped to MaxCount)
   * @param building The building node
   * @param addAmount Amount to add (must be >= 0)
   */
  static addToBuildingStorage(building: DataNode, addAmount: number): void {
    if (addAmount < 0) return
    
    const storageNode = building.getAllChildren().find(child => 
      child.localName === 'Storage' || child.fullName.includes('.Storage')
    )
    
    if (!storageNode) return
    
    const currentCount = readNumberProperty(storageNode, 'CurrentCount', 0)
    const maxCount = readNumberProperty(storageNode, 'MaxCount', 0)
    
    const newCount = Math.min(currentCount + addAmount, maxCount)
    writeNumberProperty(storageNode, 'CurrentCount', newCount)
    
    console.log(`Added ${addAmount} to building storage. New count: ${newCount}`)
  }

  /**
   * Adds item to building storage if type matches and storage isn't full
   * @param building The building node
   * @param item The item to add
   * @returns true if successful, false otherwise
   */
  static addItemToStorage(building: DataNode, item: DataNode): boolean {
    const storageNode = building.getAllChildren().find(child => 
      child.localName === 'Storage' || child.fullName.includes('.Storage')
    )
    
    if (!storageNode) return false
    
    const storageItemTypeId = readStringProperty(storageNode, 'ItemTypeId', '')
    const itemTypeId = readStringProperty(item, 'TypeId', '')
    
    if (storageItemTypeId !== itemTypeId) return false
    
    const currentCount = readNumberProperty(storageNode, 'CurrentCount', 0)
    const maxCount = readNumberProperty(storageNode, 'MaxCount', 0)
    
    if (currentCount >= maxCount) return false
    
    this.addToBuildingStorage(building, 1)
    return true
  }

  /**
   * Checks if building has storage
   * @param building The building node
   * @returns true if building has storage
   */
  static hasStorage(building: DataNode): boolean {
    const storageNode = building.getAllChildren().find(child => 
      child.localName === 'Storage' || child.fullName.includes('.Storage')
    )
    return storageNode !== undefined
  }

  /**
   * Checks if any building has required amount of specified good
   * @param itemTypeId The ItemTypeId to search for
   * @param targetAmount The required amount
   * @returns true if found with sufficient amount
   */
  static hasRequiredGood(itemTypeId: string, targetAmount: number): boolean {
    for (const building of this.playerBuildings) {
      const storageNode = building.getAllChildren().find(child => 
        child.localName === 'Storage' || child.fullName.includes('.Storage')
      )
      
      if (storageNode) {
        const storedItemTypeId = readStringProperty(storageNode, 'ItemTypeId', '')
        if (storedItemTypeId === itemTypeId) {
          const currentCount = readNumberProperty(storageNode, 'CurrentCount', 0)
          if (currentCount >= targetAmount) {
            return true
          }
        }
      }
    }
    return false
  }

  /**
   * Consumes specified amount of good from any storage that contains it
   * @param goodTypeId The ItemTypeId to consume
   * @param amountToConsume The amount to consume
   * @returns true if successful, false if insufficient goods
   */
  static consumeGood(goodTypeId: string, amountToConsume: number): boolean {
    if (!this.hasRequiredGood(goodTypeId, amountToConsume)) {
      return false
    }
    
    // Find first building with sufficient amount and consume from it
    for (const building of this.playerBuildings) {
      const storageNode = building.getAllChildren().find(child => 
        child.localName === 'Storage' || child.fullName.includes('.Storage')
      )
      
      if (storageNode) {
        const storedItemTypeId = readStringProperty(storageNode, 'ItemTypeId', '')
        if (storedItemTypeId === goodTypeId) {
          const currentCount = readNumberProperty(storageNode, 'CurrentCount', 0)
          if (currentCount >= amountToConsume) {
            const success = this.removeFromBuildingStorage(building, amountToConsume)
            if (success) {
              console.log(`Consumed ${amountToConsume} of ${goodTypeId} from building storage`)
              return true
            }
          }
        }
      }
    }
    
    return false
  }

  /**
   * Находит здание по ID
   * @param buildingId - ID здания
   * @returns узел здания или null
   */
  static findBuildingById(buildingId: number): DataNode | null {
    const buildings = this.getPlayerBuildings();
    return buildings.find(building => {
      const iidProperty = building.properties.find(prop => prop.key === "iid");
      return iidProperty?.getValue() === buildingId;
    }) || null;
  }

  /**
   * Get building templates for shop purchase
   */
  static getBuildingTemplates(): TemplateItem[] {
    return [
      new TemplateItem(
        "silo",
        [
          TemplateExtra.createExtraBuilding("Silo"),
          TemplateExtra.createExtraStorage("seed", 100)
        ],
        "Силос",
        undefined,
        [1],
        true,
        NodeTag.Building,
        {1: 300}
      )
    ];
  }
}

/**
 * Вспомогательная функция для создания DataNode из JSON
 * Скопирована из playerHierarchy.ts для избежания циклических зависимостей
 */
function createDataNodeFromJson(json: any): DataNode {
  const name = json.fullName.split('.').pop();
  const tag = NodeTag.Item; // Assuming all are Item
  const node = new DataNode(name, undefined, tag);
  
  for (const prop of json.properties) {
    if (prop.typeName === 'Number') {
      node.properties.push(new NumberProperty(prop.key, prop.value));
    } else if (prop.typeName === 'String') {
      node.properties.push(new StringProperty(prop.key, prop.value));
    } else if (prop.typeName === 'DateTime') {
      node.properties.push(new DateTimeProperty(prop.key, new Date(prop.value)));
    }
  }
  
  for (const childJson of json.children) {
    const childNode = createDataNodeFromJson(childJson);
    node.addChild(childNode);
  }
  
  return node;
}
