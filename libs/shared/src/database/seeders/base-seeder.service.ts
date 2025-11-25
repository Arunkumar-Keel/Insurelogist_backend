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
  async run(module: string) {
    const configMap = this.getSeederConfig();
    const config = configMap[module];

    if (!config) throw new Error(`No config found for ${module}`);

    const rows = readExcel(path.resolve(__dirname, '../excels', config.file));

    let inserted = 0,
      skipped = 0;

    for (const row of rows) {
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
   * Common Generic Insert
   */
  async genericInsert(table: string, row: any): Promise<boolean> {
    const data: any = {};

    // Normalize strings
    for (const key of Object.keys(row)) {
      const val = row[key];
      data[key] = typeof val === 'string' ? val.trim() : val;
    }

    // Remove empty fields
    Object.keys(data).forEach((k) => {
      if (data[k] == null || data[k] === '') delete data[k];
    });

    if (Object.keys(data).length === 0) return false;

    const existing = await this.repo.findFirst(table, {
      ...data,
      isDeleted: false,
    });

    if (existing) return false;

    data.isActive = true;
    data.createdBy = 'system';

    await this.repo.create(table, data);
    return true;
  }
}
