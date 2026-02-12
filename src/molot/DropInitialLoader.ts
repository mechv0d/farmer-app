import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import { writeNumberProperty, writeStringProperty } from "./DataNodeHelper";

/**
 * Static class responsible for loading drop chances and loot tables from JSON
 * and creating the corresponding DataNode hierarchy under the Game root.
 */
export class DropInitialLoader {
  /**
   * Loads drops from src/data/drops.json and adds them as children to the Game root.
   * Should be called during app initialization after Game root is created.
   * @param gameRoot The Game DataNode root
   */
  static async loadDrops(gameRoot: DataNode): Promise<void> {
    try {
      const response = await fetch('/data/drops.json');
      if (!response.ok) {
        throw new Error(`Failed to fetch drops.json: ${response.status}`);
      }

      const drops: any[] = await response.json();

      for (const drop of drops) {
        this.createNodeFromDrop(drop, gameRoot);
      }

      console.log('DropInitialLoader: Successfully loaded drop data');
    } catch (error) {
      console.error('DropInitialLoader: Error loading drops:', error);
      throw error;
    }
  }

  /**
   * Recursively creates DataNode from the custom drop JSON format.
   * @param drop The drop object from JSON
   * @param parent The parent DataNode
   */
  private static createNodeFromDrop(drop: any, parent: DataNode): void {
    // Parse fullName to get localName (e.g., "Game.DropChances" -> "DropChances")
    const fullNameParts = drop.fullName.split('.');
    const localName = fullNameParts[fullNameParts.length - 1];

    // Skip creating intermediate nodes with same name as parent (malformed JSON fix)
    // Only skip if the drop has children but no properties
    if (parent && parent.localName === localName && drop.children && drop.children.length > 0 && drop.properties.length === 0) {
      // Add children directly to parent
      for (const child of drop.children || []) {
        this.createNodeFromDrop(child, parent);
      }
      return;
    }

    // Map tag string to NodeTag enum
    const tag = this.mapTagString(drop.tag);

    const node = new DataNode(localName, parent, tag);

    // Add to parent's children
    if (parent) {
      parent.addChild(node);
    }

    // Add properties
    for (const prop of drop.properties || []) {
      this.addPropertyToNode(node, prop);
    }

    // Recursively add children
    for (const child of drop.children || []) {
      this.createNodeFromDrop(child, node);
    }

    // console.log(node);
  }

  /**
   * Maps tag string from JSON to NodeTag enum.
   * @param tagStr The tag string
   * @returns NodeTag value
   */
  private static mapTagString(tagStr: string): NodeTag {
    switch (tagStr) {
      case 'Game':
        return NodeTag.Game;
      case 'Item':
        return NodeTag.Item;
      case 'Player':
        return NodeTag.Player;
      case 'World':
        return NodeTag.World;
      case 'Entity':
        return NodeTag.Entity;
      default:
        return NodeTag.Inherited;
    }
  }

  /**
   * Adds a property to a DataNode based on typeName.
   * @param node The DataNode
   * @param prop The property object
   */
  private static addPropertyToNode(node: DataNode, prop: any): void {
    const { key, value, typeName } = prop;

    switch (typeName) {
      case 'Number':
        writeNumberProperty(node, key, Number(value));
        break;
      case 'String':
        writeStringProperty(node, key, String(value));
        break;
      default:
        console.warn(`DropInitialLoader: Unknown property type: ${typeName} for key: ${key}`);
        break;
    }
  }
}
