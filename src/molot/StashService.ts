import { DataNode } from "./DataNode";
import { NodeTag } from "./NodeTag";
import { capitalizeFirst } from "../utils/ext";
import {
  ensureDateTimeProperty,
  readNumberProperty,
  readStringProperty,
  writeNumberProperty,
  writeStringProperty,
} from "./DataNodeHelper";
import { hasDef, ITEM_DEFINITIONS } from "./ItemDefinitions";

const NEXT_IID_START = 1000;
let nextIid = NEXT_IID_START;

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

export function getPlayerStashRoot(gameRoot: DataNode): DataNode {
  const player = gameRoot.getChild("Player") ?? gameRoot.addChildWithName("Player", NodeTag.Player);
  const stash =
    player.getChild("Stash") ??
    player.addChildWithName("Stash", NodeTag.Player);
  return stash;
}

function assertItemTypeExists(typeId: string, gameRoot: DataNode): void {
  const registry = getItemTypesRoot(gameRoot);
  const exists = hasDef(typeId);
  if (!exists || !registry?.getChildWithProperty("TypeId", typeId)) {
    // eslint-disable-next-line no-console
    console.warn(`[StashService] Unknown item typeId '${typeId}'`);
  }
}

export function addItemToStash(rootOrAnyNode: DataNode, itemNode: DataNode): DataNode {
  const gameRoot = getGameRootFromAny(rootOrAnyNode);

  const typeId = readStringProperty(itemNode, ITEM_PROPS.typeId, '');
  assertItemTypeExists(typeId, gameRoot);

  const stashRoot = getPlayerStashRoot(gameRoot);

  const groupName = capitalizeFirst(typeId);
  const groupNode =
    stashRoot.getChild(groupName) ??
    stashRoot.addChildWithName(groupName, NodeTag.Item);

  // Handle iid
  let iid = readNumberProperty(itemNode, ITEM_PROPS.iid, 0);
  if (iid === 0) {
    iid = nextIid++;
    writeNumberProperty(itemNode, ITEM_PROPS.iid, iid);
    // Rename the node
    (itemNode as unknown as { _localName: string })._localName = iid.toString();
  }

  // Ensure other required properties
  writeStringProperty(itemNode, ITEM_PROPS.typeId, typeId);
  writeStringProperty(itemNode, ITEM_PROPS.name, readStringProperty(itemNode, ITEM_PROPS.name, `Item #${iid}`));
  writeStringProperty(itemNode, ITEM_PROPS.sellable, readStringProperty(itemNode, ITEM_PROPS.sellable, 'false'));
  writeNumberProperty(itemNode, ITEM_PROPS.price, readNumberProperty(itemNode, ITEM_PROPS.price, 0));
  writeStringProperty(itemNode, ITEM_PROPS.tradeLocked, readStringProperty(itemNode, ITEM_PROPS.tradeLocked, 'false'));
  writeNumberProperty(
    itemNode,
    ITEM_PROPS.rarityLvl,
    Math.max(1, readNumberProperty(itemNode, ITEM_PROPS.rarityLvl, 1)),
  );
  writeStringProperty(
    itemNode,
    ITEM_PROPS.customIcon,
    readStringProperty(itemNode, ITEM_PROPS.customIcon, 'undefined'),
  );

  // Creation timestamp for "recent items" queries
  ensureDateTimeProperty(itemNode, ITEM_PROPS.createdAt, new Date());

  // Add to group's children
  const anyGroup = groupNode as unknown as { _children: DataNode[] };
  anyGroup._children.push(itemNode);
  itemNode.parent = groupNode;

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

export function getAllPlantableItems(rootOrAnyNode: DataNode): DataNode[] {
  const gameRoot = getGameRootFromAny(rootOrAnyNode);
  const stashRoot = getPlayerStashRoot(gameRoot);

  const plantableItems: DataNode[] = [];
  const queue: DataNode[] = [stashRoot];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const iidProp = current.getProperty(ITEM_PROPS.iid);
    if (iidProp && current.getChild('Plantable')) {
      plantableItems.push(current);
      continue;
    }
    (current as any)._children?.forEach((c: DataNode) => queue.push(c));
  }

  return plantableItems;
}


