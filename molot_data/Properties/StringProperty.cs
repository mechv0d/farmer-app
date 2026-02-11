using MolotData.Interfaces;
using Newtonsoft.Json;
#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

namespace MolotData.Properties;

// Пример второго типа данных для демонстрации списка
[Serializable]
public class StringProperty : IDataProperty<string>
{
    public string Key { get; set; }
    public string Value { get; set; }

    public StringProperty() { }
    public StringProperty(string key, string value)
    {
        Key = key;
        Value = value;
    }

    [JsonIgnore]
    public Type ValueType => typeof(string);

    public object GetValue() => Value;

    public void SetValue(object? value)
    {
        Value = value?.ToString() ?? string.Empty;
    }
}