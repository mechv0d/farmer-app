# Item Creator Implementation Plan

## Overview

This document outlines the comprehensive implementation plan for the Item Creator system in the Farmer App. The Item Creator is a singleton responsible for generating loot items (DataNodes) based on drop mechanics when harvesting or processing source items (e.g., crops from farm plots).

The system implements a probabilistic loot drop mechanism where source items (e.g., harvested potatoes) can produce multiple dropped items with varying rarities, quantities, and types based on predefined chances and loot tables.

## Core Concepts

### Drop Loot (Game.DropLoot)
- Hierarchical storage of item blueprints for drops.
- Each loot entry (e.g., `Game.DropLoot.0` for potatoes) contains:
  - Base properties: `TypeId`, `Name`, `Sellable`, `CustomIcon`
  - Rarity-specific overrides: `Game.DropLoot.0.1` to `Game.DropLoot.0.5` with rarity-specific properties like `Price`

### Drop Chances (Game.DropChances)
- Defines drop probabilities and conditions for each item type.
- Organized by source item typeId (e.g., `Game.DropChances.potato`).
- Each chance entry contains:
  - `DropLootId`: References which loot table to use
  - `Chance`: Probability (0.0-1.0) of this drop occurring
  - `Count`: Quantity range or fixed amount
  - `TargetItemRarityAdd`: Rarity modifier for dropped items
  - `RarityLvlReq`: Required source item rarity range
  - `StopOtherDropIfSelected`: If true, prevents further drops after this one succeeds

### Rarity System
- Items have rarity levels from 1 (common) to 5 (legendary).
- Higher rarities typically have better properties (e.g., higher prices).
- Drop chances can require minimum source item rarities.

## Mechanics Flow

### 1. Drop Initiation
- Collector receives source item DataNode `Z1` (e.g., harvested potato).
- Extracts `typeId` from `Z1` (e.g., "potato").
- Extracts base rarity `Y1` from `Z1` (e.g., 2).

### 2. Chance Container Lookup
- Navigates to `Game.DropChances.{typeId}` (e.g., `Game.DropChances.potato`).
- Collects all child chance nodes (e.g., `potato.0`, `potato.1`, etc.).

### 3. Chance Processing
- Sorts chances: `StopOtherDropIfSelected = true` items first.
- For each chance in order:
  - Validates rarity requirement against `Y1`.
  - Generates random float (0.0-1.0).
  - If random <= `Chance`, drop succeeds.
  - Calculates drop quantity from `Count` (range or fixed).
  - Determines target rarity: `Y1 + TargetItemRarityAdd` (clamped to valid range).
  - Creates dropped item DataNode.
  - If `StopOtherDropIfSelected`, exits loop.

### 4. Item Creation
- Uses `DropLootId` to find loot template (e.g., `Game.DropLoot.0`).
- Uses calculated rarity to find specific template (e.g., `Game.DropLoot.0.2`).
- Merges base loot properties with rarity-specific overrides.
- Assigns unique `iid` (instance ID) from singleton's counter.
- Returns array of created DataNode items.

## Data Structures

### Chance Node Properties
```typescript
interface DropChanceProperties {
  DropLootId: string;           // e.g., "0"
  Chance: number;               // 0.0-1.0
  Count: string;                // "1-3" or "1"
  TargetItemRarityAdd: number;  // 0, 1, etc.
  RarityLvlReq: string;         // "1-5" or "2"
  StopOtherDropIfSelected: boolean;
}
```

### Loot Template Properties
```typescript
interface LootTemplateProperties {
  TypeId: string;        // e.g., "potato"
  Name: string;          // Display name
  Sellable: boolean;
  CustomIcon?: string;   // Path or "undefined"
  // Rarity-specific: Price, etc.
}
```

### Item Instance Properties
```typescript
interface ItemInstanceProperties {
  iid: number;           // Unique instance ID
  TypeId: string;
  Name: string;
  Sellable: boolean;
  Price: number;
  TradeLocked: boolean;
  RarityLvl: number;     // 1-5
  CustomIcon: string;
  CreatedAt: Date;
}
```

## Implementation Architecture

### Singleton ItemCreator Class
- Maintains `nextIid` counter for unique instance IDs.
- Provides main `generateDrops(sourceItem: DataNode): DataNode[]` method.
- Contains all helper methods for validation, calculation, and creation.

### Key Methods

#### Public Methods
- `generateDrops(sourceItem: DataNode): DataNode[]`
  - Main entry point for loot generation.

#### Private Helper Methods

##### Validation Methods
- `validateDropChances(chances: DataNode[]): boolean`
  - Ensures chance nodes have valid properties.
- `validateLootTable(lootTable: DataNode): boolean`
  - Ensures loot table has required structure.
- `isValidRarity(rarity: number): boolean`
  - Checks 1 <= rarity <= 5.

##### Calculation Methods
- `parseRarityRange(rangeStr: string): [number, number]`
  - Parses "1-5" or "3" into min/max range.
- `calculateDropCount(countStr: string): number`
  - Parses "1-3" to random int, "2" to fixed int.
- `clampRarity(rarity: number): number`
  - Ensures rarity stays within 1-5 bounds.

##### Lookup Methods
- `findChanceContainer(typeId: string): DataNode | null`
  - Locates `Game.DropChances.{typeId}`.
- `findLootTable(lootId: string): DataNode | null`
  - Locates `Game.DropLoot.{lootId}`.
- `findRarityTemplate(lootTable: DataNode, rarity: number): DataNode | null`
  - Locates specific rarity template within loot table.

##### Creation Methods
- `createDroppedItem(lootTable: DataNode, rarity: number): DataNode`
  - Builds item from templates with iid assignment.
- `mergeItemProperties(baseNode: DataNode, rarityNode: DataNode): void`
  - Combines base and rarity-specific properties.

##### Utility Methods
- `generateRandomFloat(): number`
  - Returns random 0.0-1.0 (excluding 1.0).
- `generateRandomInt(min: number, max: number): number`
  - Returns random int in inclusive range.
- `getNextIid(): number`
  - Increments and returns next instance ID.

## Detailed Processing Logic

### Chance Evaluation
1. **Rarity Check**: Parse `RarityLvlReq` into range. If `Y1` not in range, skip chance.
2. **Probability Roll**: Generate random float. If > `Chance`, skip chance.
3. **Count Calculation**: Parse `Count` string. Generate random int if range, use fixed if single value.
4. **Rarity Calculation**: `targetRarity = Y1 + TargetItemRarityAdd`. Clamp to valid range.
5. **Item Creation**: For each count, create DataNode from loot templates.
6. **Stop Check**: If `StopOtherDropIfSelected` and drop succeeded, break processing.

### Item Construction
1. **Template Lookup**: Use `DropLootId` to find base template.
2. **Rarity Template**: Find rarity-specific override template.
3. **Property Merging**: Copy base properties, then override with rarity properties.
4. **Instance Properties**: Add `iid`, `RarityLvl`, `CreatedAt`.
5. **Validation**: Ensure all required properties present.

## Error Handling and Validation

### Runtime Validation
- Missing chance containers: Log warning, return empty drops.
- Invalid loot IDs: Log error, skip chance.
- Malformed ranges: Log error, use defaults (count=1).
- Invalid rarities: Clamp to bounds, log warning.

### Data Integrity Checks
- Chance probabilities sum validation (optional, for balance).
- Loot table completeness (all rarities present).
- Property type validation (numbers, booleans, strings).

## Integration Points

### With Existing Systems
- **DataNode Hierarchy**: Uses existing `Game.DropLoot` and `Game.DropChances`.
- **StashService**: Dropped items can be added to player stash.
- **ItemTypes**: Validates `TypeId` exists in `Game.ItemTypes`.

### Usage in Game Logic
- Farm plot harvesting: `const drops = ItemCreator.generateDrops(harvestedCrop);`
- Stash integration: `StashService.addItems(drops);`
- UI updates: Refresh stash display after drops.

## Testing and Validation

### Unit Tests
- Chance evaluation with various probabilities.
- Rarity range parsing and validation.
- Count calculation (ranges and fixed).
- Item creation with property merging.
- StopOtherDropIfSelected behavior.

### Integration Tests
- Full drop generation from sample items.
- Stash addition and property verification.
- Edge cases: Missing data, invalid ranges, extreme rarities.

### Sample Test Data
- Source potato rarity 1: Should drop common items.
- Source potato rarity 5: Should have higher chance for better drops.
- Chance with `StopOtherDropIfSelected`: Should prevent subsequent drops.

## Performance Considerations

### Optimization Strategies
- Cache frequently accessed nodes (`Game.DropLoot`, `Game.DropChances`).
- Pre-parse range strings during initialization.
- Limit maximum drops per source item.
- Use efficient random number generation.

### Memory Management
- Reuse DataNode instances where possible.
- Clean up temporary calculations.
- Avoid deep copying large property sets.

## Future Extensions

### Potential Enhancements
- Conditional drops based on player stats/level.
- Time-based rarity modifiers (e.g., better drops at night).
- Chain drops (dropped items can drop further items).
- Player-specific drop modifiers.
- Seasonal drop variations.

### Backward Compatibility
- Version loot tables for updates.
- Graceful degradation for missing properties.
- Migration scripts for data changes.

## Implementation Timeline

### Phase 1: Core Infrastructure
- Implement ItemCreator singleton skeleton.
- Basic drop generation without advanced features.
- Integration with existing DataNode system.

### Phase 2: Advanced Mechanics
- Add rarity calculations and clamping.
- Implement StopOtherDropIfSelected logic.
- Add comprehensive validation.

### Phase 3: Optimization and Testing
- Performance profiling and optimization.
- Comprehensive test suite.
- Error handling polish.

### Phase 4: Integration and Polish
- UI integration for drop visualization.
- Balance tuning with game designers.
- Documentation and code cleanup.

## Conclusion

This implementation plan provides a complete blueprint for the Item Creator system, covering all aspects from basic mechanics to advanced features. The singleton design ensures consistent behavior across the game, while the modular helper methods allow for maintainable and testable code. Integration with existing DataNode infrastructure maintains consistency with the broader game architecture.
