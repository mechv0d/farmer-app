import type { SupportedProperty } from "./Properties";
import { DateTimeProperty, StringProperty, NumberProperty } from "./Properties";
import { NodeTag } from "./NodeTag";

export function supportedPropertyFromJSON(json: any): SupportedProperty {
  switch (json.typeName) {
    case "DateTime":
      const dtp = new DateTimeProperty(json.key);
      dtp.setValue(json.value);
      return dtp;
    case "String":
      return new StringProperty(json.key, json.value);
    case "Number":
      return new NumberProperty(json.key, json.value);
    default:
      throw new Error(`Unknown property type: ${json.typeName}`);
  }
}

export class TemplateExtra {
  typeName: string;
  label: string;
  properties: SupportedProperty[];

  constructor(typeName: string, label: string, properties: SupportedProperty[]) {
    this.typeName = typeName;
    this.label = label;
    this.properties = properties;
  }

  toJSON() {
    return {
      typeName: this.typeName,
      label: this.label,
      properties: this.properties.map(p => p.toJSON()),
    };
  }

  static fromJSON(json: any): TemplateExtra {
    const properties = json.properties.map((p: any) => supportedPropertyFromJSON(p));
    return new TemplateExtra(json.typeName, json.label, properties);
  }

  static createExtraAnimal(
    size: number,
    outputCount: string,
    outputItemTypeId: string,
    outputIsSellable: boolean,
    outputCustomIcon: string,
    inputItemTypeId: string,
    inputItemCount: string
  ): TemplateExtra {
    const properties: SupportedProperty[] = [
      new NumberProperty("Size", size),
      new StringProperty("OutputCount", outputCount),
      new StringProperty("OutputItemTypeId", outputItemTypeId),
      new StringProperty("OutputIsSellable", outputIsSellable.toString()),
      new StringProperty("OutputCustomIcon", outputCustomIcon),
      new StringProperty("InputItemTypeId", inputItemTypeId),
      new StringProperty("InputItemCount", inputItemCount),
    ];
    return new TemplateExtra("Animal", "Животное", properties);
  }

  static createExtraPlantable(
    growthTime: number,
    phase0Icon: string,
    phase1Icon: string,
    phase2Icon: string
  ): TemplateExtra {
    const properties: SupportedProperty[] = [
      new NumberProperty("GrowthTime", growthTime),
      new StringProperty("GrowthPhase_0_Icon", phase0Icon),
      new StringProperty("GrowthPhase_1_Icon", phase1Icon),
      new StringProperty("GrowthPhase_2_Icon", phase2Icon),
    ];
    return new TemplateExtra("Plantable", "Посадка", properties);
  }

  static createExtraStable(animalSize: number, maxAnimalCount: number, stableId: number, stableName: string): TemplateExtra {
    const properties: SupportedProperty[] = [
      new NumberProperty("AnimalSize", animalSize),
      new NumberProperty("MaxAnimalCount", maxAnimalCount),
      new NumberProperty("StableId", stableId),
      new StringProperty("StableName", stableName),
    ];
    return new TemplateExtra("Stable", "Стойло", properties);
  }

  static createExtraBuilding(destructionAward: string): TemplateExtra {
    const properties: SupportedProperty[] = [
      new StringProperty("DestroyAward", destructionAward),
    ];
    return new TemplateExtra("Building", "Здание", properties);
  }

  static createExtraStorage(itemTypeId: string, maxCount: number): TemplateExtra {
    const properties: SupportedProperty[] = [
      new StringProperty("ItemTypeId", itemTypeId),
      new NumberProperty("MaxCount", maxCount),
      new NumberProperty("CurrentCount", 0),
    ];
    return new TemplateExtra("Storage", "Хранение", properties);
  }
}
export class TemplateItem {
  typeId: string;
  customName?: string;
  customIcon?: string;
  rarities: number[] = [1];
  sellable: boolean = true;
  tag: NodeTag = NodeTag.Default;
  underlyingExtras: TemplateExtra[];
  buyPrices: Record<number, number> = {};

  constructor(
    typeId: string,
    underlyingExtras: TemplateExtra[],
    customName?: string,
    customIcon?: string,
    rarities: number[] = [1],
    sellable: boolean = true,
    tag: NodeTag = NodeTag.Default,
    buyPrices: Record<number, number> = {}
  ) {
    this.typeId = typeId;
    this.customName = customName;
    this.customIcon = customIcon;
    this.rarities = rarities;
    this.sellable = sellable;
    this.tag = tag;
    this.underlyingExtras = underlyingExtras;
    this.buyPrices = buyPrices;
  }

  toJSON() {
    return {
      typeId: this.typeId,
      customName: this.customName,
      customIcon: this.customIcon,
      rarities: this.rarities,
      tag: this.tag,
      underlyingExtras: this.underlyingExtras.map(e => e.toJSON()),
      buyPrices: this.buyPrices,
    };
  }

  static fromJSON(json: any): TemplateItem {
    const underlyingExtras = json.underlyingExtras.map((e: any) => TemplateExtra.fromJSON(e));
    return new TemplateItem(
      json.typeId,
      underlyingExtras,
      json.customName,
      json.customIcon,
      json.rarities || [1],
      json.tag || NodeTag.Default,
      json.buyPrices || {}
    );
  }
}
