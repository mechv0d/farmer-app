import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import { readNumberProperty, readStringProperty, writeNumberProperty, writeDateTimeProperty, writeStringProperty, calculateDropCount, propertyIsValidCountString } from "./DataNodeHelper";
import { getPriceByRarity } from "./ItemDefinitions";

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
    const gameRoot = sourceItem.root;
    if (!gameRoot) {
      console.warn("ItemCreator: Source item has no root, cannot generate drops");
      return [];
    }

    const typeId = readStringProperty(sourceItem, "TypeId", "");
    if (!typeId) {
      console.warn("ItemCreator: Source item missing TypeId, cannot generate drops");
      return [];
    }

    const sourceRarity = readNumberProperty(sourceItem, "RarityLvl", 1);

    const chanceContainer = this.findChanceContainer(typeId, gameRoot);
    if (!chanceContainer) {
      console.warn(`ItemCreator: No drop chances found for typeId: ${typeId}`);
      return [];
    }

    // Collect all chance children
    const chances: DataNode[] = [];
    for (let i = 0; ; i++) {
      const child = chanceContainer.getChild(i.toString());
      if (!child) break;
      chances.push(child);
    }

    // Validate chances
    if (!this.validateDropChances(chances)) {
      console.warn(`ItemCreator: Invalid drop chances for typeId: ${typeId}`);
      return [];
    }

    // Sort: StopOtherDropIfSelected = true first
    chances.sort((a, b) => {
      const aStop = readStringProperty(a, "StopOtherDropIfSelected", "false") === "true";
      const bStop = readStringProperty(b, "StopOtherDropIfSelected", "false") === "true";
      return Number(bStop) - Number(aStop);
    });

    const droppedItems: DataNode[] = [];

    for (const chance of chances) {
      const drop = this.evaluateChance(chance, sourceRarity, gameRoot);
      if (drop) {
        droppedItems.push(...drop);
        // Check if we should stop processing other chances
        const stopOther = readStringProperty(chance, "StopOtherDropIfSelected", "false") === "true";
        if (stopOther) {
          break;
        }
      }
    }

    return droppedItems;
  }

  /**
   * Evaluates a single drop chance and returns dropped items if successful.
   * @param chanceNode The chance configuration node
   * @param sourceRarity Rarity of the source item
   * @param gameRoot The game root DataNode
   * @returns Array of dropped items or null if chance fails
   */
  private evaluateChance(chanceNode: DataNode, sourceRarity: number, gameRoot: DataNode): DataNode[] | null {
    // Check rarity requirement
    const rarityReq = readStringProperty(chanceNode, "RarityLvlReq", "");
    if (rarityReq && !this.isRarityInRange(sourceRarity, rarityReq)) {
      return null;
    }

    // Check probability
    const chance = readNumberProperty(chanceNode, "Chance", 0);
    const roll = this.generateRandomFloat();
    if (roll > chance) {
      return null;
    }

    // Get drop parameters
    const dropLootId = readStringProperty(chanceNode, "DropLootId", "");
    const countStr = readStringProperty(chanceNode, "Count", "1");
    const rarityAdd = readNumberProperty(chanceNode, "TargetItemRarityAdd", 0);

    const count = calculateDropCount(countStr);
    const targetRarity = this.clampRarity(sourceRarity + rarityAdd);

    // Create items
    const items: DataNode[] = [];
    for (let i = 0; i < count; i++) {
      const item = this.createDroppedItem(dropLootId, targetRarity, gameRoot);
      if (item) {
        items.push(item);
      }
    }

    return items.length > 0 ? items : null;
  }

  // Validation Methods

  private validateDropChances(chances: DataNode[]): boolean {
    for (const chance of chances) {
      const dropLootId = readStringProperty(chance, "DropLootId", "");
      if (!dropLootId) {
        console.warn(`ItemCreator: Chance node missing DropLootId`);
        return false;
      }

      const chanceValue = readNumberProperty(chance, "Chance", -1);
      if (chanceValue < 0 || chanceValue > 1) {
        console.warn(`ItemCreator: Invalid chance value: ${chanceValue}`);
        return false;
      }

      const countStr = readStringProperty(chance, "Count", "");
      if (!propertyIsValidCountString(chance, "Count")) {
        console.warn(`ItemCreator: Invalid count string: ${countStr}`);
        return false;
      }
    }
    return true;
  }

  private validateLootTable(lootTable: DataNode): boolean {
    const typeId = readStringProperty(lootTable, "TypeId", "");
    if (!typeId) {
      console.warn("ItemCreator: Loot table missing TypeId");
      return false;
    }
    return true;
  }

  private isValidRarity(rarity: number): boolean {
    return Number.isInteger(rarity) && rarity >= 1 && rarity <= 5;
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

  // Lookup Methods

  private findChanceContainer(typeId: string, gameRoot: DataNode): DataNode | null {
    const dropChances = gameRoot.getChild("DropChances");
    if (!dropChances) return null;

    return dropChances.getChild(typeId) || null;
  }

  private findLootTable(lootId: string, gameRoot: DataNode): DataNode | null {
    const dropLoot = gameRoot.getChild("DropLoot");
    if (!dropLoot) return null;

    return dropLoot.getChild(lootId) || null;
  }

  private findRarityTemplate(lootTable: DataNode, rarity: number): DataNode | null {
    return lootTable.getChild(rarity.toString()) || null;
  }

  private getMaxRarityInLoot(lootTable: DataNode): number {
    let maxRarity = 1;
    for (let r = 1; r <= 5; r++) {
      if (lootTable.getChild(r.toString())) {
        maxRarity = r;
      } else {
        break; // Assuming rarities are sequential
      }
    }
    return maxRarity;
  }

  // Creation Methods

  private createDroppedItem(lootId: string, rarity: number, gameRoot: DataNode): DataNode | null {
    const lootTable = this.findLootTable(lootId, gameRoot);
    if (!lootTable || !this.validateLootTable(lootTable)) {
      console.warn(`ItemCreator: Invalid loot table for id: ${lootId}`);
      return null;
    }

    // Clamp rarity to maximum available in loot table
    const maxRarity = this.getMaxRarityInLoot(lootTable);
    const clampedRarity = Math.max(1, Math.min(rarity, maxRarity));

    const rarityTemplate = this.findRarityTemplate(lootTable, clampedRarity);
    if (!rarityTemplate) {
      console.warn(`ItemCreator: No rarity template found for clamped rarity ${clampedRarity} in loot ${lootId}`);
      return null;
    }

    // Create new item node
    const iid = this.getNextIid();
    const itemNode = new DataNode(iid.toString(), undefined, NodeTag.Item);

    // Copy base properties from loot table (excluding Price)
    this.copyPropertiesExcludingPrice(lootTable, itemNode);

    // Override with rarity-specific properties (excluding Price)
    this.mergeItemPropertiesExcludingPrice(itemNode, rarityTemplate);

    // Set price from item definitions based on TypeId and rarity
    const typeId = readStringProperty(lootTable, "TypeId", "");
    if (typeId) {
      const price = getPriceByRarity(typeId, clampedRarity);
      writeNumberProperty(itemNode, "Price", price);
    }

    // Set instance-specific properties
    writeNumberProperty(itemNode, "iid", iid);
    writeNumberProperty(itemNode, "RarityLvl", rarity);
    writeDateTimeProperty(itemNode, "CreatedAt", new Date());

    // Clone ExtraNodes children to the item
    const extraNodes = lootTable.getChild('ExtraNodes');
    if (extraNodes) {
      const children = extraNodes.getAllChildren();
      for (const child of children) {
        child.cloneAndAddTo(itemNode);
      }
      // console.log('Item children after cloning:', itemNode.getAllChildren().length);
    }

    // Ensure required properties
    if (!readStringProperty(itemNode, "TypeId", "")) {
      console.warn("ItemCreator: Created item missing TypeId");
      return null;
    }
    return itemNode;
  }

  private mergeItemPropertiesExcludingPrice(targetNode: DataNode, sourceNode: DataNode): void {
    for (const prop of sourceNode.properties) {
      if (prop.key !== "Price") {
        targetNode.addProperty(prop);
      }
    }
  }

  private copyPropertiesExcludingPrice(sourceNode: DataNode, targetNode: DataNode): void {
    for (const prop of sourceNode.properties) {
      if (prop.key !== "Price") {
        targetNode.addProperty(prop);
      }
    }
  }

  // Utility Methods

  private generateRandomFloat(): number {
    return Math.random(); // 0.0 to <1.0
  }

  private getNextIid(): number {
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
