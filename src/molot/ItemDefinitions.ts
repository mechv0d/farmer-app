export interface IItemTypeDefinition {
  /** Unique identifier for the item type, e.g. "potato". */
  typeId: string;
  /** Human‑readable display name, e.g. "Potato". */
  name: string;
  /** Path to the default icon for this item type. */
  iconPath: string;
  /** Maximum rarity level for this item type. */
  maxRarity?: number;
  /** Price mapping by rarity level. */
  prices?: Record<string, number>;
}

/**
 * Static registry of all legal item types in the game.
 * Used only during initialization to populate Game.ItemTypes.
 */
export let ITEM_DEFINITIONS: IItemTypeDefinition[] = [];

/**
 * Load item definitions from JSON file
 */
export async function loadItemDefinitions(): Promise<void> {
  try {
    const response = await fetch('/data/item-definitions.json');
    if (!response.ok) {
      throw new Error(`Failed to fetch item-definitions.json: ${response.status}`);
    }

    const definitions: IItemTypeDefinition[] = await response.json();
    ITEM_DEFINITIONS = definitions;

    console.log('ItemDefinitions: Successfully loaded item definitions');
  } catch (error) {
    console.error('ItemDefinitions: Error loading item definitions:', error);
    throw error;
  }
}

export function hasDef(targetTypeId:string): boolean {
  return ITEM_DEFINITIONS.some((d) => d.typeId === targetTypeId);
}

export function getPriceByRarity(typeId: string, rarity: number): number {
  const definition = ITEM_DEFINITIONS.find(d => d.typeId === typeId);
  if (!definition || !definition.prices) {
    console.warn(`Price not found for typeId: ${typeId}, rarity: ${rarity}`);
    return 0;
  }
  
  const price = definition.prices[rarity.toString()];
  if (price === undefined) {
    console.warn(`Price not found for typeId: ${typeId}, rarity: ${rarity}`);
    return 0;
  }
  
  return price;
}





