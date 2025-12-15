import { XMLParser } from 'fast-xml-parser';
import { isEmpty } from './datatype.handler';
import { getValue } from './path-utils';
import { ResponseFactory } from '@app/shared';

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

export function validateRequiredFields(schema: any, data: any) {
  const required = schema?.jsonSchema?.required || [];
  const missing = required.filter(field => isEmpty(getValue(data, field)));
  if (missing.length) return ResponseFactory.notFound(`Missing required fields: ${missing.join(', ')}`);
}
