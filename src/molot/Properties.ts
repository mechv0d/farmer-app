// Concrete property implementations translated from:
// - molot_data/Properties/DateTimeProperty.cs
// - molot_data/Properties/StringProperty.cs
// - molot_data/Properties/NumberProperty.cs
// Following the design in molot_data/MIGRATION_PLAN.md

import type { IDataPropertyTyped } from "./IDataProperty";

export type SupportedProperty =
  | DateTimeProperty
  | StringProperty
  | NumberProperty;

export class DateTimeProperty implements IDataPropertyTyped<Date> {
  readonly typeName = "DateTime" as const;
  key: string;
  value: Date;

  constructor(key: string, value: Date = new Date()) {
    this.key = key;
    this.value = value;
  }

  getValue(): any {
    return this.value;
  }

  setValue(value: any): void {
    if (value instanceof Date) {
      this.value = value;
      return;
    }

    // Support ISO strings, timestamps, etc.
    if (typeof value === "string" || typeof value === "number") {
      const d = new Date(value);
      if (!Number.isNaN(d.getTime())) {
        this.value = d;
        return;
      }
    }

    // Fallback: try Date constructor, may still be invalid (NaN)
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      this.value = d;
    }
  }

  toJSON() {
    return {
      key: this.key,
      typeName: this.typeName,
      // Store as ISO string for portability
      value: this.value.toISOString(),
    };
  }
}

export class StringProperty implements IDataPropertyTyped<string> {
  readonly typeName = "String" as const;
  key: string;
  value: string;

  constructor(key: string, value: string = "") {
    this.key = key;
    this.value = value;
  }

  getValue(): any {
    return this.value;
  }

  setValue(value: any): void {
    this.value = value?.toString() ?? "";
  }

  toJSON() {
    return {
      key: this.key,
      typeName: this.typeName,
      value: this.value,
    };
  }
}

export class NumberProperty implements IDataPropertyTyped<number> {
  readonly typeName = "Number" as const;
  key: string;
  value: number;

  constructor(key: string, value: number = 0) {
    this.key = key;
    this.value = value;
  }

  getValue(): any {
    return this.value;
  }

  setValue(value: any): void {
    const num = typeof value === "number" ? value : Number.parseFloat(String(value));

    if (Number.isNaN(num)) {
      console.warn(
        `[NumberProperty] Cannot convert value to number for key '${this.key}':`,
        value,
      );
      this.value = 0;
    } else {
      this.value = num;
    }
  }

  toJSON() {
    return {
      key: this.key,
      typeName: this.typeName,
      value: this.value,
    };
  }
}


