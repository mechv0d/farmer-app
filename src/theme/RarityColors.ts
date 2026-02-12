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

const RARITY_COLORS_MAP: Record<number, string> = {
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

export const RARITY_COLORS = RARITY_COLORS_MAP

export function getRarityColor(rarityLvl: number): string {
  return RARITY_COLORS[rarityLvl] ?? '#FFFFFF'
}


