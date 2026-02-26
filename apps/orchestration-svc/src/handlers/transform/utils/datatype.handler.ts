export function validateDataType(value: any, type: any): boolean {
  if (!type) return true;

  // If schema allows multiple types
  if (Array.isArray(type)) {
    return type.some((t) => validateDataType(value, t));
  }

  if (typeof type !== "string") return true;

  switch (type.toLowerCase()) {
    case "string":
      return typeof value === "string";

    case "number":
      return typeof value === "number" && !isNaN(value);

    case "boolean":
      return typeof value === "boolean";

    case "object":
      return typeof value === "object" && !Array.isArray(value) && value !== null;

    case "array":
      return Array.isArray(value);

    case "null":
      return value === null;

    default:
      return true; // unknown types skip validation
  }
}
export function isEmpty(value: any): boolean {
  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
}

