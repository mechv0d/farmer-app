using MolotData.Interfaces;
using Newtonsoft.Json;
#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

namespace MolotData.Properties;

public class DateTimeProperty : IDataProperty<DateTime>
{
    public string Key { get; set; }
    public DateTime Value { get; set; }
    public DateTimeProperty() { }
    public DateTimeProperty(string key, DateTime value) { Key = key; Value = value; }
    [JsonIgnore] public Type ValueType => typeof(DateTime);
    public object GetValue() => Value;
    public void SetValue(object value) => Value = Convert.ToDateTime(value);
}