import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import { readNumberProperty, readStringProperty, writeNumberProperty, writeDateTimeProperty, writeStringProperty, calculateDropCount } from "./DataNodeHelper";
import { getPriceByRarity } from "./ItemDefinitions";
import { dropChances, lootTable, type DropChance } from "./LootTable";

/**
 * Singleton ItemCreator responsible for generating loot drops based on source items.
 * Implements probabilistic drop mechanics with rarity systems and chance containers.
 */
export class ItemCreator {
  private static instance: ItemCreator;
  private nextIid: number = 1000; // Starting instance ID

  private constructor() {
    // Singleton - private constructor
  }

  /**
   * Get the singleton instance of ItemCreator
   */
  public static getInstance(): ItemCreator {
    if (!ItemCreator.instance) {
      ItemCreator.instance = new ItemCreator();
    }
    return ItemCreator.instance;
  }

  /**
   * Main entry point for generating drops from a source item.
   * @param sourceItem The harvested or processed item DataNode
   * @returns Array of dropped item DataNodes
   */
  public generateDrops(sourceItem: DataNode): DataNode[] {
    const typeId = readStringProperty(sourceItem, "TypeId", "");
    if (!typeId) {
      console.warn("ItemCreator: Source item missing TypeId, cannot generate drops");
      return [];
    }

    const sourceRarity = readNumberProperty(sourceItem, "RarityLvl", 1);

    const chances = dropChances[typeId];
    if (!chances) {
      console.warn(`ItemCreator: No drop chances found for typeId: ${typeId}`);
      return [];
    }

    // Sort: StopOtherDropIfSelected = true first
    chances.sort((a, b) => Number(b.StopOtherDropIfSelected) - Number(a.StopOtherDropIfSelected));

    const droppedItems: DataNode[] = [];

    for (const chance of chances) {
      const drop = this.evaluateChance(chance, sourceRarity);
      if (drop) {
        droppedItems.push(...drop);
        // Check if we should stop processing other chances
        if (chance.StopOtherDropIfSelected) {
          break;
        }
      }
    }

    return droppedItems;
  }

  /**
   * Evaluates a single drop chance and returns dropped items if successful.
   * @param chance The drop chance configuration
   * @param sourceRarity Rarity of the source item
   * @returns Array of dropped items or null if chance fails
   */
  private evaluateChance(chance: DropChance, sourceRarity: number): DataNode[] | null {
    // Check rarity requirement
    if (chance.RarityLvlReq && !this.isRarityInRange(sourceRarity, chance.RarityLvlReq)) {
      return null;
    }

    // Check probability
    const roll = this.generateRandomFloat();
    if (roll > chance.Chance) {
      return null;
    }

    // Get drop parameters
    const count = calculateDropCount(chance.Count);
    const targetRarity = this.clampRarity(sourceRarity + chance.TargetItemRarityAdd);

    // Create items
    const items: DataNode[] = [];
    for (let i = 0; i < count; i++) {
      const item = this.createItemFromLoot(chance.DropLootId, targetRarity);
      if (item) {
        items.push(item);
      }
    }

    return items.length > 0 ? items : null;
  }

  // Calculation Methods

  private parseRarityRange(rangeStr: string): [number, number] {
    if (!rangeStr.includes("-")) {
      const single = parseInt(rangeStr, 10);
      if (!isNaN(single) && this.isValidRarity(single)) {
        return [single, single];
      }
      return [1, 1]; // Default
    }

    const parts = rangeStr.split("-");
    if (parts.length !== 2) return [1, 1];

    const min = parseInt(parts[0].trim(), 10);
    const max = parseInt(parts[1].trim(), 10);

    if (isNaN(min) || isNaN(max) || min > max) return [1, 1];

    return [Math.max(1, min), Math.min(5, max)];
  }

  private clampRarity(rarity: number): number {
    return Math.max(1, Math.min(5, Math.round(rarity)));
  }

  private isRarityInRange(rarity: number, rangeStr: string): boolean {
    const [min, max] = this.parseRarityRange(rangeStr);
    return rarity >= min && rarity <= max;
  }

  private isValidRarity(rarity: number): boolean {
    return Number.isInteger(rarity) && rarity >= 1 && rarity <= 5;
  }

  // Creation Methods

  private createItemFromLoot(lootId: string, rarity: number): DataNode | null {
    const lootItem = lootTable[lootId];
    if (!lootItem) {
      console.warn(`ItemCreator: No loot item found for id: ${lootId}`);
      return null;
    }

    // Create new item node
    const iid = this.getNextIid();
    const itemNode = new DataNode(iid.toString(), undefined, NodeTag.Item);

    // Set properties from loot item
    writeStringProperty(itemNode, "TypeId", lootItem.TypeId);
    writeStringProperty(itemNode, "Name", lootItem.Name);
    writeStringProperty(itemNode, "Sellable", lootItem.Sellable.toString());
    writeStringProperty(itemNode, "CustomIcon", lootItem.CustomIcon || "undefined");
    writeNumberProperty(itemNode, "RarityLvl", rarity);

    // Set price from loot table prices
    const priceLevel = lootItem.prices.find(p => p.level === rarity);
    if (priceLevel) {
      writeNumberProperty(itemNode, "Price", priceLevel.Price);
    } else {
      // Fallback to item definitions if not found
      const fallbackPrice = getPriceByRarity(lootItem.TypeId, rarity);
      writeNumberProperty(itemNode, "Price", fallbackPrice);
    }

    // Set instance-specific properties
    writeNumberProperty(itemNode, "iid", iid);
    writeDateTimeProperty(itemNode, "CreatedAt", new Date());
    writeStringProperty(itemNode, "TradeLocked", "false");

    // Add ExtraNodes if present
    if (lootItem.ExtraNodes?.Plantable) {
      const plantableNode = new DataNode("Plantable", itemNode, NodeTag.Item);
      itemNode.addChild(plantableNode);

      writeNumberProperty(plantableNode, "GrowthTime", lootItem.ExtraNodes.Plantable.GrowthTime);
      writeStringProperty(plantableNode, "GrowIconPhase0", lootItem.ExtraNodes.Plantable.GrowIconPhase0);
      writeStringProperty(plantableNode, "GrowIconPhase1", lootItem.ExtraNodes.Plantable.GrowIconPhase1);
      writeStringProperty(plantableNode, "GrowIconPhase2", lootItem.ExtraNodes.Plantable.GrowIconPhase2);
    }

    // Ensure required properties
    if (!readStringProperty(itemNode, "TypeId", "")) {
      console.warn("ItemCreator: Created item missing TypeId");
      return null;
    }

    return itemNode;
  }


  // Utility Methods

  private generateRandomFloat(): number {
    return Math.random(); // 0.0 to <1.0
  }

  public getNextIid(): number {
    return this.nextIid++;
  }

  /**
   * Creates a new item DataNode from raw parameters.
   * @param namePrefix Optional prefix for the item name
   * @param typeId The type identifier of the item
   * @param name The display name of the item
   * @param sellable Whether the item can be sold
   * @param price The price of the item
   * @param rarityLvl The rarity level of the item
   * @param customIcon Custom icon identifier (optional)
   * @returns A new DataNode representing the item
   */
  public createItemFromRaw(
    namePrefix: string = "",
    typeId: string,
    name: string,
    sellable: boolean,
    price: number,
    rarityLvl: number,
    customIcon?: string
  ): DataNode {
    const iid = this.getNextIid();
    const itemNode = new DataNode(namePrefix + iid.toString(), undefined, NodeTag.Item);

    // Set instance-specific properties
    writeNumberProperty(itemNode, "iid", iid);
    writeStringProperty(itemNode, "TypeId", typeId);
    writeStringProperty(itemNode, "Name", name);
    writeStringProperty(itemNode, "Sellable", sellable.toString());
    writeNumberProperty(itemNode, "Price", price);
    writeStringProperty(itemNode, "TradeLocked", "false");
    writeNumberProperty(itemNode, "RarityLvl", rarityLvl);
    writeStringProperty(itemNode, "CustomIcon", customIcon || "undefined");
    writeDateTimeProperty(itemNode, "CreatedAt", new Date());

    return itemNode;
  }

  /**
   * Adds a Plantable child node to an existing item.
   * @param itemNode The parent item node
   * @param growthTime The time required for growth in milliseconds
   * @returns The created Plantable child node
   */
  public addPlantableToItem(itemNode: DataNode, growthTime: number): DataNode {
    const plantableNode = itemNode.addChildWithName("Plantable", NodeTag.Item);
    
    writeNumberProperty(plantableNode, "GrowthTime", growthTime);
    
    return plantableNode;
  }

  /**
   * Adds an Animal child node to an existing item.
   * @param itemNode The parent item node
   * @param size The size of the animal
   * @param outputCount The count range of outputs (e.g., "1-2")
   * @param outputItemTypeId The type ID of the output item
   * @param outputIsSellable Whether the output item is sellable
   * @param outputCustomIcon Custom icon for the output item
   * @param inputItemTypeId The type ID of the required input item
   * @param inputItemCount The count of required input items
   * @returns The created Animal child node
   */
  public addAnimalToItem(
    itemNode: DataNode,
    size: number,
    outputCount: string,
    outputItemTypeId: string,
    outputIsSellable: boolean,
    outputCustomIcon: string,
    inputItemTypeId: string,
    inputItemCount: string
  ): DataNode {
    const animalNode = itemNode.addChildWithName("Animal", NodeTag.Item);
    
    writeNumberProperty(animalNode, "Size", size);
    writeStringProperty(animalNode, "OutputCount", outputCount);
    writeStringProperty(animalNode, "OutputItemTypeId", outputItemTypeId);
    writeStringProperty(animalNode, "OutputIsSellable", outputIsSellable.toString());
    writeStringProperty(animalNode, "OutputCustomIcon", outputCustomIcon);
    writeStringProperty(animalNode, "InputItemTypeId", inputItemTypeId);
    writeStringProperty(animalNode, "InputItemCount", inputItemCount);
    
    return animalNode;
  }

  // Type checking methods

  /**
   * Checks if a DataNode is an item (has basic item properties)
   * @param other The DataNode to check
   * @returns true if the node is an item
   */
  public static nodeIsItem(other: DataNode): boolean {
    return other.tag === NodeTag.Item && 
           readStringProperty(other, 'TypeId', '') !== '' &&
           readStringProperty(other, 'Name', '') !== '';
  }

  /**
   * Checks if a DataNode is an animal (item with Animal subnode)
   * @param other The DataNode to check
   * @returns true if the node is an animal
   */
  public static nodeIsAnimal(other: DataNode): boolean {
    if (!this.nodeIsItem(other)) return false;
    
    const children = other.getAllChildren();
    return children.some(child => child.localName === 'Animal');
  }

  /**
   * Checks if a DataNode is a stable (item with Stable subnode)
   * @param other The DataNode to check
   * @returns true if the node is a stable
   */
  public static nodeIsStable(other: DataNode): boolean {
    if (!this.nodeIsItem(other)) return false;
    
    const children = other.getAllChildren();
    return children.some(child => child.localName === 'Stable');
  }

  /**
   * Checks if a DataNode is plantable (item with Plantable subnode)
   * @param other The DataNode to check
   * @returns true if the node is plantable
   */
  public static nodeIsPlantable(other: DataNode): boolean {
    if (!this.nodeIsItem(other)) return false;
    
    const children = other.getAllChildren();
    return children.some(child => child.localName === 'Plantable');
  }

  /**
   * Checks if a DataNode is a building (item with Building subnode)
   * @param other The DataNode to check
   * @returns true if the node is a building
   */
  public static nodeIsBuilding(other: DataNode): boolean {
    if (!this.nodeIsItem(other)) return false;
    
    const children = other.getAllChildren();
    return children.some(child => child.localName === 'Building');
  }
}
