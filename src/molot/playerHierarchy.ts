import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import { ensureNumberProperty, ensureStringProperty } from "./DataNodeHelper";
import { BASE_GROWTH_TIME, PLOT_UNLOCK_PRICE } from "../constants";
import { ITEM_DEFINITIONS } from "./ItemDefinitions";
import { addItemToStash } from "./StashService";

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
function buildPlayerHierarchyRoot(): DataNode {
  const game = new DataNode("Game", undefined, NodeTag.Game);

  // Time subtree
  game.addChildWithName("Time", NodeTag.World);

  // Static registry of item types, filled from ITEM_DEFINITIONS
  const itemTypesRoot = game.addChildWithName("ItemTypes", NodeTag.Item);

  for (const def of ITEM_DEFINITIONS) {
    const typeNode = itemTypesRoot.addChildWithName(def.typeId, NodeTag.Item);
    ensureStringProperty(typeNode, "Name", def.name);
    ensureStringProperty(typeNode, "Icon", def.iconPath);
  }

  // Player subtree
  const player = game.addChildWithName("Player", NodeTag.Player);

  // Player Stats
  const stats = player.addChildWithName("Stats", NodeTag.Player);
  ensureNumberProperty(stats, "Money", 100);
  ensureNumberProperty(stats, "CurrentPlots", 0);

  // Inventory root (Game.Player.Stash)
  player.addChildWithName("Stash", NodeTag.Player);

  // Farm root (Game.Player.Farm)
  const farm = player.addChildWithName("Farm", NodeTag.Player);

  // Farm children
  const plotsRoot = farm.addChildWithName("Plots", NodeTag.World); // Game.Player.Farm.Plots
  farm.addChildWithName("Stables", NodeTag.World); // Game.Player.Farm.Stables

  // Initialize farm plots as DataNode children: Game.Player.Farm.Plots.0, .1, ...
  const totalPlots = 9;
  const openPlots = 4;

  for (let index = 0; index < totalPlots; index += 1) {
    const plotNode = plotsRoot.addChildWithName(String(index), NodeTag.World);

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

  // --- Test scenario (PLAN_ITEMS.md §5) ---
  // Ensure ITEM_DEFINITIONS contains "potato" and then add three potatoes.
  const hasPotato = ITEM_DEFINITIONS.some((d) => d.typeId === "potato");
  if (hasPotato) {
    addItemToStash(game, {
      iid: 101,
      typeId: "potato",
      name: "Картофель",
      sellable: true,
      price: 10,
      tradeLocked: false,
      rarityLvl: 1,
    });

    addItemToStash(game, {
      iid: 102,
      typeId: "potato",
      name: "Картофель",
      sellable: true,
      price: 15,
      tradeLocked: false,
      rarityLvl: 1,
    });

    addItemToStash(game, {
      iid: 103,
      typeId: "potato",
      name: "Картофель",
      sellable: false,
      price: 20,
      tradeLocked: false,
      rarityLvl: 2,
      extraProps: {
        "Something": "15",
      }
    });
  }

  return game;
}

/**
 * Глобальный корень иерархии Molot-данных для игрока.
 * Это модульный синглтон: любой хук/компонент может импортировать его
 * и работать с тем же самым объектом.
 */
export const playerHierarchyRoot: DataNode = buildPlayerHierarchyRoot();

export function getPlayerHierarchyRoot(): DataNode {
  return playerHierarchyRoot;
}


