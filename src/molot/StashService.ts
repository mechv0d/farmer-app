import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import {
  ensureDateTimeProperty,
  readNumberProperty,
  readStringProperty,
  writeNumberProperty,
  writeStringProperty,
} from "./DataNodeHelper";
import { ITEM_DEFINITIONS } from "./ItemDefinitions";

export interface IStashItemParams {
  iid: number;
  typeId: string;
  name: string;
  sellable: boolean;
  price: number;
  tradeLocked: boolean;
  rarityLvl: number;
  customIcon?: string;
  /** Optional extra arbitrary props to attach to the item node. */
  extraProps?: Record<string, string | number>;
}

const ITEM_PROPS = {
  iid: "iid",
  typeId: "TypeId",
  name: "Name",
  sellable: "Sellable",
  price: "Price",
  tradeLocked: "TradeLocked",
  rarityLvl: "RarityLvl",
  customIcon: "CustomIcon",
  createdAt: "CreatedAt",
} as const;

function capitalizeFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getGameRootFromAny(node: DataNode): DataNode {
  let current: DataNode | undefined = node;
  while (current?.parent) {
    current = current.parent;
  }
  return current ?? node;
}

function getItemTypesRoot(gameRoot: DataNode): DataNode | null {
  const itemTypes = gameRoot.getChild("ItemTypes");
  return itemTypes ?? null;
}

function getPlayerStashRoot(gameRoot: DataNode): DataNode {
  const player = gameRoot.getChild("Player") ?? gameRoot.addChildWithName("Player", NodeTag.Player);
  const stash =
    player.getChild("Stash") ??
    player.addChildWithName("Stash", NodeTag.Player);
  return stash;
}

function assertItemTypeExists(typeId: string, gameRoot: DataNode): void {
  const registry = getItemTypesRoot(gameRoot);
  const exists = ITEM_DEFINITIONS.some((d) => d.typeId === typeId);
  if (!exists || !registry?.getChild(typeId)) {
    // eslint-disable-next-line no-console
    console.warn(`[StashService] Unknown item typeId '${typeId}'`);
  }
}

export function addItemToStash(rootOrAnyNode: DataNode, params: IStashItemParams): DataNode {
  const gameRoot = getGameRootFromAny(rootOrAnyNode);

  assertItemTypeExists(params.typeId, gameRoot);

  const stashRoot = getPlayerStashRoot(gameRoot);

  const groupName = capitalizeFirst(params.typeId);
  const groupNode =
    stashRoot.getChild(groupName) ??
    stashRoot.addChildWithName(groupName, NodeTag.Item);

  const itemNode = groupNode.addChildWithName(String(params.iid), NodeTag.Item);

  writeNumberProperty(itemNode, ITEM_PROPS.iid, params.iid);
  writeStringProperty(itemNode, ITEM_PROPS.typeId, params.typeId);
  writeStringProperty(itemNode, ITEM_PROPS.name, params.name);
  writeStringProperty(itemNode, ITEM_PROPS.sellable, params.sellable ? "true" : "false");
  writeNumberProperty(itemNode, ITEM_PROPS.price, params.price);
  writeStringProperty(itemNode, ITEM_PROPS.tradeLocked, params.tradeLocked ? "true" : "false");
  writeNumberProperty(
    itemNode,
    ITEM_PROPS.rarityLvl,
    Math.max(1, params.rarityLvl),
  );
  writeStringProperty(
    itemNode,
    ITEM_PROPS.customIcon,
    params.customIcon ?? "undefined",
  );

  // Creation timestamp for "recent items" queries
  ensureDateTimeProperty(itemNode, ITEM_PROPS.createdAt, new Date());

  if (params.extraProps) {
    Object.entries(params.extraProps).forEach(([key, value]) => {
      if (typeof value === "number") {
        writeNumberProperty(itemNode, key, value);
      } else {
        writeStringProperty(itemNode, key, String(value));
      }
    });
  }

  return itemNode;
}

export function removeItemFromStash(rootOrAnyNode: DataNode, iid: number): boolean {
  const node = findItemNode(rootOrAnyNode, iid);
  if (!node || !node.parent) return false;

  const gameRoot = getGameRootFromAny(rootOrAnyNode);
  const stashRoot = getPlayerStashRoot(gameRoot);

  const parent = node.parent;
  const removed = parent.removeChild(node);
  if (!removed) {
    return false;
  }

  // If the type group node under the stash became empty, clean it up as well.
  if (parent !== stashRoot && parent.childrenCount === 0) {
    stashRoot.removeChild(parent);
  }

  return true;
}

export function findItemNode(rootOrAnyNode: DataNode, iid: number): DataNode | undefined {
  const gameRoot = getGameRootFromAny(rootOrAnyNode);
  const stashRoot = getPlayerStashRoot(gameRoot);

  const queue: DataNode[] = [stashRoot];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const prop = current.getProperty(ITEM_PROPS.iid);
    if (prop && prop.getValue() === iid) {
      return current;
    }
    (current as any)._children?.forEach((c: DataNode) => queue.push(c));
  }

  return undefined;
}

export function getItemsByTypeId(rootOrAnyNode: DataNode, typeId: string): DataNode[] {
  const gameRoot = getGameRootFromAny(rootOrAnyNode);
  const stashRoot = getPlayerStashRoot(gameRoot);

  const groupName = capitalizeFirst(typeId);
  const groupNode = stashRoot.getChild(groupName);
  if (!groupNode) return [];

  const children = (groupNode as any)._children as DataNode[] | undefined;
  return children ? [...children] : [];
}

export function getItemIconPath(rootOrAnyNode: DataNode, itemNode: DataNode): string {
  const custom = readStringProperty(itemNode, ITEM_PROPS.customIcon, "undefined");
  if (custom && custom !== "undefined") {
    return custom;
  }

  const typeId = readStringProperty(itemNode, ITEM_PROPS.typeId, "");
  const gameRoot = getGameRootFromAny(rootOrAnyNode);
  const itemTypesRoot = getItemTypesRoot(gameRoot);
  const typeNode = itemTypesRoot?.getChild(typeId);

  if (!typeNode) {
    const def = ITEM_DEFINITIONS.find((d) => d.typeId === typeId);
    return def?.iconPath ?? "";
  }

  return readStringProperty(typeNode, "Icon", "");
}

export function getMostRecentItems(rootOrAnyNode: DataNode, limit: number): DataNode[] {
  const gameRoot = getGameRootFromAny(rootOrAnyNode);
  const stashRoot = getPlayerStashRoot(gameRoot);

  const allItems: DataNode[] = [];
  const queue: DataNode[] = [stashRoot];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const iidProp = current.getProperty(ITEM_PROPS.iid);
    if (iidProp) {
      allItems.push(current);
      continue;
    }
    (current as any)._children?.forEach((c: DataNode) => queue.push(c));
  }

  return allItems
    .sort((a, b) => {
      const createdA = ensureDateTimeProperty(a, ITEM_PROPS.createdAt).getValue().getTime();
      const createdB = ensureDateTimeProperty(b, ITEM_PROPS.createdAt).getValue().getTime();
      return createdB - createdA;
    })
    .slice(0, limit);
}


