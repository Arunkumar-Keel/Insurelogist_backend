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
            console.log(`JSON PARSE FAILED → field: ${key}`);
          }
        }
      }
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
 
    const where: any = { 
      isDeleted: false,
    };
    
     if (row.id) {
      where.id = row.id;
    }
   
    const existing = Object.keys(where).length > 1 ? 
      await this.repo.findFirst(table, where) : null;
    
    if (existing) {
      // console.log(`Skipping existing record in ${table}:`, where);
      return false;
    }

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