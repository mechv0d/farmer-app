using MolotData.Interfaces;
using Newtonsoft.Json;
// ReSharper disable UnusedMember.Global
// ReSharper disable OutParameterValueIsAlwaysDiscarded.Global

namespace MolotData;

/// <summary>
/// Represents a node in a hierarchical data structure that can contain properties and child nodes.
/// Supports serialization, inheritance of tags, and maintains parent-child relationships.
/// </summary>
public class DataNode
{
    #region Names

    /// <summary>
    /// Unique name within the parent scope (stored in JSON)
    /// </summary>
    [JsonProperty("name")] private string _localName = string.Empty;

    /// <summary>
    /// Gets or sets the local name of this node, ensuring uniqueness within its parent.
    /// Names are automatically formatted and made unique if conflicts exist.
    /// </summary>
    [JsonIgnore]
    public string LocalName
    {
        get => _localName;
        private set => _localName = FormatLocalName(value);
    }

    /// <summary>
    /// Gets the full hierarchical path of this node from root to current node.
    /// Format: "root.child.grandchild" etc.
    /// </summary>
    [JsonIgnore] public string FullName => GetFullName();

    #endregion

    #region Tag

    /// <summary>
    /// The tag type stored in JSON (can be Inherited, Explicit, etc.)
    /// </summary>
    [JsonProperty("tag")] private NodeTag _tag = NodeTag.Inherited;

    /// <summary>
    /// Gets or sets the tag for this node. If set to Inherited, returns the parent's tag.
    /// </summary>
    [JsonIgnore]
    public NodeTag Tag
    {
        get => GetTag();
        set => CalculateTag(value);
    }

    #endregion
    
    /// <summary>
    /// List of data properties associated with this node, serialized to JSON.
    /// </summary>
    [JsonProperty("properties", ItemTypeNameHandling = TypeNameHandling.Auto)] 
    public List<IDataProperty> Properties = [];

    [JsonIgnore] public int PropertiesCount => Properties.Count;

    #region Hierarchy

    /// <summary>
    /// Reference to the parent node (not serialized)
    /// </summary>
    [NonSerialized, JsonIgnore] private DataNode? _parent;

    /// <summary>
    /// Gets or sets the parent node. Setting a parent automatically adds this node as a child.
    /// </summary>
    [JsonIgnore]
    public DataNode? Parent
    {
        get => GetParent();
        set
        {
            SetParent(value);
            _cachedRoot = null;
        }
    }

    /// <summary>
    /// List of child nodes, serialized to JSON
    /// </summary>
    [JsonProperty("children")] private List<DataNode> _children = [];

    /// <summary>
    /// Gets the number of direct children this node has.
    /// </summary>
    [JsonIgnore] public int ChildrenCount => _children.Count;

    /// <summary>
    /// Cached reference to the root node of this hierarchy (not serialized)
    /// </summary>
    [NonSerialized, JsonIgnore] private DataNode? _cachedRoot;

    /// <summary>
    /// Gets the root node of this hierarchy, traversing up the parent chain if needed.
    /// Uses caching for performance.
    /// </summary>
    [JsonIgnore] public DataNode Root => _cachedRoot ?? CalculateRoot();

    #endregion

    /// <summary>
    /// Creates a new DataNode with the specified name, optional parent, and tag.
    /// </summary>
    /// <param name="name">The local name for this node</param>
    /// <param name="parent">Optional parent node to attach this node to</param>
    /// <param name="tag">The tag type for this node (defaults to Inherited)</param>
    public DataNode(string name, DataNode? parent = null, NodeTag tag = NodeTag.Inherited)
    {
        Parent = parent;
        LocalName = name;
        Tag = tag;
    }

    /// <summary>
    /// Implicit conversion to bool for null checking convenience.
    /// Returns true if the node is not null.
    /// </summary>
    /// <param name="value">The DataNode to check</param>
    /// <returns>true if value is not null, false otherwise</returns>
    public static implicit operator bool(DataNode? value)
    {
        return value != null;
    }

    private void ReinitializeWithParent(DataNode? parent)
    {
        _parent = parent;
        _cachedRoot = null;
        LocalName = FormatLocalName(_localName);
        CalculateTag(_tag);
    }


    #region Property Methods

    /// <summary>
    /// Adds a data property to this node. If a property with the same key already exists, it is replaced.
    /// </summary>
    /// <param name="property">The property to add</param>
    public void AddProperty(IDataProperty property)
    {
        // Простая проверка на дубликаты по ключу
        var existing = Properties.FirstOrDefault(p => p.Key == property.Key);
        if (existing != null) Properties.Remove(existing);

        Properties.Add(property);
    }

    /// <summary>
    /// Gets a typed property by its key. Throws exception if property doesn't exist or has wrong type.
    /// </summary>
    /// <typeparam name="T">The expected type of the property value</typeparam>
    /// <param name="key">The key of the property to retrieve</param>
    /// <returns>The typed property instance</returns>
    /// <exception cref="KeyNotFoundException">Thrown when property with the specified key doesn't exist</exception>
    /// <exception cref="InvalidCastException">Thrown when property exists but has a different type</exception>
    public IDataProperty<T> GetProperty<T>(string key)
    {
        var prop = Properties.FirstOrDefault(p => p.Key == key);
        if (prop == null)
            throw new KeyNotFoundException($"Property with key '{key}' not found.");

        if (prop is not IDataProperty<T> typedProp)
            throw new InvalidCastException($"Property '{key}' exists but is of type {prop.ValueType}, not {typeof(T)}.");

        return typedProp;
    }

    /// <summary>
    /// Attempts to get a typed property by its key without throwing exceptions.
    /// </summary>
    /// <typeparam name="T">The expected type of the property value</typeparam>
    /// <param name="key">The key of the property to retrieve</param>
    /// <param name="property">The property instance if found and correctly typed, default value otherwise</param>
    /// <returns>true if property exists and has the correct type, false otherwise</returns>
    public bool TryGetProperty<T>(string key, out IDataProperty<T> property)
    {
        var prop = Properties.FirstOrDefault(p => p.Key == key);
        if (prop != null && prop is IDataProperty<T> typedProp)
        {
            property = typedProp;
            return true;
        }

        property = default!;
        return false;
    }

    /// <summary>
    /// Updates an existing property with a new value, or adds it if it doesn't exist.
    /// </summary>
    /// <param name="property">The property to update or add</param>
    public void UpdateProperty(IDataProperty property)
    {
        AddProperty(property);
    }

    /// <summary>
    /// Gets an untyped property by its key.
    /// </summary>
    /// <param name="key">The key of the property to retrieve</param>
    /// <returns>The untyped property instance</returns>
    /// <exception cref="KeyNotFoundException">Thrown when property with the specified key doesn't exist</exception>
    public IDataProperty GetUntypedProperty(string key)
    {
        var prop = Properties.FirstOrDefault(p => p.Key == key);
        if (prop == null)
            throw new KeyNotFoundException($"Property with key '{key}' not found.");

        return prop;
    }

    /// <summary>
    /// Checks if a property with the specified key exists.
    /// </summary>
    /// <param name="key">The key of the property to check</param>
    /// <returns>true if property exists, false otherwise</returns>
    public bool HasProperty(string key)
    {
        return Properties.Any(p => p.Key == key);
    }

    /// <summary>
    /// Removes a property with the specified key.
    /// </summary>
    /// <param name="key">The key of the property to remove</param>
    /// <returns>true if property was found and removed, false otherwise</returns>
    public bool RemoveProperty(string key)
    {
        var prop = Properties.FirstOrDefault(p => p.Key == key);
        if (prop != null)
        {
            Properties.Remove(prop);
            return true;
        }
        return false;
    }

    /// <summary>
    /// Removes all properties from this node.
    /// </summary>
    public void ClearProperties()
    {
        Properties.Clear();
    }

    #endregion

    #region Tag Methods

    private NodeTag GetTag()
    {
        if (_tag == NodeTag.Inherited && Parent) return Parent!.Tag;
        return _tag;
    }

    private void CalculateTag(NodeTag value)
    {
        _tag = value;
    }

    #endregion

    #region Hierarchy Methods

    /// <summary>
    /// Finds and returns a direct child node by its local name.
    /// </summary>
    /// <param name="childName">The local name of the child to find</param>
    /// <returns>The child node if found, null otherwise</returns>
    public DataNode? GetChild(string childName)
    {
        return _children.Find(c => c.LocalName == childName);
    }

    /// <summary>
    /// Checks if the specified node is a direct child of this node.
    /// </summary>
    /// <param name="other">The node to check</param>
    /// <returns>true if the node is a direct child, false otherwise</returns>
    public bool HasChild(DataNode? other)
    {
        if (!other) return false;
        return _children.Any(c => c == other);
    }

    /// <summary>
    /// Checks if this node has a direct child with the specified name.
    /// </summary>
    /// <param name="childName">The name of the child to check for</param>
    /// <returns>true if a child with that name exists, false otherwise</returns>
    public bool HasChild(string childName)
    {
        return _children.Any(c => c.LocalName == childName);
    }

    /// <summary>
    /// Checks if this node has a direct child with the specified name and returns it via out parameter.
    /// </summary>
    /// <param name="childName">The name of the child to find</param>
    /// <param name="child">The found child node (null if not found)</param>
    /// <returns>true if the child was found, false otherwise</returns>
    public bool HasChild(string childName, out DataNode child)
    {
        if (_children.Any(c => c.LocalName == childName))
        {
            child = _children.Find(c => c.LocalName == childName)!;
            return true;
        }

        child = null!;
        return false;
    }

    /// <summary>
    /// Attempts to add another node as a child. Performs validation to prevent cycles and duplicates.
    /// </summary>
    /// <param name="other">The node to add as a child</param>
    /// <returns>true if the child was added successfully, false otherwise</returns>
    public bool TryAddChild(DataNode? other)
    {
        if (other == null || other == this || HasInParentChain(other) || _children.Contains(other)) return false;

        _children.Add(other);
        other.ReinitializeWithParent(this);
        return true;
    }

    /// <summary>
    /// Adds another node as a child without return value. Uses TryAddChild internally.
    /// </summary>
    /// <param name="other">The node to add as a child</param>
    public void AddChild(DataNode? other)
    {
        TryAddChild(other);
    }

    /// <summary>
    /// Creates and adds a new child node with the specified name.
    /// </summary>
    /// <param name="childName">The name for the new child node</param>
    /// <returns>The newly created child node</returns>
    public DataNode AddChild(string childName)
    {
        return AddChild(childName, NodeTag.Inherited);
    }

    /// <summary>
    /// Creates and adds a new child node with the specified name and tag.
    /// </summary>
    /// <param name="childName">The name for the new child node</param>
    /// <param name="tag">The tag to assign to the new child node</param>
    /// <returns>The newly created child node</returns>
    public DataNode AddChild(string childName, NodeTag tag)
    {
        var newChild = new DataNode(childName, tag: tag);
        TryAddChild(newChild);
        return newChild;
    }

    /// <summary>
    /// Calculates and caches the root node by traversing up the parent chain.
    /// </summary>
    /// <returns>The root node of this hierarchy</returns>
    internal DataNode CalculateRoot()
    {
        _cachedRoot = Parent ? Parent!.Root : this;
        return _cachedRoot;
    }
    
    private bool HasInParentChain(DataNode other)
    {
        if (other == this) return true;
        if (Parent) return Parent!.HasInParentChain(other);
        return false;
    }

    // private void SetParent(DataNode? newParent)
    // {
    //     if (newParent == this || HasChild(newParent)) return;
    //     // Console.WriteLine($"{newParent}, {newParent?.HasChild(this)}");
    //     if (newParent && !newParent!.HasChild(this))
    //     {
    //         var added = newParent.TryAddChild(this);
    //         _parent = added ? newParent : null;
    //         return;
    //     }
    //
    //     _parent = newParent;
    // }
    
    private void SetParent(DataNode? newParent)
    {
        if (_parent == newParent) return;

        // 1. Если был старый родитель, удаляем себя у него (опционально, если нужно поддерживать консистентность)
        // if (_parent != null) _parent.RemoveChild(this); 

        // 2. Если новый родитель null — просто обнуляем
        if (newParent == null)
        {
            _parent = null;
            _cachedRoot = null;
            return;
        }

        // 3. Проверка на циклы (нельзя стать ребенком своего ребенка)
        if (HasChild(newParent) || newParent == this) return;

        // 4. Главная магия: добавляем себя в children нового родителя
        // TryAddChild сам вызовет ReinitializeWithParent, который обновит поле _parent
        if (!newParent.HasChild(this))
        {
            newParent.TryAddChild(this);
        }
        else
        {
            // Если мы уже в списке детей (например, вызвано из AddChild), просто обновляем ссылку
            _parent = newParent;
            _cachedRoot = null;
        }
    }

    /// <summary>
    /// Reconstructs the hierarchy by setting the parent and recursively updating all children.
    /// Useful for deserialization or rebuilding broken hierarchies.
    /// </summary>
    /// <param name="parent">The new parent for this node (null for root)</param>
    public void ReconstructHierarchy(DataNode? parent = null)
    {
        // Устанавливаем родителя напрямую в поле, чтобы не вызвать лишнюю логику TryAddChild
        _parent = parent;
        _cachedRoot = null; // Сбрасываем кеш корня

        foreach (var child in _children)
        {
            child.ReconstructHierarchy(this);
        }
    }

    private DataNode? GetParent()
    {
        if (_parent == this) _parent = null;
        if (_parent && _children.Contains(_parent!)) _parent = null;

        return _parent;
    }

    #endregion

    #region Name Methods

    /// <summary>
    /// Formats a local name by trimming whitespace, replacing spaces with underscores,
    /// and ensuring uniqueness within the parent scope.
    /// </summary>
    /// <param name="value">The raw name value to format</param>
    /// <returns>The formatted and unique local name</returns>
    private string FormatLocalName(string value)
    {
        if (string.IsNullOrEmpty(value)) value = Guid.NewGuid().ToString();
        var newLocalName = value.Trim().Replace(' ', '_');
        if (Parent && Parent!.HasChild(newLocalName) && !Parent!.HasChild(this))
        {
            var baseLocalName = newLocalName;
            for (var i = 1; i < 1000; i++)
            {
                newLocalName = baseLocalName + $"_{i}";
                if (!Parent.HasChild(newLocalName))
                    return newLocalName;
            }

            return Guid.NewGuid().ToString();
        }

        return newLocalName;
    }

    /// <summary>
    /// Builds the full hierarchical path name by concatenating parent names with dots.
    /// </summary>
    /// <returns>The full path name from root to this node</returns>
    public string GetFullName()
    {
        return (Parent ? Parent!.GetFullName() + "." : "") + LocalName;
    }

    #endregion

   
}