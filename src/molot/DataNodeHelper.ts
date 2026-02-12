import type { DataNode } from "./DataNode";
import { DateTimeProperty, NumberProperty, StringProperty } from "./Properties";

// --- Number helpers ---

export const ensureNumberProperty = (
  node: DataNode,
  key: string,
  initial: number = 0,
): NumberProperty => {
  const existing = node.getProperty<NumberProperty>(key);
  if (existing) return existing;

  const prop = new NumberProperty(key, initial);
  node.addProperty(prop);
  return prop;
};

export const readNumberProperty = (
  node: DataNode,
  key: string,
  fallback: number,
): number => {
  const prop = node.getProperty<NumberProperty>(key);
  const raw = prop?.getValue();
  const num =
    typeof raw === "number"
      ? raw
      : raw != null
        ? Number.parseFloat(String(raw))
        : Number.NaN;
  return Number.isFinite(num) ? num : fallback;
};

export const writeNumberProperty = (
  node: DataNode,
  key: string,
  value: number,
): void => {
  ensureNumberProperty(node, key).setValue(value);
};

// --- String helpers ---

export const ensureStringProperty = (
  node: DataNode,
  key: string,
  initial: string = "",
): StringProperty => {
  const existing = node.getProperty<StringProperty>(key);
  if (existing) return existing;

  const prop = new StringProperty(key, initial);
  node.addProperty(prop);
  return prop;
};

export const readStringProperty = (
  node: DataNode,
  key: string,
  fallback: string = "",
): string => {
  const prop = node.getProperty<StringProperty>(key);
  const raw = prop?.getValue();
  return raw != null ? String(raw) : fallback;
};

export const writeStringProperty = (
  node: DataNode,
  key: string,
  value: string,
): void => {
  ensureStringProperty(node, key).setValue(value);
};

// --- DateTime helpers ---

export const ensureDateTimeProperty = (
  node: DataNode,
  key: string,
  initial: Date = new Date(),
): DateTimeProperty => {
  const existing = node.getProperty<DateTimeProperty>(key);
  if (existing) return existing;

  const prop = new DateTimeProperty(key, initial);
  node.addProperty(prop);
  return prop;
};

export const readDateTimeProperty = (
  node: DataNode,
  key: string,
  fallback?: Date,
): Date | undefined => {
  const prop = node.getProperty<DateTimeProperty>(key);
  const raw = prop?.getValue();

  if (raw instanceof Date) return raw;
  if (raw == null) return fallback;

  const parsed = new Date(raw as any);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
};

export const writeDateTimeProperty = (
  node: DataNode,
  key: string,
  value: Date,
): void => {
  ensureDateTimeProperty(node, key).setValue(value);
};






