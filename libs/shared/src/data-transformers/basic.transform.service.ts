import { Injectable } from '@nestjs/common';

@Injectable()
export class BasicTransformService {
  
  toUpperCase(value: string): string {
    return value?.toUpperCase() || '';
  }

  toLowerCase(value: string): string {
    return value?.toLowerCase() || '';
  }

  trim(value: string): string {
    return value?.trim() || '';
  }

  capitalize(value: string): string {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  }

  camelCase(value: string): string {
    if (!value) return '';
    return value
      .toLowerCase()
      .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase());
  }

  snakeCase(value: string): string {
    if (!value) return '';
    return value
      .replace(/([A-Z])/g, '_$1')
      .toLowerCase()
      .replace(/^_/, '')
      .replace(/[^a-zA-Z0-9]+/g, '_');
  }

  kebabCase(value: string): string {
    if (!value) return '';
    return value
      .replace(/([A-Z])/g, '-$1')
      .toLowerCase()
      .replace(/^-/, '')
      .replace(/[^a-zA-Z0-9]+/g, '-');
  }

  removeSpaces(value: string): string {
    return value?.replace(/\s+/g, '') || '';
  }

  maskString(value: string, visibleChars: number = 4, maskChar: string = '*'): string {
    if (!value) return '';
    if (value.length <= visibleChars) return value;
    const visiblePart = value.slice(-visibleChars);
    const maskedPart = maskChar.repeat(value.length - visibleChars);
    return maskedPart + visiblePart;
  }

  substring(value: string, start: number, end?: number): string {
    if (!value) return '';
    return value.substring(start, end);
  }

  replace(value: string, searchValue: string | RegExp, replaceValue: string): string {
    if (!value) return '';
    return value.replace(searchValue, replaceValue);
  }

  // Number Transformations

  toNumber(value: any): number {
    const num = Number(value);
    return isNaN(num) ? 0 : num;
  }

  toFloat(value: any, decimals?: number): number {
    const num = parseFloat(value);
    if (isNaN(num)) return 0;
    return decimals !== undefined ? parseFloat(num.toFixed(decimals)) : num;
  }

  toInt(value: any): number {
    const num = parseInt(value, 10);
    return isNaN(num) ? 0 : num;
  }

  round(value: number, decimals: number = 0): number {
    const multiplier = Math.pow(10, decimals);
    return Math.round(value * multiplier) / multiplier;
  }

  floor(value: number): number {
    return Math.floor(value);
  }

  ceil(value: number): number {
    return Math.ceil(value);
  }

  percentageToDecimal(value: number): number {
    return value / 100;
  }

  decimalToPercentage(value: number): number {
    return value * 100;
  }

  // Boolean Transformations

  toBoolean(value: any): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      const lower = value.toLowerCase().trim();
      return lower === 'true' || lower === '1' || lower === 'yes';
    }
    return Boolean(value);
  }

  booleanToYesNo(value: boolean): string {
    return value ? 'Yes' : 'No';
  }

  yesNoToBoolean(value: string): boolean {
    return value?.toLowerCase().trim() === 'yes';
  }
}