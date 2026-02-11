using System.Text.Json.Serialization;
using MolotData.Interfaces;

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

namespace MolotData.Properties;

// Важно: class, а не struct
[Serializable]
public class NumberProperty : IDataProperty<float>
{
    public string Key { get; set; }
    public float Value { get; set; }

    // Для сериализации JSON нужен пустой конструктор (или с параметрами, если имена совпадают)
    public NumberProperty()
    {
    }

    public NumberProperty(string key, float value)
    {
        Key = key;
        Value = value;
    }

    // Игнорируем в JSON, так как тип восстановится через TypeNameHandling
    [JsonIgnore] public Type ValueType => typeof(float);

    public object GetValue() => Value;

    public void SetValue(object value)
    {
        switch (value)
        {
            case float f:
                Value = f;
                return;
            case double d:
                Value = (float)d;
                return;
            case int i:
                Value = i;
                return;
            case long l:
                Value = l;
                return;
            default:
                try
                {
                    Value = Convert.ToSingle(value);
                }
                catch (Exception ex)
                {
                    // Пример использования статического Debug или Console
                    System.Diagnostics.Debug.WriteLine(
                        $"[ERROR] Property '{Key}': Cannot convert {value.GetType().Name} to float. {ex.Message}");

                    // Или кастомный глобальный логгер
                    // MyGlobalLogger.Log(ex);

                    Value = 0f;
                }

                break;
        }
    }
}