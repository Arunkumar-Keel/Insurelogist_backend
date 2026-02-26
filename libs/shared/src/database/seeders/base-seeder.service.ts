import { Inject } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import * as path from 'path';
import type { Logger } from 'pino';
import * as fs from 'fs';
import { readFileWithoutExt } from './read-file.util';

export abstract class BaseSeederService {
  @Inject('LOGGER') protected readonly logger: Logger;
  protected readonly repo: RepositoryService;

  constructor(repo: RepositoryService) {
    this.repo = repo;
  }

  getSeederConfig?(): Record<string, any>;

  private readonly STRING_ONLY_FIELDS = new Set([
  'version',
  'scheduleExpression',
  'cron',
  'cronExpression',
]);

protected normalizeRow(row: any) {
  
  const newRow: any = { ...row };
  for (const key of Object.keys(newRow)) {
    let val = newRow[key];

    // null / undefined
    if (val === null || val === undefined) {
      newRow[key] = null;
      continue;
    }

    // non-string (already parsed by csv/xlsx)
    if (typeof val !== 'string') {
      newRow[key] = val;
      continue;
    }

    // trim
    val = val.trim();

    // remove wrapping quotes FIRST ✅
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1).trim();
    }

    // empty string → null
    if (val === '') {
      newRow[key] = null;
      continue;
    }

    const lower = val.toLowerCase();

    // boolean
    if (lower === 'true') {
      newRow[key] = true;
      continue;
    }
    if (lower === 'false') {
      newRow[key] = false;
      continue;
    }

    // version must stay string
    if (this.STRING_ONLY_FIELDS.has(key)) {
      newRow[key] = val;
      continue;
    }

    // number (pure integer)
    if (/^-?\d+$/.test(val)) {
      newRow[key] = Number(val);
      continue;
    }

    // ✅ yyyy-mm-dd HH:mm:ss(.SSS)
    const sqlDateRegex =
      /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?$/;

    const sqlMatch = val.match(sqlDateRegex);
    if (sqlMatch) {
      const [, yyyy, mm, dd, hh, min, ss, ms = '0'] = sqlMatch;
      const date = new Date(
        Number(yyyy),
        Number(mm) - 1,
        Number(dd),
        Number(hh),
        Number(min),
        Number(ss),
        Number(ms)
      );
      if (!isNaN(date.getTime())) {
        newRow[key] = date;
        continue;
      }
    }

    // ISO date
    const iso = new Date(val);
    if (!isNaN(iso.getTime())) {
      newRow[key] = iso;
      continue;
    }

    // JSON
    if (
      (val.startsWith('{') && val.endsWith('}')) ||
      (val.startsWith('[') && val.endsWith(']'))
    ) {
      try {
        newRow[key] = JSON.parse(val);
        continue;
      } catch {}
    }

    newRow[key] = val;
  }

  return newRow;
}







  async run(group: string, module: string) {
    const baseDir = path.join(process.cwd(), "seeders", group);

    const xlsxPath = path.join(baseDir, `${module}.xlsx`);
    const csvPath = path.join(baseDir, `${module}.csv`);

    let filePath: string;
    if (fs.existsSync(xlsxPath)) {
      filePath = xlsxPath;
    } else if (fs.existsSync(csvPath)) {
      filePath = csvPath;
    } else {
      throw new Error(`Seeder file not found: ${group}/${module} (.xlsx or .csv)`);
    }

    this.logger.info(`Seeding → ${path.basename(filePath)}`);
    const rows = readFileWithoutExt(filePath);

    let inserted = 0;
    let skipped = 0;

    for (const rawRow of rows) {
      const row = this.normalizeRow(rawRow);
      try {
        const success = await this.genericInsert(module, row);
        success ? inserted++ : skipped++;
      } catch (err) {
        this.logger.error(`Seeder error → ${group}.${module}`, err);
        skipped++;
      }
    }

    return { inserted, skipped };
  }

  async genericInsert(table: string, row: any): Promise<boolean> {

  const data = this.normalizeRow(row);


  const where: any = { isDeleted: false };

  if (data.id) {
    where.id = data.id;
  }

  const existing =
  Object.keys(where).length > 1  
    ? await this.repo.findFirst(table, where)
    : null;

  if (existing) {
    return false;
  }

  // defaults
  data.isActive ??= true;
  data.isDeleted ??= false;
  data.createdBy ??= 'system';

  await this.repo.create(table, data);
  return true;
}

}