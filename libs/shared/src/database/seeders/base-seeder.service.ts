import { Inject } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { readExcel } from '@app/shared/database/seeders/excel-reader.util';
import * as path from 'path';
import type { Logger } from 'pino';

export abstract class BaseSeederService {
  @Inject('LOGGER') protected readonly logger: Logger;
  protected readonly repo: RepositoryService;

  constructor(repo: RepositoryService) {
    this.repo = repo;
  }

  /** Must be implemented by child class */
  abstract getSeederConfig(): Record<string, any>;

  /**
   * Universal Seeder Runner
   */
  protected normalizeRow(row: any) {
    const newRow = { ...row };

    for (const key of Object.keys(newRow)) {
      let val = newRow[key];

      // Trim string values
      if (typeof val === 'string') {
        val = val.trim();
        newRow[key] = val;

        // Detect possible JSON strings
        const looksLikeJson =
          (val.startsWith('{') && val.endsWith('}')) ||
          (val.startsWith('[') && val.endsWith(']'));

        if (looksLikeJson) {
          try {
            newRow[key] = JSON.parse(val);
          } catch {
            console.log(`⚠ JSON PARSE FAILED → field: ${key}`);
          }
        }
      }
    }

    return newRow;
  }

  /**
   * ----------------------------
   *      Seeder Runner
   * ----------------------------
   */
  async run(module: string) {
    const configMap = this.getSeederConfig();
    const config = configMap[module];

    if (!config) throw new Error(`No config found for ${module}`);

    const rows = readExcel(path.resolve(__dirname, '../excels', config.file));

    let inserted = 0,
      skipped = 0;

    for (const rawRow of rows) {
      const row = this.normalizeRow(rawRow);

      try {
        const handlerFn = config.handler
          ? (this as any)[config.handler].bind(this)
          : (row: any) => this.genericInsert(config.table, row);

        const success = await handlerFn(row);
        success ? inserted++ : skipped++;
      } catch (err) {
        this.logger.error(`Seeder error → ${module}`, err);
        skipped++;
      }
    }

    return { inserted, skipped };
  }

  /**
   * ----------------------------
   *   Generic Insert (Fallback)
   * ----------------------------
   */
 async genericInsert(table: string, row: any): Promise<boolean> {
  const UNIQUE_MAP = {
    fieldDictionary: ['name'],
    apiEngineKeyValueStore: ['categoryId', 'keyName'],
    apiEngineKeyValueCategory: ['categoryName'], 
    fieldMapping: ['fieldId', 'iRegistryId', 'apiCategoryId', 'externalFieldPath'],
  };

  // Pick table-specific unique fields
  const uniqueFields = UNIQUE_MAP[table] || ['id'];

  const where: any = { isDeleted: false };

  for (const f of uniqueFields) {
    if (row[f] !== undefined) {
      where[f] = row[f];
    }
  }

  // Check if exists
  const existing = await this.repo.findFirst(table, where);
  if (existing) return false;

  // Prepare insert object
  const data: any = {};

  for (const key of Object.keys(row)) {
    const val = row[key];
    data[key] = typeof val === 'string' ? val.trim() : val;
  }

  Object.keys(data).forEach((k) => {
    if (data[k] == null || data[k] === '') delete data[k];
  });

  data.isActive = true;
  data.createdBy = 'system';

  await this.repo.create(table, data);

  return true;
}


}
