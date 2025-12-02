import { Injectable } from '@nestjs/common';

export interface PaginationResult<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

@Injectable()
export class ArrayTransformService {
  map<T, U>(array: T[], callback: (item: T, index: number) => U): U[] {
    return array.map(callback);
  }

  filter<T>(array: T[], predicate: (item: T, index: number) => boolean): T[] {
    return array.filter(predicate);
  }

  reduce<T, U>(
    array: T[],
    callback: (accumulator: U, item: T, index: number) => U,
    initialValue: U,
  ): U {
    return array.reduce(callback, initialValue);
  }

  sort<T>(
    array: T[],
    compareFn?: (a: T, b: T) => number,
  ): T[] {
    return [...array].sort(compareFn);
  }

  unique<T>(array: T[]): T[] {
    return [...new Set(array)];
  }

  uniqueBy<T>(array: T[], key: keyof T): T[] {
    const seen = new Set();
    return array.filter((item) => {
      const value = item[key];
      if (seen.has(value)) {
        return false;
      }
      seen.add(value);
      return true;
    });
  }

  chunk<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

groupBy<T extends Record<string, any>>(
  array: T[],
  key: keyof T | string
): Record<string, T[]> {
  return array.reduce((groups, item) => {
    const groupKey = String(item[key as keyof T]);
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(item);
    return groups;
  }, {} as Record<string, T[]>);
}


  paginate<T>(
    array: T[],
    page: number = 1,
    pageSize: number = 10,
  ): PaginationResult<T> {
    const total = array.length;
    const totalPages = Math.ceil(total / pageSize);
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const data = array.slice(start, end);

    return {
      data,
      page,
      pageSize,
      total,
      totalPages,
    };
  }

  mergeArrays<T>(...arrays: T[][]): T[] {
    return arrays.flat();
  }

  difference<T>(array1: T[], array2: T[]): T[] {
    return array1.filter((item) => !array2.includes(item));
  }

  intersection<T>(array1: T[], array2: T[]): T[] {
    return array1.filter((item) => array2.includes(item));
  }

  union<T>(...arrays: T[][]): T[] {
    return this.unique(this.mergeArrays(...arrays));
  }

  sortBy<T>(array: T[], key: keyof T, order: 'asc' | 'desc' = 'asc'): T[] {
    return [...array].sort((a, b) => {
      const aVal = a[key];
      const bVal = b[key];
      
      if (aVal < bVal) return order === 'asc' ? -1 : 1;
      if (aVal > bVal) return order === 'asc' ? 1 : -1;
      return 0;
    });
  }

  pluck<T, K extends keyof T>(array: T[], key: K): T[K][] {
    return array.map((item) => item[key]);
  }
}