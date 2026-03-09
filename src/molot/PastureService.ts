import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import { getPlayerHierarchyRoot } from "./playerHierarchy";
import { writeNumberProperty, writeStringProperty, readNumberProperty, readStringProperty } from "./DataNodeHelper";

export interface PastureConfig {
  id: number;
  name: string;
  buyPrice: number;
  startLevel: number;
  baseRent: number;
  maxLevel: number;
  upgradeCosts: number[];
  rentByLevel: number[];
}

export const PASTURE_CONFIGS: PastureConfig[] = [
  {
    id: 1,
    name: "Луговина",
    buyPrice: 250,
    startLevel: 1,
    baseRent: 20,
    maxLevel: 5,
    upgradeCosts: [180, 260, 380, 550],
    rentByLevel: [20, 28, 38, 50, 65]
  },
  {
    id: 2,
    name: "Зелёный склон",
    buyPrice: 600,
    startLevel: 1,
    baseRent: 55,
    maxLevel: 6,
    upgradeCosts: [420, 620, 900, 1300, 1900],
    rentByLevel: [55, 72, 95, 125, 160, 200]
  },
  {
    id: 3,
    name: "Речная пойма",
    buyPrice: 1400,
    startLevel: 1,
    baseRent: 140,
    maxLevel: 7,
    upgradeCosts: [950, 1400, 2100, 3100, 4700, 7000],
    rentByLevel: [140, 180, 235, 300, 380, 470, 580]
  },
  {
    id: 4,
    name: "Горное плато",
    buyPrice: 3200,
    startLevel: 1,
    baseRent: 320,
    maxLevel: 8,
    upgradeCosts: [2200, 3200, 4800, 7200, 10800, 16200, 24000],
    rentByLevel: [320, 410, 520, 660, 830, 1030, 1270, 1560]
  }
];

/**
 * Singleton service for managing pastures
 */
export class PastureService {
  private static instance: PastureService;

  private constructor() {
    // Singleton - private constructor
  }

  /**
   * Get the singleton instance of PastureService
   */
  public static getInstance(): PastureService {
    if (!PastureService.instance) {
      PastureService.instance = new PastureService();
    }
    return PastureService.instance;
  }

  /**
   * Get or create the pastures root node
   */
  private getPasturesRoot(): DataNode | null {
    const root = getPlayerHierarchyRoot();
    let pasturesRoot = root.getPath(['Player', 'Farm', 'Pastures']);
    
    if (!pasturesRoot) {
      const farm = root.getPath(['Player', 'Farm']);
      if (!farm) return null;
      pasturesRoot = farm.addChildWithName('Pastures', NodeTag.Player);
    }
    
    return pasturesRoot;
  }

  /**
   * Get all pastures from the player hierarchy
   */
  public getPastures(): DataNode[] {
    const pasturesRoot = this.getPasturesRoot();
    if (!pasturesRoot) return [];
    return pasturesRoot.getAllChildren();
  }

  /**
   * Get pasture by ID
   */
  public getPastureById(id: number): DataNode | null {
    const pastures = this.getPastures();
    return pastures.find(pasture => readNumberProperty(pasture, 'PastureId', 0) === id) || null;
  }

  /**
   * Check if pasture is purchased
   */
  public isPasturePurchased(id: number): boolean {
    const pasture = this.getPastureById(id);
    if (!pasture) return false;
    return readStringProperty(pasture, 'Status', 'not_purchased') === 'purchased';
  }

  /**
   * Buy a pasture
   */
  public buyPasture(id: number): boolean {
    if (this.isPasturePurchased(id)) {
      return false; // Already purchased
    }

    const config = PASTURE_CONFIGS.find(c => c.id === id);
    if (!config) return false;

    const root = getPlayerHierarchyRoot();
    const stats = root.getPath(['Player', 'Stats']);
    if (!stats) return false;

    const currentMoney = readNumberProperty(stats, 'Money', 0);
    if (currentMoney < config.buyPrice) {
      return false; // Not enough money
    }

    // Deduct money
    writeNumberProperty(stats, 'Money', currentMoney - config.buyPrice);

    // Create pasture node
    const pasturesRoot = this.getPasturesRoot();
    if (!pasturesRoot) return false;

    const pastureNode = pasturesRoot.addChildWithName(`Pasture_${id}`, NodeTag.Player);
    
    // Set pasture properties
    writeNumberProperty(pastureNode, 'PastureId', id);
    writeStringProperty(pastureNode, 'Name', config.name);
    writeStringProperty(pastureNode, 'Status', 'purchased');
    writeNumberProperty(pastureNode, 'Level', config.startLevel);
    writeNumberProperty(pastureNode, 'MaxLevel', config.maxLevel);

    return true;
  }

  /**
   * Get current level of pasture
   */
  public getPastureLevel(id: number): number {
    const pasture = this.getPastureById(id);
    if (!pasture) return 0;
    return readNumberProperty(pasture, 'Level', 1);
  }

  /**
   * Get upgrade cost for next level
   */
  public getUpgradeCost(id: number): number {
    const config = PASTURE_CONFIGS.find(c => c.id === id);
    if (!config) return 0;

    const currentLevel = this.getPastureLevel(id);
    if (currentLevel >= config.maxLevel) return 0; // Max level reached

    const upgradeIndex = currentLevel - 1; // Array is 0-based, levels are 1-based
    return config.upgradeCosts[upgradeIndex] || 0;
  }

  /**
   * Upgrade pasture to next level
   */
  public upgradePasture(id: number): boolean {
    if (!this.isPasturePurchased(id)) {
      return false; // Not purchased
    }

    const pasture = this.getPastureById(id);
    if (!pasture) return false;

    const config = PASTURE_CONFIGS.find(c => c.id === id);
    if (!config) return false;

    const currentLevel = this.getPastureLevel(id);
    if (currentLevel >= config.maxLevel) {
      return false; // Already max level
    }

    const upgradeCost = this.getUpgradeCost(id);
    if (upgradeCost === 0) return false;

    const root = getPlayerHierarchyRoot();
    const stats = root.getPath(['Player', 'Stats']);
    if (!stats) return false;

    const currentMoney = readNumberProperty(stats, 'Money', 0);
    if (currentMoney < upgradeCost) {
      return false; // Not enough money
    }

    // Deduct money and upgrade
    writeNumberProperty(stats, 'Money', currentMoney - upgradeCost);
    writeNumberProperty(pasture, 'Level', currentLevel + 1);

    return true;
  }

  /**
   * Get rent amount for pasture at current level
   */
  public getPastureRent(id: number): number {
    const config = PASTURE_CONFIGS.find(c => c.id === id);
    if (!config) return 0;

    const currentLevel = this.getPastureLevel(id);
    if (currentLevel === 0 || !this.isPasturePurchased(id)) return 0;

    const rentIndex = currentLevel - 1; // Array is 0-based, levels are 1-based
    return config.rentByLevel[rentIndex] || 0;
  }

  /**
   * Calculate total rent from all purchased pastures
   */
  public getTotalRent(): number {
    const pastures = this.getPastures();
    let totalRent = 0;

    for (const pasture of pastures) {
      const id = readNumberProperty(pasture, 'PastureId', 0);
      totalRent += this.getPastureRent(id);
    }

    return totalRent;
  }

  /**
   * Collect rent - add money to player stats
   */
  public collectRent(): void {
    const totalRent = this.getTotalRent();
    if (totalRent === 0) return;

    const root = getPlayerHierarchyRoot();
    const stats = root.getPath(['Player', 'Stats']);
    if (!stats) return;

    const currentMoney = readNumberProperty(stats, 'Money', 0);
    writeNumberProperty(stats, 'Money', currentMoney + totalRent);
  }

  /**
   * Get pasture config by ID
   */
  public getPastureConfig(id: number): PastureConfig | undefined {
    return PASTURE_CONFIGS.find(c => c.id === id);
  }

  /**
   * Get all pasture configs
   */
  public getAllPastureConfigs(): PastureConfig[] {
    return [...PASTURE_CONFIGS];
  }
}
