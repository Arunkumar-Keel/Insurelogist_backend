import { Injectable } from '@nestjs/common';

@Injectable()
export class ObjectTransformService {
  pick<T extends object, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> {
    const result = {} as Pick<T, K>;
    keys.forEach((key) => {
      if (key in obj) {
        result[key] = obj[key];
      }
    });
    return result;
  }

  omit<T extends object, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> {
    const result = { ...obj };
    keys.forEach((key) => {
      delete result[key];
    });
    return result;
  }

  renameKey<T extends object>(
    obj: T,
    oldKey: string,
    newKey: string,
  ): T {
    const result = { ...obj } as any;
    if (oldKey in result) {
      result[newKey] = result[oldKey];
      delete result[oldKey];
    }
    return result;
  }

  mapKeys<T extends object>(
    obj: T,
    mapper: (key: string, value: any) => string,
  ): any {
    const result: any = {};
    Object.entries(obj).forEach(([key, value]) => {
      const newKey = mapper(key, value);
      result[newKey] = value;
    });
    return result;
  }

  filterNull<T extends object>(obj: T): Partial<T> {
    const result: any = {};
    Object.entries(obj).forEach(([key, value]) => {
      if (value !== null) {
        result[key] = value;
      }
    });
    return result;
  }

  removeUndefined<T extends object>(obj: T): Partial<T> {
    const result: any = {};
    Object.entries(obj).forEach(([key, value]) => {
      if (value !== undefined) {
        result[key] = value;
      }
    });
    return result;
  }

  flattenObject(obj: any, prefix: string = ''): Record<string, any> {
    const result: Record<string, any> = {};

    Object.keys(obj).forEach((key) => {
      const newKey = prefix ? `${prefix}.${key}` : key;
      if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
        Object.assign(result, this.flattenObject(obj[key], newKey));
      } else {
        result[newKey] = obj[key];
      }
    });

    return result;
  }

  unflattenObject(obj: Record<string, any>): any {
    const result: any = {};

    Object.keys(obj).forEach((key) => {
      const keys = key.split('.');
      keys.reduce((acc, k, index) => {
        if (index === keys.length - 1) {
          acc[k] = obj[key];
        } else {
          acc[k] = acc[k] || {};
        }
        return acc[k];
      }, result);
    });

    return result;
  }

  sortByKey<T extends object>(obj: T): T {
    const sortedKeys = Object.keys(obj).sort();
    const result: any = {};
    sortedKeys.forEach((key) => {
      result[key] = (obj as any)[key];
    });
    return result;
  }

  sortByValue<T extends Record<string, number>>(
    obj: T,
    order: 'asc' | 'desc' = 'asc',
  ): T {
    const entries = Object.entries(obj);
    entries.sort(([, a], [, b]) => {
      return order === 'asc' ? a - b : b - a;
    });
    return Object.fromEntries(entries) as T;
  }
}