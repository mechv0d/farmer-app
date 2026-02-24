import { NodeTag } from "../molot/NodeTag";

// const OLD_RARITY_COLORS_MAP: Record<number, string> = {
//   1: '#B0BEC5', // обычный
//   2: '#9CCC65',
//   3: '#66BB6A',
//   4: '#42A5F5',
//   5: '#5C6BC0',
//   6: '#AB47BC',
//   7: '#EC407A',
//   8: '#FFA726',
//   9: '#FF7043',
//   10: '#FFCA28', // легендарный
// }

const ITEM_RARITY_COLORS_MAP: Record<number, string> = {
  1: '#B0BEC5', // обычный
  2: '#9CCC65',
  3: '#42A5F5',
  4: '#AB47BC',
  5: '#FFA726',
  6: '#AB47BC',
  7: '#EC407A',
  8: '#FFA726',
  9: '#FF7043',
  10: '#FFCA28', // легендарный
}

export const ITEM_RARITY_COLORS = ITEM_RARITY_COLORS_MAP

const ANIMAL_RARITY_COLORS_MAP: Record<number, string> = {
  1: '#81C784', // обычный
  2: '#4CAF50',
  3: '#2196F3',
  4: '#9C27B0',
  5: '#FF9800',
  6: '#E91E63',
  7: '#F44336',
  8: '#795548',
  9: '#607D8B',
  10: '#FFD700', // легендарный
}

export const ANIMAL_RARITY_COLORS = ANIMAL_RARITY_COLORS_MAP

const BUILDING_RARITY_COLORS_MAP: Record<number, string> = {
  1: '#9CCC65', // обычный
  2: '#AB47BC',
  3: '#FF5722',
  4: '#673AB7',
  5: '#FF5722',
  6: '#C2185B',
  7: '#D32F2F',
  8: '#5D4037',
  9: '#455A64',
  10: '#FFC107', // легендарный
}

export const BUILDING_RARITY_COLORS = BUILDING_RARITY_COLORS_MAP

export function getRarityColor(rarityLvl: number): string {
  return ITEM_RARITY_COLORS[rarityLvl] ?? '#FFFFFF'
}

export function getBuildingRarityColor(rarityLvl: number): string {
  return BUILDING_RARITY_COLORS[rarityLvl] ?? '#9E9E9E'
}

export function getAnimalRarityColor(rarityLvl: number): string {
  return ANIMAL_RARITY_COLORS[rarityLvl] ?? '#81C784'
}

export function getRarityColorByTag(tag: NodeTag, rarityLvl: number): string {
  switch (tag) {
    case NodeTag.Item:
      return getRarityColor(rarityLvl);
    case NodeTag.Building:
      return getBuildingRarityColor(rarityLvl);
    case NodeTag.Entity:
      return getAnimalRarityColor(rarityLvl);
    default:
      return getRarityColor(rarityLvl);
  }
}


