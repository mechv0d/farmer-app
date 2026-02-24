import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import { getPlayerHierarchyRoot } from "./playerHierarchy";
import { writeNumberProperty, writeStringProperty, readNumberProperty } from "./DataNodeHelper";
import { ItemCreator } from "./ItemCreator";
import { ANIMAL_ITEM_PREFIX } from "../constants";
import { TemplateItem, TemplateExtra } from "./ShopTypes";

/**
 * Singleton service for managing stables and animals
 */
export class StableService {
  private static instance: StableService;
  private nextStableId: number = 1;

  private constructor() {
    // Singleton - private constructor
  }

  /**
   * Get the singleton instance of StableService
   */
  public static getInstance(): StableService {
    if (!StableService.instance) {
      StableService.instance = new StableService();
    }
    return StableService.instance;
  }

  /**
   * Get all stables from the player hierarchy
   */
  public getStables(): DataNode[] {
    const root = getPlayerHierarchyRoot();
    const stablesRoot = root.getPath(['Player', 'Farm', 'Stables']);
    if (!stablesRoot) return [];
    return stablesRoot.getAllChildren();
  }

  /**
   * Create a new stable
   */
  public createStable(
    animalSize: number = 1,
    maxAnimalCount: number = 5,
    stableName: string = 'Новое стойло'
  ): DataNode | null {
    const root = getPlayerHierarchyRoot();
    const stablesRoot = root.getPath(['Player', 'Farm', 'Stables']);
    if (!stablesRoot) return null;

    // Create a new stable node
    const stableNode = stablesRoot.addChildWithName(`Stable_${this.nextStableId++}`, NodeTag.World);

    // Set properties using helpers
    writeNumberProperty(stableNode, 'AnimalSize', animalSize);
    writeNumberProperty(stableNode, 'MaxAnimalCount', maxAnimalCount);
    writeNumberProperty(stableNode, 'StableId', this.nextStableId - 1);
    writeStringProperty(stableNode, 'StableName', stableName);

    return stableNode;
  }

  /**
   * Add an animal to a stable using ItemCreator methods
   */
  public debugCreateAnimalToStable(
    stable: DataNode,
    namePrefix: string,
    typeId: string,
    name: string,
    size: number,
    outputCount: string,
    outputItemTypeId: string,
    inputItemTypeId: string,
    inputItemCount: string
  ): DataNode | null {
    // Create the base item using ItemCreator
    const itemCreator = ItemCreator.getInstance();
    const animalItemNode = itemCreator.createItemFromRaw(
      namePrefix,
      typeId,
      name,
      true, // sellable
      100,  // price
      1,    // rarity level
      undefined // custom icon
    );

    // Add the animal properties using the new method
    itemCreator.addAnimalToItem(
      animalItemNode,
      size,
      outputCount,
      outputItemTypeId,
      true, // outputIsSellable - default to true for animal outputs
      "undefined", // outputCustomIcon - default to undefined string
      inputItemTypeId,
      inputItemCount
    );

    // animalItemNode.localName = "AnimalItem_" + this.nextStableId++;

    // Add the animal item to the stable
    stable.addChild(animalItemNode);

    // console.log(animalItemNode);

    return animalItemNode;
  }

  /**
   * Get animals from a stable
   */
  public getStableAnimals(stable: DataNode): DataNode[] {
    const children = stable.getAllChildren();
    return children.filter((child: DataNode) => child.localName.startsWith(ANIMAL_ITEM_PREFIX));
  }

  /**
   * Get all animals from all stables
   */
  public getAllAnimals(): DataNode[] {
    const stables = this.getStables();
    const allAnimals: DataNode[] = [];
    
    for (const stable of stables) {
      const animals = this.getStableAnimals(stable);
      allAnimals.push(...animals);
    }
    
    return allAnimals;
  }

  /**
   * Check if a stable can accept more animals
   */
  public canAddAnimal(stable: DataNode): boolean {
    const maxAnimalCount = readNumberProperty(stable, 'MaxAnimalCount', 0);
    const currentAnimals = this.getStableAnimals(stable);
    return currentAnimals.length < maxAnimalCount;
  }

  /**
   * Get stable templates for shop purchase
   */
  public static getStableTemplates(): TemplateItem[] {
    return [
      new TemplateItem(
        "chicken_house",
        [TemplateExtra.createExtraStable(1, 15, ItemCreator.getInstance().getNextIid(), "Курятник")],
        "Курятник",
        undefined,
        [1],
        true,
        NodeTag.Building,
        {1: 500}
      )
    ];
  }
}
