export interface IItemTypeDefinition {
  /** Unique identifier for the item type, e.g. "potato". */
  typeId: string;
  /** Human‑readable display name, e.g. "Potato". */
  name: string;
  /** Path to the default icon for this item type. */
  iconPath: string;
}

/**
 * Static registry of all legal item types in the game.
 * Used only during initialization to populate Game.ItemTypes.
 */
export const ITEM_DEFINITIONS: IItemTypeDefinition[] = [
  {
    typeId: "potato",
    name: "Картофель",
    iconPath: "assets/icons/potato.png",
  },
  {
    typeId: "cow",
    name: "Корова",
    iconPath: "assets/icons/cow.png",
  },
];

export function hasDef(targetTypeId:string): boolean {
  return ITEM_DEFINITIONS.some((d) => d.typeId === targetTypeId);
}





