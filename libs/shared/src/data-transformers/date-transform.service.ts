import { Injectable } from '@nestjs/common';

@Injectable()
export class DateTransformService {
  toISODate(date: Date | string | number): string {
    return new Date(date).toISOString();
  }

  toUnixTimestamp(date: Date | string): number {
    return Math.floor(new Date(date).getTime() / 1000);
  }

  formatDate(date: Date | string, format: string = 'YYYY-MM-DD'): string {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');

    return format
      .replace('YYYY', String(year))
      .replace('MM', month)
      .replace('DD', day)
      .replace('HH', hours)
      .replace('mm', minutes)
      .replace('ss', seconds);
  }

  parseDate(dateString: string, format?: string): Date {
    // Simple parsing - for complex formats, consider using date-fns or dayjs
    return new Date(dateString);
  }

  addDays(date: Date | string, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  subtractDays(date: Date | string, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() - days);
    return result;
  }

convertTimeZone(date: Date | string, from: string, to: string): string {
  const utcDate = new Date(new Date(date).toLocaleString('en-US', { timeZone: from }));
  return utcDate.toLocaleString('en-US', { timeZone: to });
}

  dateToDDMMYYYY(date: Date | string, separator: string = '/'): string {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}${separator}${month}${separator}${year}`;
  }

  dateToYYYYMMDD(date: Date | string, separator: string = '-'): string {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}${separator}${month}${separator}${day}`;
  }

  dateToHumanReadable(date: Date | string): string {
    const d = new Date(date);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    };
    return d.toLocaleDateString('en-US', options);
  }
}