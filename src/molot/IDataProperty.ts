// Interfaces translated from MolotData.Interfaces.IDataProperty (see molot_data/Interfaces/IDataProperty.cs)
// Follows guidelines from molot_data/MIGRATION_PLAN.md

export interface IDataProperty {
  /** Unique key for this property within a DataNode. */
  key: string;

  /**
   * Discriminator for the runtime type of the property.
   * Replaces C#'s ValueType: Type.
   */
  readonly typeName: string;

  /** Get the raw value (loosely typed to mimic C# object). */
  getValue(): any;

  /** Set the raw value (loosely typed to mimic C# object). */
  setValue(value: any): void;
}

export interface IDataPropertyTyped<T> extends IDataProperty {
  value: T;
}


