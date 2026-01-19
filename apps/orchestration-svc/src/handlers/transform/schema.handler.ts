import { XMLParser } from 'fast-xml-parser';
import { isEmpty, validateDataType } from './utils/datatype.handler';
import { getValue } from './utils/path-utils';
import { ResponseFactory } from '@app/shared';
import { ValidationHandler } from '../validation-handler/validation.handler';
import { ValidationStage } from '../validation-handler/validation.types';

export function parseInput(input: any): any {
  if (typeof input === 'object') return input;
  if (typeof input !== 'string') return input;

  const trimmed = input.trim();

  // JSON
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try { return JSON.parse(trimmed); } catch { return input; }
  }

  // XML / SOAP
  if (trimmed.startsWith('<')) {
    const parser = new XMLParser({ ignoreAttributes: false, parseAttributeValue: true });
    try {
      const parsed = parser.parse(trimmed);
      const body =
        parsed['soap:Envelope']?.['soap:Body'] ||
        parsed['Envelope']?.['Body'] ||
        parsed['SOAP-ENV:Envelope']?.['SOAP-ENV:Body'];

      if (!body) return parsed;
      const first = Object.values(body)[0] as any;
      return first?.internalData || first;
    } catch {
      return input;
    }
  }

  return input;
}


export function validateRequiredFields(schema: any, data: any,validator: ValidationHandler) {
  const jsonSchema = schema?.jsonSchema || {};
  const required = jsonSchema.required || [];
  const properties = jsonSchema.properties || {};

  const errors: string[] = [];

  const missing = required.filter(
    (field: string) => isEmpty(getValue(data, field))
  );
 if (missing.length) {
  for (const field of missing) {
    validator.addSimple(
      ValidationStage.SCHEMA,
      'Missing required field',
      field
    );
  }
}

  validateProperties(properties, data, '', errors);

  if (errors.length) {
    return ResponseFactory.notFound(errors.join(' | '));
  }
}
function validateProperties(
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
  validator: ValidationHandler
) {
  // Only validate objects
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

    // ❌ FIELD NOT IN SCHEMA
    if (!schemaProperties[key]) {
      if (!additionalAllowed) {
        validator.addSimple(
          ValidationStage.SCHEMA,
          'Field is not allowed',
          fullPath,
          dataNode[key]
        );
      }
      continue;
    }

    // 🔁 RECURSE NESTED OBJECTS
    validateNoExtraFieldsStrict(
      schemaProperties[key],
      dataNode[key],
      fullPath,
      validator
    );
  }
}
