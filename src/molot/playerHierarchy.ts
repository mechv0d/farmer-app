import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import { ensureNumberProperty, ensureStringProperty, ensureDateTimeProperty } from "./DataNodeHelper";
import { BASE_GROWTH_TIME, PLOT_UNLOCK_PRICE } from "../constants";
import { ITEM_DEFINITIONS, loadItemDefinitions } from "./ItemDefinitions";
import { addItemToStash, initStashService } from "./StashService";
import { capitalizeFirst } from "../utils/ext";
// import { DropInitialLoader } from "./DropInitialLoader";
import { BuildingService } from "./BuildingService";

function createDataNodeFromJson(json: any): DataNode {
  const name = json.fullName.split('.').pop();
  const tag = NodeTag.Item; // Assuming all are Item
  const node = new DataNode(name, undefined, tag);
  for (const prop of json.properties) {
    if (prop.typeName === 'Number') {
      ensureNumberProperty(node, prop.key, prop.value);
    } else if (prop.typeName === 'String') {
      ensureStringProperty(node, prop.key, prop.value);
    } else if (prop.typeName === 'DateTime') {
      ensureDateTimeProperty(node, prop.key, new Date(prop.value));
    }
  }
  for (const childJson of json.children) {
    const childNode = createDataNodeFromJson(childJson);
    node.addChild(childNode);
  }
  return node;
}

/**
 * Строит корень иерархии игровых данных по схеме из docs/player_hierarchy.txt.
 *
 * Game
 * ├── Player
 * │   ├── Stash
 * │   └── Farm
 * │       ├── Plots
 * │       └── Stables
 * └── Shop
 *     ├── Seeds
 *     └── Animals
 *
 * Конкретные экземпляры (.0, .1, ...) будут добавляться уже на уровне логики игры,
 * используя методы DataNode (например, addChildWithName).
 */
async function buildPlayerHierarchyRoot(): Promise<DataNode> {
  const game = new DataNode("Game", undefined, NodeTag.Game);

  // Time subtree
  game.addChildWithName("Time", NodeTag.World);

  // Static registry of item types, filled from ITEM_DEFINITIONS
  await loadItemDefinitions();
  const itemTypesRoot = game.addChildWithName("ItemTypes", NodeTag.Item);

  for (const def of ITEM_DEFINITIONS) {
    const typeNode = itemTypesRoot.addChildWithName(capitalizeFirst(def.typeId), NodeTag.Item);
    ensureStringProperty(typeNode, "TypeId", def.typeId);
    ensureStringProperty(typeNode, "Name", def.name);
    ensureStringProperty(typeNode, "Icon", def.iconPath);
  }

  // Player subtree
  const player = game.addChildWithName("Player", NodeTag.Player);

  // Player Stats
  const stats = player.addChildWithName("Stats", NodeTag.Player);
  ensureNumberProperty(stats, "Money", 1000);
  ensureNumberProperty(stats, "CurrentPlots", 0);

  // Inventory root (Game.Player.Stash)
  player.addChildWithName("Stash", NodeTag.Player);

  // Farm root (Game.Player.Farm)
  const farm = player.addChildWithName("Farm", NodeTag.Player);

  // Farm children
  const plotsRoot = farm.addChildWithName("Plots", NodeTag.Player); // Game.Player.Farm.Plots
  farm.addChildWithName("Stables", NodeTag.Player); // Game.Player.Farm.Stables
  farm.addChildWithName("Buildings", NodeTag.Player); // Game.Player.Farm.Buildings
  farm.addChildWithName("Pastures", NodeTag.Player); // Game.Player.Farm.Pastures

  // Initialize farm plots as DataNode children: Game.Player.Farm.Plots.0, .1, ...
  const totalPlots = 9;
  const openPlots = 4;

  for (let index = 0; index < totalPlots; index += 1) {
    const plotNode = plotsRoot.addChildWithName(String(index), NodeTag.Player);

    // Per‑plot characteristics
    ensureNumberProperty(plotNode, "Price", PLOT_UNLOCK_PRICE);
    ensureNumberProperty(plotNode, "GrowthTime", BASE_GROWTH_TIME);
    // Runtime countdown until full maturity (two growth intervals).
    // 0 — когда участок пустой или закрыт, 2 * GrowthTime — сразу после посадки.
    ensureNumberProperty(plotNode, "GrowthTimeLeft", 0);

    // Purchase / lock state
    const isOpen = index < openPlots;
    ensureStringProperty(plotNode, "Status", isOpen ? "empty" : "locked");
  }

  // Shop subtree
  const shop = game.addChildWithName("Shop", NodeTag.Game); // Game.Shop
  shop.addChildWithName("Seeds", NodeTag.Item); // Game.Shop.Seeds
  shop.addChildWithName("Animals", NodeTag.Entity); // Game.Shop.Animals

  // Load drop chances and loot tables
  // await DropInitialLoader.loadDrops(game);

  // Load player kit start items
  const response = await fetch('/data/player_kitstart.json');
  const kitStartData: any[] = await response.json();
  
  // Initialize StashService with game root to avoid circular dependency
  initStashService(game);
  
  // Find the Items node in the new JSON structure
  const itemsNode = kitStartData.find(node => node.fullName === "Items");
  if (itemsNode && itemsNode.children) {
    for (const itemData of itemsNode.children) {
      const itemNode = createDataNodeFromJson(itemData);
      addItemToStash(itemNode); 
    }
  }
  // console.log(game.getPath(["Player", "Farm", "Buildings"])?.fullName || "Buildings not found")
  // Load start buildings using BuildingService
  BuildingService.loadStartBuildings(game, kitStartData);
  // console.log(game.getPath(["Player", "Farm", "Buildings"])?.fullName || "Buildings not found")

  return game;
}

/**
 * Глобальный корень иерархии Molot-данных для игрока.
 * Это модульный синглтон: любой хук/компонент может импортировать его
 * и работать с тем же самым объектом.
 */
export const playerHierarchyRoot: DataNode = await buildPlayerHierarchyRoot();

export function getPlayerHierarchyRoot(): DataNode {
  return playerHierarchyRoot;
}


