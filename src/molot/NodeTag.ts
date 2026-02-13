// Auto-generated from C# enum MolotData.NodeTag (see molot_data/NodeTag.cs)
// Represents the type/category of a DataNode.

export const NodeTag = {
  Inherited: "Inherited",
  Default: "Default",
  Game: "Game",
  Accessibility: "Accessibility",
  Player: "Player",
  Entity: "Entity",
  Item: "Item",
  World: "World",
  Options: "Options",
  Building: "Building",
} as const;

export type NodeTag = (typeof NodeTag)[keyof typeof NodeTag];

