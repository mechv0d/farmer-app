import { TemplateItem, TemplateExtra } from "./ShopTypes";
import { NumberProperty } from "./Properties";
import { StableService } from "./StableService";
import { BuildingService } from "./BuildingService";

export const templateData: TemplateItem[] = [
  new TemplateItem(
    "potato_seed",
    [
      TemplateExtra.createExtraPlantable(1000, "undefined", "undefined", "undefined"),
    ],
    "Семена Картофеля",
    undefined,
    [1],
    false,
    "Item",
    {1: 10}
  ),
  new TemplateItem(
    "chicken",
    [
      TemplateExtra.createExtraAnimal(1, "1", "egg", true, "undefined", "seed", "1"),
    ],
    "Курица",
    undefined,
    [1, 2, 3],
    true,
    "Entity",
    {1: 100,
      2: 200,
      3: 300
    }
  ),
  new TemplateItem(
    "tool_hoe",
    [
      new TemplateExtra(
        "Tool",
        "Инструмент",
        [
          new NumberProperty("Durability", 100),
        ]
      ),
    ],
    "Мотыга",
    undefined,
    [1],
    true,
    "Item",
    {1: 10}
  ),
  ...StableService.getStableTemplates(),
  ...BuildingService.getBuildingTemplates(),
];

// Function to get all template items
export function getAllTemplateItems(): TemplateItem[] {
  return templateData;
}

// Function to get template item by typeId
export function getTemplateItemByTypeId(typeId: string): TemplateItem | undefined {
  return templateData.find(item => item.typeId === typeId);
}
