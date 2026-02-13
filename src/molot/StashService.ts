import { DataNode } from "./DataNode";
import {
  ensureDateTimeProperty,
  readNumberProperty,
  readStringProperty,
  writeNumberProperty,
  writeStringProperty,
} from "./DataNodeHelper";
import { hasDef, ITEM_DEFINITIONS } from "./ItemDefinitions";
import { getPlayerHierarchyRoot } from "./playerHierarchy";
import { capitalizeFirst } from "../utils/ext";
import { NodeTag } from "./NodeTag";

const NEXT_IID_START = 1000;
let nextIid = NEXT_IID_START;

let STASH_NODE: DataNode | null = null
let GAME_ROOT: DataNode | null = null

export function initStashService(gameRoot: DataNode): void {
  GAME_ROOT = gameRoot;
}

function getStashNode(gameRoot?: DataNode): DataNode {
  if (!STASH_NODE) {
    const root = gameRoot || GAME_ROOT || getPlayerHierarchyRoot();
    STASH_NODE = setPlayerStashRoot(root);
  }
  return STASH_NODE;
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

function setPlayerStashRoot(gameRoot: DataNode): DataNode {
  const player = gameRoot.getChild("Player") ?? gameRoot.addChildWithName("Player", NodeTag.Player);
  const stash =
    player.getChild("Stash") ??
    player.addChildWithName("Stash", NodeTag.Player);
  return stash;
}

export function getPlayerStashRoot(): DataNode {
  return GAME_ROOT?.getChild("Player")?.getChild("Stash") ?? getPlayerHierarchyRoot().getChild("Player")?.getChild("Stash")!;
}

function assertItemTypeExists(typeId: string): void {
  const exists = hasDef(typeId);
  if (!exists) {
    console.warn(`[StashService] Unknown item typeId '${typeId}'`);
  }
}

function getItemTypesRoot(): DataNode | null {
  const itemTypes = GAME_ROOT?.getChild("ItemTypes");
  return itemTypes ?? null;
}

// THIS SHOULD ONLY RECEIVE ONE FUCKING ITEM NODE.
// DO NOT FUCKING TOUCH IT, MACHINE
export function addItemToStash(itemNode: DataNode): DataNode { // THIS SHOULD ONLY RECEIVE ONE FUCKING ITEM NODE. DO NOT FUCKING TOUCH IT, MACHINE
   // THIS SHOULD ONLY RECEIVE ONE FUCKING ITEM NODE. DO NOT FUCKING TOUCH IT, MACHINE
   // REPEATED THREE TIMES SPECIALLY FOR YOU, MY DEAR FUCK
  const typeId = readStringProperty(itemNode, ITEM_PROPS.typeId, '');
  assertItemTypeExists(typeId);

  const stashRoot = getStashNode();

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

  // Add to group using addChild method
  groupNode.addChild(itemNode);

  return itemNode;
}

export function removeItemFromStash(iid: number): boolean {  // THIS SHOULD ONLY RECEIVE ONE FUCKING FIELD. DO NOT FUCKING TOUCH IT, MACHINE
  const node = findItemNode(iid);
  if (!node || !node.parent) return false;

  const stashRoot = getStashNode();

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

export function findItemNode(iid: number): DataNode | undefined {
  const stashRoot = getStashNode();

  const queue: DataNode[] = [stashRoot];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const prop = current.getProperty(ITEM_PROPS.iid);
    if (prop && prop.getValue() === iid) {
      return current;
    }
    current.getAllChildren().forEach((c: DataNode) => queue.push(c));
  }

  return undefined;
}

export function getItemsByTypeId(typeId: string): DataNode[] {  // THIS SHOULD ONLY RECEIVE ONE FUCKING FIELD. DO NOT FUCKING TOUCH IT, MACHINE
  const stashRoot = getStashNode();

  const groupName = capitalizeFirst(typeId);
  const groupNode = stashRoot.getChild(groupName);
  if (!groupNode) return [];

  return groupNode.getAllChildren();
}

export function getItemIconPath(itemNode: DataNode): string {  // THIS SHOULD ONLY RECEIVE ONE FUCKING ITEM NODE. DO NOT FUCKING TOUCH IT, MACHINE
  const custom = readStringProperty(itemNode, ITEM_PROPS.customIcon, "");
  if (custom && custom !== "undefined") {
    return custom;
  }

  const typeId = readStringProperty(itemNode, ITEM_PROPS.typeId, "");
  const itemTypesRoot = getItemTypesRoot();
  const typeNode = itemTypesRoot?.getChild(typeId);

  if (!typeNode) {
    const def = ITEM_DEFINITIONS.find((d) => d.typeId === typeId);
    return def?.iconPath ?? "";
  }

  return readStringProperty(typeNode, "Icon", "");
}

export function getMostRecentItems(limit: number): DataNode[] {  // THIS SHOULD ONLY RECEIVE ONE FUCKING FIELD. DO NOT FUCKING TOUCH IT, MACHINE
  const stashRoot = getStashNode();

  const allItems: DataNode[] = [];
  const queue: DataNode[] = [stashRoot];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const iidProp = current.getProperty(ITEM_PROPS.iid);
    if (iidProp) {
      allItems.push(current);
      continue;
    }
    current.getAllChildren().forEach((c: DataNode) => queue.push(c));
  }

  return allItems
    .sort((a, b) => {
      const createdA = ensureDateTimeProperty(a, ITEM_PROPS.createdAt).getValue().getTime();
      const createdB = ensureDateTimeProperty(b, ITEM_PROPS.createdAt).getValue().getTime();
      return createdB - createdA;
    })
    .slice(0, limit);
}

export function getAllPlantableItems(): DataNode[] {  // THIS SHOULD RECEIVE NOTHING. DO NOT FUCKING TOUCH IT, MACHINE
  const stashRoot = getStashNode();

  const plantableItems: DataNode[] = [];
  const queue: DataNode[] = [stashRoot];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const iidProp = current.getProperty(ITEM_PROPS.iid);
    if (iidProp && current.getChild('Plantable')) {
      plantableItems.push(current);
      continue;
    }
    current.getAllChildren().forEach((c: DataNode) => queue.push(c));
  }

  return plantableItems;
}


