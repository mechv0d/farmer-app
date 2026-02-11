# Implementation Plan: Player Stash & Item System

**Context:**
We are extending an existing hierarchical data system based on `DataNode`.
**Existing Files:** `DataNode.ts`, `DataNodeHelper.ts`, `playerHierarchy.ts`, `NodeTag.ts`.
**Goal:** Implement a strictly typed inventory system with grouping, UI components, and strict initialization logic.

---

### 1. Data Structures & Constants

**1.1. Item Definition Interface**
Create a new file `ItemDefinitions.ts` (or `ItemTypes.ts`).
This serves as the "Blueprints" for items before they become DataNodes.

```typescript
export interface IItemTypeDefinition {
  typeId: string; // e.g., "potato"
  name: string;   // Display name, e.g., "Potato"
  iconPath: string;
}

// 1.2. The Static Registry (Requirement 9-13)
// This array defines all legal items in the game.
// It is used ONLY during initialization to populate Game.ItemTypes.
export const ITEM_DEFINITIONS: IItemTypeDefinition[] = [
  {
    typeId: "potato",
    name: "Potato",
    iconPath: "assets/icons/potato.png" // Example path
  }
];
```

**1.3. Item Instance Structure**
Items stored in the `DataNode` tree must support these properties.
*   **iid** (number): Instance ID.
*   **typeId** (string): e.g., "potato".
*   **name** (string): Display name.
*   **sellable** (boolean).
*   **price** (number): Sell price.
*   **tradeLocked** (boolean): User-toggled lock.
*   **rarityLvl** (number): Min 1.
*   **customIcon** (string): Path or "undefined".

---

### 2. Initialization Logic (`playerHierarchy.ts`)

Modify `buildPlayerHierarchyRoot` to include the initialization of Item Types.

1.  **Iterate** over `ITEM_DEFINITIONS`.
2.  **Populate** `Game.ItemTypes` (NodeTag.Item):
    *   Create a child node for each type (Name = `typeId`).
    *   Store properties: `Name` (string), `Icon` (string).
3.  **Create Stash Root**:
    *   Ensure `Game.Player.Stash` exists (NodeTag.Player).

---

### 3. Service Layer (`StashService.ts`)

Create a service/helper file to handle logic. Direct manipulation of nodes should be wrapped here.

**3.1. Add Item Logic**
*   **Input:** Item parameters object.
*   **Validation:** Check if `item.typeId` exists in `Game.ItemTypes`. If not, throw warning/error.
*   **Grouping:**
    *   Target Parent: `Game.Player.Stash.<CapitalizedTypeId>` (e.g., `Stash.Potato`).
    *   If `Stash.Potato` does not exist, create it (Tag: `Item`).
*   **Creation:**
    *   Create the Item Node: Name = `iid` (e.g., `123`).
    *   Parent: The Group Node (`Stash.Potato`).
    *   **Properties:** Use `DataNodeHelper` (writeNumberProperty, writeStringProperty, etc.) to save all fields from **1.3**.

**3.2. Remove Item Logic**
*   Find node by `iid`.
*   Remove it from its parent.
*   *Optimization:* If the Group Node becomes empty, it can optionally be removed (optional).

**3.3. Queries**
*   `findItemNode(iid)`: Search BFS or lookup map.
*   `getItemsByTypeId(typeId)`: Return children of `Stash.<CapitalizedTypeId>`.
*   `getItemIconPath(itemNode)`:
    *   Check `customIcon` property on itemNode.
    *   If "undefined" or empty, look up the parent TypeId in `Game.ItemTypes` and return the default icon.

---

### 4. UI Components (`PlayerStash` & `StashModal`)

**4.1. Component: `PlayerStash` (HUD Widget)**
*   **Display:** List of the **5 most recently added items** (Sorted by creation time or insertion order).
*   **Actions:**
    *   Button: "Open Stash" (Triggers Modal).
    *   Button: "Quick Sell Unlocked" (Iterates all stash items -> sells if `!tradeLocked && sellable`).

**4.2. Component: `StashModal`**
*   **Layout:**
    *   **Level 1 (Categories):** Display `ItemTypeNode`s (e.g., "Potato", "Carrot").
        *   Style: Wide width, short height.
        *   Content: Icon (Left), Type Name, Count of items inside.
        *   Interaction: Click to expand/collapse.
    *   **Level 2 (Items):** Inside a category, list actual items.
        *   Style: Wide width, short height.
        *   **Columns:**
            1.  **Icon:** (Resolved via service).
            2.  **Name & Rarity:** Display Text and Rarity Level.
            3.  **Price:** Show price if `sellable`, else display m-dash (`—`).
            4.  **Lock:** Toggle button (🔒/🔓). Changes `tradeLocked` property.
            5.  **Sell:** Button. Hidden if not sellable. Disabled if `tradeLocked`.
    *   **Extra Params:** If an item has properties *beyond* the standard set, render them dynamically below the main row (card height increases).

---

### 5. Test Scenario

**Requirement:**
In the initialization/test file, execute the following immediately after game start:

1.  Ensure `ITEM_DEFINITIONS` contains "potato".
2.  Add **3 Potato items** to the player's stash using the `StashService`:
    *   **Potato 1:** ID: 101, Rarity: 1, Price: 10.
    *   **Potato 2:** ID: 102, Rarity: 2, Price: 15.
    *   **Potato 3:** ID: 103, Rarity: 3, Price: 20.
3.  Verify they appear in `Game.Player.Stash.Potato`.