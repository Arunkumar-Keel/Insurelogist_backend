import { XMLParser } from 'fast-xml-parser';
import { isEmpty, validateDataType } from './utils/datatype.handler';
import { getValue } from './utils/path-utils';
import { ResponseFactory } from '@app/shared';

export function parseInput(input: any): any {
  if (typeof input === "object") return input;
  if (typeof input !== "string") return input;

  const trimmed = input.trim();

  // JSON input
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return input;
    }
  }

  // XML / SOAP input
  if (trimmed.startsWith("<")) {
    const parser = new XMLParser({ ignoreAttributes: false, parseAttributeValue: true });
    try {
      const parsed = parser.parse(trimmed);
      const body =
        parsed["soapenv:Envelope"]?.["soapenv:Body"] ||
        parsed["Envelope"]?.["Body"] ||
        parsed["SOAP-ENV:Envelope"]?.["SOAP-ENV:Body"];

      if (!body) return parsed;

      const firstKey = Object.keys(body)[0];
      let internalData = body[firstKey];

      // If there's a <tem:XML> inside, extract CDATA and parse again
      if (internalData?.["tem:XML"]) {
        const cdataXml = internalData["tem:XML"];
        // Parse inner XML
        const innerParser = new XMLParser({ ignoreAttributes: false, parseAttributeValue: true });
        internalData = innerParser.parse(cdataXml)?.Root || innerParser.parse(cdataXml);
      }

      return internalData;
    } catch (err) {
      console.error("Error parsing SOAP:", err);
      return input;
    }
  }

  return input;
}



export function validateRequiredFields(schema: any, data: any) {
  const jsonSchema = schema?.jsonSchema || {};
  const required = jsonSchema.required || [];
  const properties = jsonSchema.properties || {};
  const errors: string[] = [];

  const missing = required.filter(
    (field: string) => isEmpty(getValue(data, field))
  );
 if (missing.length) {
    errors.push(`Missing required fields: ${missing.join(', ')}`);
}

  validateProperties(properties, data, '', errors);

  if (errors.length) {
    return ResponseFactory.notFound(errors.join(' | '));
  }
}
export function validateProperties(
  properties: any,
  data: any,
  parentPath: string,
  errors: string[],
) {
  if (!properties) return;

  for (const key of Object.keys(properties)) {
    const rules = properties[key];
    const path = parentPath ? `${parentPath}.${key}` : key;
    const value = getValue(data, path);

    if (isEmpty(value)) continue;

    if (rules.type && !validateDataType(value, rules.type)) {
      errors.push(`${path} must be of type ${rules.type}`);
      continue;
    }

    if (typeof value === 'string') {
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

    if (typeof value === 'number') {
      if (rules.minimum !== undefined && value < rules.minimum) {
        errors.push(`${path} must be >= ${rules.minimum}`);
      }
      if (rules.maximum !== undefined && value > rules.maximum) {
        errors.push(`${path} must be <= ${rules.maximum}`);
      }
    }

    if (rules.enum && !rules.enum.includes(value)) {
      errors.push(`${path} must be one of ${rules.enum.join(', ')}`);
    }

    if (rules.properties && typeof value === 'object' && !Array.isArray(value)) {
      validateProperties(rules.properties, data, path, errors);
    }
  }
}
export function validateNoExtraFieldsStrict(
  schemaNode: any,
  dataNode: any,
  currentPath: string,
  errors: string[]
) {
  if (
    !schemaNode ||
    typeof dataNode !== 'object' ||
    dataNode === null ||
    Array.isArray(dataNode)
  ) {
    return;
  }

  const schemaProperties = schemaNode.properties || {};
  const additionalAllowed = schemaNode.additionalProperties !== false;

  for (const key of Object.keys(dataNode)) {
    const fullPath = currentPath ? `${currentPath}.${key}` : key;

    if (!schemaProperties[key]) {
      if (!additionalAllowed) {
        errors.push(`Field is not allowed: ${fullPath}`);
      }
      continue;
    }

    validateNoExtraFieldsStrict(
      schemaProperties[key],
      dataNode[key],
      fullPath,
      errors
    );
  }
}


