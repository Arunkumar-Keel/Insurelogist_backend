import { Inject } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import * as path from 'path';
import type { Logger } from 'pino';
import { SEEDER_MAP } from './seeder.config';
import { readFileWithoutExt } from './read-file.util';

export abstract class BaseSeederService {
  @Inject('LOGGER') protected readonly logger: Logger;
  protected readonly repo: RepositoryService;

  constructor(repo: RepositoryService) {
    this.repo = repo;
  }

  abstract getSeederConfig(): Record<string, any>;
  protected normalizeRow(row: any) {
    const newRow = { ...row };

    for (const key of Object.keys(newRow)) {
      let val = newRow[key];

      if (typeof val === 'string') {
        val = val.trim();
        newRow[key] = val;

        const looksLikeJson =
          (val.startsWith('{') && val.endsWith('}')) ||
          (val.startsWith('[') && val.endsWith(']'));

        if (looksLikeJson) {
          try {
            newRow[key] = JSON.parse(val);
          } catch {
            console.log(` JSON PARSE FAILED → field: ${key}`);
          }
        }
      }
    }

    return newRow;
  }

  
 async run(group: keyof typeof SEEDER_MAP, module: string) {
  const groupConfig = SEEDER_MAP[group];
  if (!groupConfig) {
    throw new Error(`Seeder group not found: ${group}`);
  }

  const config = groupConfig[module];
  if (!config) {
    throw new Error(`Seeder module not found: ${group}.${module}`);
  }

  
const fileBasePath = path.resolve(__dirname, '../excels', group, config.file);

this.logger.info(`Seeding → ${group}/${config.file}`);

const rows = readFileWithoutExt(fileBasePath);

  let inserted = 0;
  let skipped = 0;

  for (const rawRow of rows) {
    const row = this.normalizeRow(rawRow);

    try {
      const handlerFn = config.handler
        ? (this as any)[config.handler].bind(this)
        : (row: any) => this.genericInsert(config.table, row);

      const success = await handlerFn(row);
      success ? inserted++ : skipped++;
    } catch (err) {
      this.logger.error(` Seeder error → ${group}.${module}`, err);
      skipped++;
    }
  }

  return { inserted, skipped };
}


 
 async genericInsert(table: string, row: any): Promise<boolean> {
  const where: any = { isDeleted: false };
  const existing = await this.repo.findFirst(table, where);
  if (existing) return false;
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
