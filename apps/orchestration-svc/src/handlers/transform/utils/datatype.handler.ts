/**
 * DATA TYPE & VALIDATION UTILITIES
 * Handles type checking and field validation
 */

/**
 * Validate if a value matches expected data type
 * Supports single type or array of types
 * 
 * @example
 * validateDataType("hello", "string") // true
 * validateDataType(123, ["string", "number"]) // true (number is valid)
 * validateDataType({}, "string") // false
 */
export function validateDataType(value: any, type: any): boolean {
  if (!type) return true;

  // If schema allows multiple types: ["string", "number"]
  if (Array.isArray(type)) {
    return type.some((t) => validateDataType(value, t));
  }

  if (typeof type !== "string") return true;

  switch (type.toLowerCase()) {
    case "string":
      return typeof value === "string";

    case "number":
    case "integer":
    case "decimal":
      return typeof value === "number" && !isNaN(value);

    case "boolean":
      return typeof value === "boolean";

    case "object":
      return typeof value === "object" && !Array.isArray(value) && value !== null;

    case "array":
      return Array.isArray(value);

    case "null":
      return value === null;

    case "date":
      return value instanceof Date || typeof value === "string";

    case "enum":
      // For enum, we validate against constraint values, not here
      return true;

    default:
      // Unknown types skip validation (permissive approach)
      return true;
  }
}

/**
 * Check if value is empty/null/undefined
 * 
 * @example
 * isEmpty(null) // true
 * isEmpty(undefined) // true
 * isEmpty("") // true
 * isEmpty([]) // true
 * isEmpty(0) // false (zero is valid value)
 */
export function isEmpty(value: any): boolean {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  );
}

/**
 * Validate field value against constraints
 * Checks: pattern, string length, number range, enum
 * 
 * @example
 * const constraints = {
 *   minLength: 6,
 *   maxLength: 6,
 *   pattern: "^[0-9]{6}$"
 * };
 * const result = validateConstraints("600019", constraints, "PIN Code");
 * // { valid: true }
 */
export function validateConstraints(
  value: any,
  constraints: any,
  fieldLabel: string
): { valid: boolean; error?: string } {
  if (!constraints || isEmpty(value)) {
    return { valid: true };
  }

  // ===== PATTERN VALIDATION (regex) =====
  if (constraints.pattern && typeof value === "string") {
    try {
      const regex = new RegExp(constraints.pattern);
      if (!regex.test(value)) {
        return {
          valid: false,
          error: `${fieldLabel} format is invalid. Expected pattern: ${constraints.pattern}`,
        };
      }
    } catch (err) {
      console.error(`Invalid regex pattern: ${constraints.pattern}`, err);
    }
  }

  // ===== STRING LENGTH VALIDATION =====
  if (typeof value === "string") {
    if (constraints.minLength && value.length < constraints.minLength) {
      return {
        valid: false,
        error: `${fieldLabel} must have at least ${constraints.minLength} characters (got ${value.length})`,
      };
    }
    if (constraints.maxLength && value.length > constraints.maxLength) {
      return {
        valid: false,
        error: `${fieldLabel} must have at most ${constraints.maxLength} characters (got ${value.length})`,
      };
    }
  }

  // ===== NUMBER RANGE VALIDATION =====
  if (typeof value === "number") {
    if (constraints.minimum !== undefined && value < constraints.minimum) {
      return {
        valid: false,
        error: `${fieldLabel} must be >= ${constraints.minimum} (got ${value})`,
      };
    }
    if (constraints.maximum !== undefined && value > constraints.maximum) {
      return {
        valid: false,
        error: `${fieldLabel} must be <= ${constraints.maximum} (got ${value})`,
      };
    }
  }

  // ===== ENUM VALIDATION =====
  if (constraints.enum && Array.isArray(constraints.enum)) {
    if (!constraints.enum.includes(value)) {
      return {
        valid: false,
        error: `${fieldLabel} must be one of: ${constraints.enum.join(", ")} (got ${value})`,
      };
    }
  }

  return { valid: true };
}

/**
 * Validate required fields
 * Check if all required fields are present and not empty
 */
export function validateRequiredFields(
  requiredFields: string[],
  data: any,
  getValue: (obj: any, path: string) => any
): { valid: boolean; missingFields?: string[] } {
  const missingFields: string[] = [];

  for (const field of requiredFields) {
    const value = getValue(data, field);
    if (isEmpty(value)) {
      missingFields.push(field);
    }
  }

  if (missingFields.length > 0) {
    return { valid: false, missingFields };
  }

  return { valid: true };
}

/**
 * Flatten and validate entire object against schema
 * Recursive validation of nested objects
 */
export function validateProperties(
  properties: any,
  data: any,
  parentPath: string,
  errors: string[],
  getValue: (obj: any, path: string) => any
): void {
  if (!properties || typeof properties !== "object") return;

  for (const key of Object.keys(properties)) {
    const rules = properties[key];
    const path = parentPath ? `${parentPath}.${key}` : key;
    const value = getValue(data, path);

    // Skip empty values unless required
    if (isEmpty(value)) {
      if (rules.required) {
        errors.push(`${path} is required`);
      }
      continue;
    }

    // Type validation
    if (rules.type && !validateDataType(value, rules.type)) {
      errors.push(`${path} must be of type ${rules.type}`);
      continue;
    }

    // String constraints
    if (typeof value === "string") {
      if (rules.minLength && value.length < rules.minLength) {
        errors.push(`${path} must have minimum ${rules.minLength} characters`);
      }
      if (rules.maxLength && value.length > rules.maxLength) {
        errors.push(`${path} must have maximum ${rules.maxLength} characters`);
      }
      if (rules.pattern && !new RegExp(rules.pattern).test(value)) {
        errors.push(`${path} format is invalid`);
      }
    }

    // Number constraints
    if (typeof value === "number") {
      if (rules.minimum !== undefined && value < rules.minimum) {
        errors.push(`${path} must be >= ${rules.minimum}`);
      }
      if (rules.maximum !== undefined && value > rules.maximum) {
        errors.push(`${path} must be <= ${rules.maximum}`);
      }
    }

    // Enum validation
    if (rules.enum && !rules.enum.includes(value)) {
      errors.push(`${path} must be one of ${rules.enum.join(", ")}`);
    }

    // Recurse for nested objects
    if (rules.properties && typeof value === "object" && !Array.isArray(value)) {
      validateProperties(rules.properties, data, path, errors, getValue);
    }
  }
}

/**
 * Strict validation: no extra fields allowed
 */
export function validateNoExtraFieldsStrict(
  schemaNode: any,
  dataNode: any,
  currentPath: string,
  errors: string[]
): void {
  if (
    !schemaNode ||
    typeof dataNode !== "object" ||
    dataNode === null ||
    Array.isArray(dataNode)
  ) {
    return;
  }

  const schemaProperties = schemaNode.properties || {};
  const additionalAllowed = schemaNode.additionalProperties !== false;

  for (const key of Object.keys(dataNode)) {
    const fullPath = currentPath ? `${currentPath}.${key}` : key;

    // Check if field is in schema
    if (!schemaProperties[key]) {
      if (!additionalAllowed) {
        errors.push(`Field is not allowed: ${fullPath}`);
      }
      continue;
    }

    // Recurse for nested objects
    validateNoExtraFieldsStrict(
      schemaProperties[key],
      dataNode[key],
      fullPath,
      errors
    );
  }
}

/**
 * Format error messages for validation results
 */
export function formatValidationErrors(errors: string[]): string {
  if (errors.length === 0) return "";
  return errors.join(" | ");
}