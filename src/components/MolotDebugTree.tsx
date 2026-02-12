import React, { useState, memo, useEffect } from "react";
import type { DataNode } from "../molot/DataNode";
import { NodeTag } from "../molot/NodeTag";
import { playerHierarchyRoot } from "../molot/playerHierarchy";
import { PropertyFactory } from "../molot/PropertyFactory";
import "./DebugTree.css";

type MolotDebugTreeProps = {
  root?: DataNode;
};

type TreeNodeProps = {
  node: DataNode;
  depth: number;
  isExpanded: boolean;
  onToggle: (node: DataNode) => void;
  expandedNodes: Set<string>;
  isEditMode: boolean;
  onUpdate: () => void;
  onAddProperty: (node: DataNode) => void;
};

const getNodeChildren = (node: DataNode): DataNode[] => {
  // TypeScript-level private, but available at runtime – debug-only access.
  return ((node as unknown as { _children?: DataNode[] })._children ?? []).slice();
};

const formatTag = (tag: NodeTag): string => {
  return NodeTag[tag] ?? String(tag);
};

const indentStyle = (depth: number): React.CSSProperties => ({
  paddingLeft: depth * 12,
});

const AddPropertyModal = ({ node, onClose, onSave }: { node: DataNode, onClose: () => void, onSave: (prop: any) => void }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState('String');
  const [value, setValue] = useState('');

  const handleSave = () => {
    const parsedValue = type === 'Number' ? Number(value) : type === 'Boolean' ? value === 'true' : value;
    const prop = PropertyFactory.createProperty({ key: name, value: parsedValue, typeName: type });
    onSave(prop);
  };

  return (
    <div className="debug-tree-modal">
      <div className="debug-tree-modal-content">
        <h3>Add Property to {node.fullName}</h3>
        <input placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
        <select value={type} onChange={e => setType(e.target.value)}>
          <option>String</option>
          <option>Number</option>
          <option>Boolean</option>
        </select>
        <input placeholder="Value" value={value} onChange={e => setValue(e.target.value)} />
        <button onClick={handleSave}>Save</button>
        <button onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
};

const TreeNode = memo(function TreeNode({
  node,
  depth,
  isExpanded,
  onToggle,
  expandedNodes,
  isEditMode,
  onUpdate,
  onAddProperty,
}: TreeNodeProps) {
  const children = getNodeChildren(node);
  const [isHovered, setIsHovered] = useState(false);

  const handleAddChild = () => {
    const name = prompt("Enter child name");
    if (name) {
      node.addChildWithName(name);
      onUpdate();
    }
  };

  const handleDelete = () => {
    if (confirm("Delete node?")) {
      node.parent?.removeChild(node);
      onUpdate();
    }
  };

  return (
    <div style={indentStyle(depth)}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          cursor: children.length ? "pointer" : "default",
          fontFamily: "monospace",
          fontSize: 12,
        }}
        onClick={() => {
          if (children.length) {
            onToggle(node);
          }
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <span style={{ width: 14, textAlign: "center" }}>
          {children.length ? (isExpanded ? "▾" : "▸") : "•"}
        </span>
        <span>
          <strong>{node.fullName}</strong>
          {"  "}
          <span style={{ color: "#888" }}>[{formatTag(node.tag)}]</span>
        </span>
        {isEditMode && (
          <button onClick={() => onAddProperty(node)} className="debug-tree-edit-button">+p</button>
        )}
        {isEditMode && isHovered && (
          <button onClick={handleAddChild} className="debug-tree-edit-button">+ child</button>
        )}
        {isEditMode && isHovered && (
          <button onClick={handleDelete} className="debug-tree-edit-button">delete {node.localName}</button>
        )}
      </div>

      {/* Properties */}
      {node.properties.length > 0 && (
        <div
          style={{
            marginLeft: 18,
            marginTop: 2,
            marginBottom: 4,
            fontFamily: "monospace",
            fontSize: 11,
            color: "#333",
          }}
        >
          {node.properties.map((p) => {
            const anyProp = p as any;
            const rawValue = anyProp.value;
            const typeName =
              anyProp.typeName !== undefined ? anyProp.typeName : typeof rawValue;
            let value = rawValue;
            if (value instanceof Date) {
              value = value.toISOString();
            }
            return (
              <div key={p.key} style={{ display: "flex", alignItems: "center" }}>
                <span style={{ color: "#666" }}>{p.key}</span>
                {": "}
                <span style={{ color: "#009900" }}>
                  {JSON.stringify(value)}
                </span>
                {" "}
                <span style={{ color: "#999" }}>({typeName})</span>
                {isEditMode && (
                  <button onClick={() => { node.removeProperty(p.key); onUpdate(); }} className="debug-tree-edit-button">🗑️</button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Children */}
      {isExpanded &&
        children.map((child) => (
          <TreeNode
            key={child.fullName}
            node={child}
            depth={depth + 1}
            isExpanded={expandedNodes.has(child.fullName)}
            onToggle={onToggle}
            expandedNodes={expandedNodes}
            isEditMode={isEditMode}
            onUpdate={onUpdate}
            onAddProperty={onAddProperty}
          />
        ))}
    </div>
  );
});

function MolotDebugTreeInner(props: MolotDebugTreeProps) {
  const rootNode = props.root ?? playerHierarchyRoot;
  const [, forceUpdate] = useState(0);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(
    () => new Set<string>([rootNode.fullName])
  );
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [isToggling, setIsToggling] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [addPropertyModal, setAddPropertyModal] = useState<{open: boolean, node: DataNode | null}>({open: false, node: null});

  // Periodically перерисовываем дерево, чтобы видеть живые изменения Molot-иерархии.
  useEffect(() => {
    if (!autoRefresh || isToggling) {
      return;
    }

    const id = setInterval(() => {
      forceUpdate((x) => x + 1);
    }, 250);
    return () => clearInterval(id);
  }, [autoRefresh, isToggling]);

  const handleToggleNode = (node: DataNode) => {
    setIsToggling(true);
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(node.fullName)) {
        next.delete(node.fullName);
      } else {
        next.add(node.fullName);
      }
      return next;
    });
    setTimeout(() => setIsToggling(false), 300);
  };

  const handleAddProperty = (node: DataNode) => setAddPropertyModal({open: true, node});

  const handleExpandAll = () => {
    const collectAll = (node: DataNode, acc: Set<string>) => {
      acc.add(node.fullName);
      const children = getNodeChildren(node);
      for (const child of children) {
        collectAll(child, acc);
      }
    };

    const all = new Set<string>();
    collectAll(rootNode, all);
    setExpandedNodes(all);
  };

  const handleCollapseAll = () => {
    setExpandedNodes(new Set<string>());
  };

  const handleExportJson = () => {
    const toPlain = (node: DataNode): any => {
      const children = getNodeChildren(node);
      return {
        fullName: node.fullName,
        tag: node.tag,
        properties: node.properties.map((p: any) => ({
          key: p.key,
          value: p.value instanceof Date ? p.value.toISOString() : p.value,
          typeName:
            p.typeName !== undefined ? p.typeName : typeof p.value,
        })),
        children: children.map(toPlain),
      };
    };

    try {
      const plainRoot = toPlain(rootNode);
      const json = JSON.stringify(plainRoot, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "molot-root-debug.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      URL.revokeObjectURL(url);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error("Failed to export Molot root as JSON", e);
    }
  };

  return (
    <>
      <section
        style={{
          marginTop: 24,
          padding: 12,
          borderRadius: 8,
          border: "1px solid #555",
          backgroundColor: "#000",
          color: "#fff",
        }}
      >
        <h2
          style={{
            marginTop: 0,
            marginBottom: 8,
            fontSize: 16,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span>Game Debug</span>
          {!autoRefresh && (
            <span style={{ color: "#ff4444", fontSize: 16, fontFamily: "monospace" }}>
              {"OwO !"}
            </span>
          )}
          {autoRefresh && (
            <span style={{ color: "lime", fontSize: 16, fontFamily: "monospace" }}>
              {">w<"}
            </span>
          )}
        </h2>
        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 8,
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            onClick={() => setAutoRefresh(false)}
            className="debug-tree-button"
          >
            ⏹️
          </button>
          <button
            type="button"
            onClick={() => setAutoRefresh(true)}
            className="debug-tree-button"
          >
            ▶️
          </button>
          <button
            type="button"
            onClick={() => forceUpdate((x) => x + 1)}
            className="debug-tree-button"
          >
            Обновить сейчас
          </button>
          <button
            type="button"
            onClick={handleExpandAll}
            className="debug-tree-button"
          >
            Развернуть всё
          </button>
          <button
            type="button"
            onClick={handleCollapseAll}
            className="debug-tree-button"
          >
            Свернуть всё
          </button>
          <button
            type="button"
            onClick={() => setIsEditMode(!isEditMode)}
            className="debug-tree-button"
          >
            {isEditMode ? "Exit Edit" : "Edit Mode"}
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="debug-tree-button"
          >
            Экспортировать root в JSON
          </button>
        </div>
        <TreeNode
          node={rootNode}
          depth={0}
          isExpanded={expandedNodes.has(rootNode.fullName)}
          onToggle={handleToggleNode}
          expandedNodes={expandedNodes}
          isEditMode={isEditMode}
          onUpdate={() => forceUpdate((x) => x + 1)}
          onAddProperty={handleAddProperty}
        />
      </section>
      {addPropertyModal.open && addPropertyModal.node && (
        <AddPropertyModal
          node={addPropertyModal.node!}
          onClose={() => setAddPropertyModal({open: false, node: null})}
          onSave={(prop) => {
            if (addPropertyModal.node) {
              addPropertyModal.node.addProperty(prop);
            }
            setAddPropertyModal({open: false, node: null});
            forceUpdate((x) => x + 1);
          }}
        />
      )}
    </>
  );
}

export const MolotDebugTree = memo(MolotDebugTreeInner);
