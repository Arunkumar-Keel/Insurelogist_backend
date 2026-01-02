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

protected normalizeRow(row: any) {
  const newRow: any = { ...row };

  for (const key of Object.keys(newRow)) {
    let val = newRow[key];

    // null / undefined
    if (val === null || val === undefined) {
      newRow[key] = null;
      continue;
    }

    // only process strings
    if (typeof val !== 'string') {
      newRow[key] = val;
      continue;
    }

    val = val.trim();

    // empty string -> null
    if (val === '') {
      newRow[key] = null;
      continue;
    }

    // remove wrapping quotes ( "..." or '...' )
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1).trim();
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

    // 🔥 NUMBER FIRST (CRITICAL)
    // prevents 15000 -> year 15000 date bug
    if (/^-?\d+(\.\d+)?$/.test(val)) {
      newRow[key] = Number(val);
      continue;
    }

    // dd-mm-yyyy or dd-mm-yyyy HH:mm[:ss]
    const dateTimeRegex =
      /^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?$/;

    const match = val.match(dateTimeRegex);
    if (match) {
      const [, dd, mm, yyyy, hh = '0', min = '0', ss = '0'] = match;

      const date = new Date(
        Number(yyyy),
        Number(mm) - 1,
        Number(dd),
        Number(hh),
        Number(min),
        Number(ss)
      );

      if (!isNaN(date.getTime())) {
        newRow[key] = date;
        continue;
      }
    }

    // ISO date (ONLY if clearly a date)
    if (val.includes('T') || val.includes('-')) {
      const iso = new Date(val);
      if (!isNaN(iso.getTime())) {
        newRow[key] = iso;
        continue;
      }
    }

    // JSON object / array
    if (
      (val.startsWith('{') && val.endsWith('}')) ||
      (val.startsWith('[') && val.endsWith(']'))
    ) {
      try {
        newRow[key] = JSON.parse(val);
        continue;
      } catch {
        // fall through
      }
    }

    // default: cleaned string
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