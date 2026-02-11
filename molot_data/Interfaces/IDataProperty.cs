namespace MolotData.Interfaces
{
    public interface IDataProperty
    {
        string Key { get; }
        Type ValueType { get; }
        object GetValue();
        void SetValue(object value);
    }

    public interface IDataProperty<T> : IDataProperty
    {
        T Value { get; set; }
    }
}