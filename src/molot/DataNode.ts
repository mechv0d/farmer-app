// TypeScript port of MolotData.DataNode (see molot_data/DataNode.cs)
// Follows the serialization and hierarchy guidelines from molot_data/MIGRATION_PLAN.md

// DO NOT USE FUNCS FROM DataNodeHelper.ts IN THIS FILE. THERE WILL BE CONSEQUENCES FOR THIS.

import { NodeTag } from "./NodeTag";
import type { IDataProperty } from "./IDataProperty";

export class DataNode {
  private _localName: string;
  private _tag: NodeTag = NodeTag.Inherited;

  properties: IDataProperty[] = [];
  private _children: DataNode[] = [];
  private _parent?: DataNode;
  private _cachedRoot?: DataNode;

  constructor(
    name: string,
    parent?: DataNode,
    tag: NodeTag = NodeTag.Inherited,
  ) {
    this._parent = parent;
    this._localName = this.formatLocalName(name);
    this._tag = tag;
  }

  get localName(): string {
    return this._localName;
  }

  get fullName(): string {
    return this.getFullName();
  }

  get tag(): NodeTag {
    if (this._tag === NodeTag.Inherited && this._parent) {
      return this._parent.tag;
    }
    return this._tag;
  }

  set tag(value: NodeTag) {
    this._tag = value;
  }

  get parent(): DataNode | undefined {
    return this._parent;
  }

  set parent(value: DataNode | undefined) {
    this.setParent(value);
    this._cachedRoot = undefined;
  }

  get childrenCount(): number {
    return this._children.length;
  }

  /**
   * Returns a copy of all children nodes.
   * This is the preferred way to access children instead of direct _children access.
   */
  getAllChildren(): DataNode[] {
    return [...this._children];
  }

  get root(): DataNode {
    if (!this._cachedRoot) {
      this._cachedRoot = this.calculateRoot();
    }
    return this._cachedRoot;
  }

  get propertiesCount(): number {
    return this.properties.length;
  }

  // Property methods

  addProperty(property: IDataProperty): void {
    const existingIndex = this.properties.findIndex(
      (p) => p.key === property.key,
    );
    if (existingIndex >= 0) {
      this.properties.splice(existingIndex, 1);
    }
    this.properties.push(property);
  }

  getProperty<T extends IDataProperty = IDataProperty>(key: string): T | undefined {
    const prop = this.properties.find((p) => p.key === key);
    return prop as T | undefined;
  }

  /**
   * Возвращает первого дочернего `DataNode`, у которого есть свойство с ключом `key`
   * и значением, строго равным (`===`) `targetValue`.
   */
  getChildWithProperty(key: string, targetValue: unknown): DataNode | undefined {
    return this._children.find((child) => {
      const prop = child.getProperty(key);
      if (!prop) return false;
      return prop.getValue() === targetValue;
    });
  }

;  /**
   * Clones this node and adds it as a child to the specified parent.
   * Copies properties and recursively clones children.
   * @param parent The parent node to add the clone to.
   * @param name Optional new name for the clone; defaults to this node's localName.
   * @returns The cloned node.
   */
  cloneAndAddTo(parent: DataNode, name?: string): DataNode {
    const clone = new DataNode(name || this.localName, undefined, this._tag);
    clone.properties = [...this.properties]; // Shallow copy of properties
    clone._cachedRoot = undefined;

    // Recursively clone children
    const anyThis = this as unknown as { _children: DataNode[] };
    for (const child of anyThis._children) {
      child.cloneAndAddTo(clone);
    }

    // Add to parent's children
    const anyParent = parent as unknown as { _children: DataNode[] };
    anyParent._children.push(clone);
    clone._parent = parent;

    return clone;
  }

  hasProperty(key: string): boolean {
    return this.properties.some((p) => p.key === key);
  }

  removeProperty(key: string): boolean {
    const index = this.properties.findIndex((p) => p.key === key);
    if (index >= 0) {
      this.properties.splice(index, 1);
      return true;
    }
    return false;
  }

  clearProperties(): void {
    this.properties = [];
  }

  // Hierarchy methods

  getChild(childName: string): DataNode | undefined {
    return this._children.find((c) => c.localName === childName);
  }

  hasChild(other: DataNode | undefined): boolean {
    if (!other) return false;
    return this._children.includes(other);
  }

  hasChildByName(childName: string): boolean {
    return this._children.some((c) => c.localName === childName);
  }

  tryAddChild(other: DataNode | undefined): boolean {
    if (!other || other === this || this.hasInParentChain(other) || this._children.includes(other)) {
      return false;
    }

    this._children.push(other);
    other.reinitializeWithParent(this);
    return true;
  }

  addChild(child: DataNode | undefined): void {
    this.tryAddChild(child);
  }

  removeChild(child: DataNode | undefined): boolean {
    if (!child) return false;

    const index = this._children.indexOf(child);
    if (index === -1) return false;

    this._children.splice(index, 1);
    child.setParent(undefined);

    return true;
  }

  addChildWithName(childName: string, tag: NodeTag = NodeTag.Inherited): DataNode {
    const newChild = new DataNode(childName, undefined, tag);
    this.tryAddChild(newChild);
    return newChild;
  }

  reconstructHierarchy(parent?: DataNode): void {
    this._parent = parent;
    this._cachedRoot = undefined;
    for (const child of this._children) {
      child.reconstructHierarchy(this);
    }
  }

  getPath(path: string[]): DataNode | null {
    let current: DataNode | undefined = this;
  
    for (const segment of path) {
      if (!current) return null;
      current = current.getChild(segment);
    }
  
    return current ?? null;
  }

  private calculateRoot(): DataNode {
    if (this._parent) {
      return this._parent.root;
    }
    return this;
  }

  private hasInParentChain(other: DataNode): boolean {
    if (other === this) return true;
    if (this._parent) return this._parent.hasInParentChain(other);
    return false;
  }

  private setParent(newParent?: DataNode): void {
    if (this._parent === newParent) return;

    if (!newParent) {
      this._parent = undefined;
      this._cachedRoot = undefined;
      return;
    }

    if (this.hasChild(newParent) || newParent === this) return;

    if (!newParent.hasChild(this)) {
      newParent.tryAddChild(this);
    } else {
      this._parent = newParent;
      this._cachedRoot = undefined;
    }
  }

  private getFullName(): string {
    const parentName = this._parent ? this._parent.getFullName() + "." : "";
    return parentName + this._localName;
  }

  private formatLocalName(value: string): string {
    let newLocalName = value?.trim().replace(/ /g, "_");
    if (!newLocalName) {
      newLocalName = crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2);
    }

    if (
      this._parent &&
      this._parent.hasChildByName(newLocalName) &&
      !this._parent.hasChild(this)
    ) {
      const baseLocalName = newLocalName;
      for (let i = 1; i < 1000; i += 1) {
        newLocalName = `${baseLocalName}_${i}`;
        if (!this._parent.hasChildByName(newLocalName)) {
          return newLocalName;
        }
      }

      return crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2);
    }

    return newLocalName;
  }

  private reinitializeWithParent(parent?: DataNode): void {
    this._parent = parent;
    this._cachedRoot = undefined;
    this._localName = this.formatLocalName(this._localName);
    this._tag = this._tag;
  }

  // Serialization

  toJSON() {
    return {
      name: this._localName,
      tag: this._tag,
      properties: this.properties,
      children: this._children,
    };
  }
}


