// Helper for restoring typed property instances from plain JSON objects.
// See molot_data/MIGRATION_PLAN.md (Step 3: Property Factory).

import type { IDataProperty } from "./IDataProperty";
import {
  DateTimeProperty,
  NumberProperty,
  StringProperty,
} from "./Properties";

export class PropertyFactory {
  static createProperty(jsonObj: any): IDataProperty {
    if (!jsonObj) {
      throw new Error("Cannot create property from empty jsonObj");
    }

    const { typeName, key } = jsonObj;

    switch (typeName) {
      case "DateTime": {
        const prop = new DateTimeProperty(key);
        prop.setValue(jsonObj.value);
        return prop;
      }
      case "String": {
        const prop = new StringProperty(key);
        prop.setValue(jsonObj.value);
        return prop;
      }
      case "Number": {
        const prop = new NumberProperty(key);
        prop.setValue(jsonObj.value);
        return prop;
      }
      default:
        // Fallback: keep as plain object implementing IDataProperty loosely
        return {
          key,
          typeName: typeName ?? "Unknown",
          getValue() {
            return jsonObj.value;
          },
          setValue(value: any) {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            jsonObj.value = value;
          },
        } as IDataProperty;
    }
  }
}


