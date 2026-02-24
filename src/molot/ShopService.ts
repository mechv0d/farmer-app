import { TemplateItem } from "./ShopTypes";
import { getAllTemplateItems } from "./TemplateData";
import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import { writeStringProperty, writeNumberProperty } from "./DataNodeHelper";
import { NumberProperty, DateTimeProperty } from "./Properties";
import { getPriceByRarity } from "./ItemDefinitions";

export class ShopService {
  private static instance: ShopService;
  private templates: TemplateItem[] = [];
  private itemsByTab: Map<string, TemplateItem[]> = new Map();

  private constructor() {
    this.loadTemplates();
    this.groupItemsByTab();
  }

  static getInstance(): ShopService {
    if (!ShopService.instance) {
      ShopService.instance = new ShopService();
    }
    return ShopService.instance;
  }

  private loadTemplates(): void {
    this.templates = getAllTemplateItems();
  }

  private groupItemsByTab(): void {
    for (const item of this.templates) {
      const tab = this.getTabForItem(item);
      if (!this.itemsByTab.has(tab)) {
        this.itemsByTab.set(tab, []);
      }
      this.itemsByTab.get(tab)!.push(item);
    }
  }

  private getTabForItem(item: TemplateItem): string {
    // Use the first extra's typeName as tab, or default
    return item.underlyingExtras[0]?.typeName || "General";
  }

  getAvailableTabs(): string[] {
    return Array.from(this.itemsByTab.keys());
  }

  getItemsForTab(tab: string): TemplateItem[] {
    return this.itemsByTab.get(tab) || [];
  }

  createItemFromTemplate(templateItem: TemplateItem, rarity: number): DataNode {
    const itemNode = new DataNode(templateItem.typeId, undefined, templateItem.tag);

    // Set basic properties
    writeStringProperty(itemNode, "TypeId", templateItem.typeId);
    writeStringProperty(itemNode, "Name", templateItem.customName || templateItem.typeId);
    if (templateItem.customIcon) {
      writeStringProperty(itemNode, "CustomIcon", templateItem.customIcon);
    }
    writeNumberProperty(itemNode, "RarityLvl", rarity);
    writeNumberProperty(itemNode, "Price", getPriceByRarity(templateItem.typeId, rarity));
    writeStringProperty(itemNode, "Sellable", templateItem.sellable.toString());

    // Add extras as children
    for (const extra of templateItem.underlyingExtras) {
      const extraNode = itemNode.addChildWithName(extra.typeName, NodeTag.Item);
      for (const prop of extra.properties) {
        if (prop instanceof DateTimeProperty) {
          writeStringProperty(extraNode, prop.key, prop.value.toISOString());
        } else if (prop instanceof NumberProperty) {
          writeNumberProperty(extraNode, prop.key, prop.value);
        } else {
          writeStringProperty(extraNode, prop.key, prop.value);
        }
      }
    }

    return itemNode;
  }

  getItemPrice(templateItem: TemplateItem, rarity: number): number {
    return templateItem.buyPrices[rarity] || 0;
  }
}
