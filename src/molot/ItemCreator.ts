import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import { readNumberProperty, readStringProperty, writeNumberProperty, writeDateTimeProperty } from "./DataNodeHelper";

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

    const count = this.calculateDropCount(countStr);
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
      if (!this.isValidCountString(countStr)) {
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

  private calculateDropCount(countStr: string): number {
    if (!countStr.includes("-")) {
      const fixed = parseInt(countStr, 10);
      return isNaN(fixed) || fixed < 1 ? 1 : fixed;
    }

    const parts = countStr.split("-");
    if (parts.length !== 2) return 1;

    const min = parseInt(parts[0].trim(), 10);
    const max = parseInt(parts[1].trim(), 10);

    if (isNaN(min) || isNaN(max) || min > max || min < 1) return 1;

    return this.generateRandomInt(min, max);
  }

  private clampRarity(rarity: number): number {
    return Math.max(1, Math.min(5, Math.round(rarity)));
  }

  private isRarityInRange(rarity: number, rangeStr: string): boolean {
    const [min, max] = this.parseRarityRange(rangeStr);
    return rarity >= min && rarity <= max;
  }

  private isValidCountString(countStr: string): boolean {
    if (!countStr) return false;

    if (!countStr.includes("-")) {
      const num = parseInt(countStr, 10);
      return !isNaN(num) && num > 0;
    }

    const parts = countStr.split("-");
    if (parts.length !== 2) return false;

    const min = parseInt(parts[0].trim(), 10);
    const max = parseInt(parts[1].trim(), 10);

    return !isNaN(min) && !isNaN(max) && min <= max && min > 0;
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

    // Copy base properties from loot table
    this.copyProperties(lootTable, itemNode);

    // Override with rarity-specific properties
    this.mergeItemProperties(itemNode, rarityTemplate);

    // Set instance-specific properties
    writeNumberProperty(itemNode, "iid", iid);
    writeNumberProperty(itemNode, "RarityLvl", rarity);
    writeDateTimeProperty(itemNode, "CreatedAt", new Date());

    // Clone ExtraNodes children to the item
    const extraNodes = lootTable.getChild('ExtraNodes');
    if (extraNodes) {
      const anyExtra = extraNodes as unknown as { _children?: DataNode[] };
      const children = anyExtra._children || [];
      for (const child of children) {
        child.cloneAndAddTo(itemNode);
      }
      // console.log('Item children after cloning:', (itemNode as unknown as { _children: DataNode[] })._children.length);
    }

    // Ensure required properties
    if (!readStringProperty(itemNode, "TypeId", "")) {
      console.warn("ItemCreator: Created item missing TypeId");
      return null;
    }
    return itemNode;
  }

  private mergeItemProperties(targetNode: DataNode, sourceNode: DataNode): void {
    for (const prop of sourceNode.properties) {
      targetNode.addProperty(prop);
    }
  }

  private copyProperties(sourceNode: DataNode, targetNode: DataNode): void {
    for (const prop of sourceNode.properties) {
      targetNode.addProperty(prop);
    }
  }

  // Utility Methods

  private generateRandomFloat(): number {
    return Math.random(); // 0.0 to <1.0
  }

  private generateRandomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  private getNextIid(): number {
    return this.nextIid++;
  }
}
