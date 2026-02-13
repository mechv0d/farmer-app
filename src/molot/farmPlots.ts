import type { DataNode } from './DataNode'
import { getPlayerHierarchyRoot } from './playerHierarchy'

export const getPlotsRoot = (): DataNode | null => {
  const root = getPlayerHierarchyRoot()
  // Path: Game.Player.Farm.Plots
  return root.getPath(['Player', 'Farm', 'Plots'])
}

export const getPlotNodes = (): DataNode[] => {
  const plotsRoot = getPlotsRoot()
  if (!plotsRoot) return []

  return plotsRoot.getAllChildren()
}

export const getMolotPlotNodeByIndex = (index: number): DataNode | null => {
  const plotsRoot = getPlotsRoot()
  if (!plotsRoot) return null
  if (!Number.isFinite(index) || index < 0) return null

  return plotsRoot.getChild(String(index)) ?? null
}

export const getMolotPlotNodeById = (id: string): DataNode | null => {
  const numericPart = id.replace('plot-', '')
  const index = Number.parseInt(numericPart, 10) - 1
  if (!Number.isFinite(index) || index < 0) return null

  return getMolotPlotNodeByIndex(index)
}





