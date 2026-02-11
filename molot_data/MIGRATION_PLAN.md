**Role:** Expert TypeScript Developer.
**Task:** Convert the provided C# architecture to TypeScript.
**Goal:** Create a robust data structure with hierarchy and serialization capabilities.

#### 1. General Guidelines
*   **Null Safety:** Remove aggressive null checks (e.g., `if (x == null) throw`). Use TypeScript's optional chaining (`?.`) and nullish coalescing (`??`). Allow `undefined` where it makes sense instead of throwing exceptions.
*   **Typing:** Use strict typing where possible, but use `any` or `unknown` cautiously in `SetValue` methods to mimic the loose casting of the original code.
*   **Serialization:**
    *   Since TypeScript interfaces vanish at runtime, introduce a `readonly type: string` field in `IDataProperty` and its implementations to act as a discriminator (replacement for C# `ValueType` and `TypeNameHandling`).
    *   Implement `toJSON()` methods to handle circular references (exclude `parent` and `_cachedRoot`).
    *   Implement static `fromJSON()` or a `Factory` to reconstruct the correct classes (StringProperty vs NumberProperty) from JSON.

#### 2. Implementation Steps

**Step 1: Enums & Interfaces**
*   **`NodeTag.ts`**: Translate the C# `enum` directly to a TypeScript `enum`.
*   **`IDataProperty.ts`**:
    *   Convert `IDataProperty` to an interface.
    *   **Crucial Change**: Replace `ValueType: Type` with `readonly typeName: string`.
    *   Define `GetValue(): any` and `SetValue(value: any): void`.
    *   Define `IDataProperty<T>` extending the base, with `value: T`.

**Step 2: Concrete Properties**
*   **`Properties.ts`** (Combine DateTime, String, and Number property classes here or keep separate):
    *   **`DateTimeProperty`**:
        *   Store `value` as a JS `Date` object.
        *   `typeName` should return `"DateTime"`.
        *   `toJSON()` should serialize the Date to an ISO string.
        *   `SetValue` should handle strings and numbers (timestamps) using `new Date()`.
    *   **`StringProperty`**:
        *   `typeName` = `"String"`.
        *   `SetValue` uses `String(value)` or `value?.toString() ?? ""`.
    *   **`NumberProperty`**:
        *   `typeName` = `"Number"`.
        *   **Logic Port**: Simplify the massive C# `switch` statement. Use `Number(value)` or `parseFloat()`. If it fails (results in `NaN`), default to `0`. Log the error via `console.warn` instead of `System.Diagnostics`.

**Step 3: Property Factory (New Helper)**
*   Create a `PropertyFactory` class or function.
    *   Reason: `JSON.parse` returns plain objects. We need to turn them back into instances of `StringProperty`, `NumberProperty`, etc.
    *   Method: `createProperty(jsonObj: any): IDataProperty`.
    *   Logic: Switch on `jsonObj.typeName` to instantiate the correct class and populate data.

**Step 4: DataNode (The Core)**
*   **`DataNode.ts`**:
    *   **Fields**:
        *   `_localName`, `_tag`.
        *   `properties`: `IDataProperty[]`.
        *   `_children`: `DataNode[]`.
        *   `_parent`: `DataNode | undefined` (Do not decorate with `@JsonIgnore`, just exclude from `toJSON`).
    *   **Constructor**: Similar logic.
    *   **Name Logic**: Port `FormatLocalName`. The loop checking for collisions (`name_1`, `name_2`) is good logic, keep it.
    *   **Hierarchy Logic**:
        *   Port `SetParent`, `AddChild`, `GetFullName`.
        *   Logic: When adding a child, ensure bidirectional linking (`child.parent = this`).
    *   **Serialization**:
        *   Implement `toJSON()`: Return an object containing `name`, `tag`, `properties`, and `children`. **Do not** return `parent` or `root` (circular dependency).
        *   Implement `static fromJSON(json: any, parent?: DataNode): DataNode`:
            *   Create the node.
            *   Iterate `json.properties` -> use `PropertyFactory` to restore typed properties.
            *   Iterate `json.children` -> recursively call `DataNode.fromJSON(child, this)`.

#### 3. Specific Code logic translations

*   **Implicit Operator**: `public static implicit operator bool(DataNode? value)` -> In TS, objects are truthy. Remove this; just use `if (node)` in logic.
*   **Properties Casting**:
    *   `GetProperty<T>(key)`: Use generic return type. Check `prop.typeName` or `instanceof` to validate type. If invalid, return `undefined` or cast unsafely (as per "no boring checks" rule).
*   **ReconstructHierarchy**:
    *   Keep this logic. It's useful after `JSON.parse` if you don't use a custom `fromJSON` method, but the `fromJSON` approach in Step 4 is cleaner.

---

### Пример того, как нейросеть должна реализовать сериализацию (для контекста)

```typescript
// DataNode.ts method
toJSON() {
    return {
        name: this.localName,
        tag: this.tag,
        // Map properties to simple objects, typeName included
        properties: this.properties, 
        children: this.children // Recursive call happens automatically by JSON.stringify
    };
}

// Static deserializer
static fromJSON(data: any, parent?: DataNode): DataNode {
    const node = new DataNode(data.name, parent, data.tag);
    
    // Restore polymorphism using the discriminator
    if (data.properties) {
        node.properties = data.properties.map((pData: any) => PropertyFactory.create(pData));
    }
    
    // Recursive children
    if (data.children) {
        data.children.forEach((childData: any) => {
            DataNode.fromJSON(childData, node);
        });
    }
    
    return node;
}
```