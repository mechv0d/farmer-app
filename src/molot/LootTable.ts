// LootTable.ts - TypeScript definitions and data for loot drops and chances

export interface DropChance {
  DropLootId: string;
  Chance: number;
  Count: string;
  TargetItemRarityAdd: number;
  RarityLvlReq: string;
  StopOtherDropIfSelected: boolean;
}

export interface PlantableExtra {
  GrowthTime: number;
  GrowIconPhase0: string;
  GrowIconPhase1: string;
  GrowIconPhase2: string;
}

export interface PriceLevel {
  level: number;
  Price: number;
}

export interface LootItem {
  TypeId: string;
  Name: string;
  Sellable: boolean;
  CustomIcon: string | undefined;
  ExtraNodes?: {
    Plantable?: PlantableExtra;
  };
  prices: PriceLevel[];
}

// Drop chances data
export const dropChances: { [key: string]: DropChance[] } = {
  potato: [
    {
      DropLootId: "0",
      Chance: 1,
      Count: "1-3",
      TargetItemRarityAdd: 0,
      RarityLvlReq: "1-5",
      StopOtherDropIfSelected: false
    },
    {
      DropLootId: "0",
      Chance: 0.1,
      Count: "1",
      TargetItemRarityAdd: 1,
      RarityLvlReq: "1",
      StopOtherDropIfSelected: false
    },
    {
      DropLootId: "0",
      Chance: 0.05,
      Count: "1",
      TargetItemRarityAdd: 1,
      RarityLvlReq: "2",
      StopOtherDropIfSelected: false
    },
    {
      DropLootId: "0",
      Chance: 0.05,
      Count: "1",
      TargetItemRarityAdd: 1,
      RarityLvlReq: "3-4",
      StopOtherDropIfSelected: false
    },
    {
      DropLootId: "1",
      Chance: 0.1,
      Count: "1",
      TargetItemRarityAdd: 0,
      RarityLvlReq: "1-5",
      StopOtherDropIfSelected: true
    }
  ],
  potato_seed: [
    {
      DropLootId: "0",
      Chance: 1,
      Count: "2-4",
      TargetItemRarityAdd: 0,
      RarityLvlReq: "1-5",
      StopOtherDropIfSelected: false
    },
    {
      DropLootId: "0",
      Chance: 0.1,
      Count: "1",
      TargetItemRarityAdd: 1,
      RarityLvlReq: "1",
      StopOtherDropIfSelected: false
    },
    {
      DropLootId: "0",
      Chance: 0.05,
      Count: "1",
      TargetItemRarityAdd: 1,
      RarityLvlReq: "2",
      StopOtherDropIfSelected: false
    },
    {
      DropLootId: "0",
      Chance: 0.05,
      Count: "1",
      TargetItemRarityAdd: 1,
      RarityLvlReq: "3-4",
      StopOtherDropIfSelected: false
    }
  ]
};

// Loot table data
export const lootTable: { [key: string]: LootItem } = {
  "0": {
    TypeId: "potato",
    Name: "Картофель",
    Sellable: true,
    CustomIcon: undefined,
    ExtraNodes: {
      Plantable: {
        GrowthTime: 1000,
        GrowIconPhase0: "plants/potato_0.png",
        GrowIconPhase1: "plants/potato_1.png",
        GrowIconPhase2: "plants/potato_2.png"
      }
    },
    prices: [
      { level: 1, Price: 10 },
      { level: 2, Price: 15 },
      { level: 3, Price: 25 },
      { level: 4, Price: 40 },
      { level: 5, Price: 80 }
    ]
  },
  "1": {
    TypeId: "potato",
    Name: "Гнилой картофель",
    Sellable: false,
    CustomIcon: "assets/icons/rotten_potato.png",
    prices: [
      { level: 1, Price: 0 }
    ]
  }
};
