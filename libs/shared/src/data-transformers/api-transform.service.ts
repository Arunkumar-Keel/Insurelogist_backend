import { Injectable } from '@nestjs/common';

@Injectable()
export class ApiTransformService {
  // Header Transformations
  normalizeHeaders(headers: Record<string, any>): Record<string, string> {
    const normalized: Record<string, string> = {};
    Object.entries(headers).forEach(([key, value]) => {
      normalized[key.toLowerCase()] = String(value);
    });
    return normalized;
  } 

  addHeader(
    headers: Record<string, string>,
    key: string,
    value: string,
  ): Record<string, string> {
    return { ...headers, [key]: value };
  }

  removeHeader(
    headers: Record<string, string>,
    key: string,
  ): Record<string, string> {
    const { [key]: _, ...rest } = headers;
    return rest;
  }

  convertAuthSchema(
    token: string,
    fromSchema: 'Bearer' | 'Basic' | 'Token',
    toSchema: 'Bearer' | 'Basic' | 'Token',
  ): string {
    const cleanToken = token.replace(/^(Bearer|Basic|Token)\s+/i, '');
    return `${toSchema} ${cleanToken}`;
  }

  // Query Parameter Transformations
  encodeQueryParams(params: Record<string, any>): string {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    return searchParams.toString();
  }

  camelToSnakeParams(params: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {};
    Object.entries(params).forEach(([key, value]) => {
      const snakeKey = this.camelToSnake(key);
      result[snakeKey] = value;
    });
    return result;
  }

  snakeToCamelParams(params: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {};
    Object.entries(params).forEach(([key, value]) => {
      const camelKey = this.snakeToCamel(key);
      result[camelKey] = value;
    });
    return result;
  }

  cleanEmptyParams(params: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        result[key] = value;
      }
    });
    return result;
  }

  // Case Conversion
  camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
  }

  snakeToCamel(str: string): string {
    return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  // Data Mapping
  convertEnums<T extends Record<string, any>>(
    value: string,
    enumMap: T,
  ): T[keyof T] | null {
    return enumMap[value] || null;
  }

  mapThirdPartyKeys<T extends Record<string, any>>(
    data: any,
    keyMap: Record<string, string>,
  ): T {
    const result: any = {};
    Object.entries(data).forEach(([key, value]) => {
      const mappedKey = keyMap[key] || key;
      result[mappedKey] = value;
    });
    return result;
  }

  mapValues<T>(
    data: Record<string, any>,
    mapper: (value: any, key: string) => any,
  ): Record<string, T> {
    const result: Record<string, T> = {};
    Object.entries(data).forEach(([key, value]) => {
      result[key] = mapper(value, key);
    });
    return result;
  }

  // Field Operations
  dropInternalFields<T extends Record<string, any>>(
    data: T,
    internalPrefixes: string[] = ['_', '__'],
  ): Partial<T> {
    const result: any = {};
    Object.entries(data).forEach(([key, value]) => {
      const isInternal = internalPrefixes.some((prefix) =>
        key.startsWith(prefix),
      );
      if (!isInternal) {
        result[key] = value;
      }
    });
    return result;
  }

  maskSensitiveFields<T extends Record<string, any>>(
    data: T,
    sensitiveFields: string[],
    maskChar: string = '*',
  ): T {
    const result: any = { ...data };
    sensitiveFields.forEach((field) => {
      if (result[field]) {
        const value = String(result[field]);
        result[field] = maskChar.repeat(value.length);
      }
    });
    return result;
  }

  replaceEmptyWithNull<T extends Record<string, any>>(data: T): T {
    const result: any = {};
    Object.entries(data).forEach(([key, value]) => {
      if (value === '' || value === undefined) {
        result[key] = null;
      } else {
        result[key] = value;
      }
    });
    return result;
  }

  // Deep transformation for nested objects
  deepTransformKeys(
    data: any,
    transform: (key: string) => string,
  ): any {
    if (Array.isArray(data)) {
      return data.map((item) => this.deepTransformKeys(item, transform));
    }
    
    if (data !== null && typeof data === 'object') {
      const result: any = {};
      Object.entries(data).forEach(([key, value]) => {
        const transformedKey = transform(key);
        result[transformedKey] = this.deepTransformKeys(value, transform);
      });
      return result;
    }
    
    return data;
  }
}