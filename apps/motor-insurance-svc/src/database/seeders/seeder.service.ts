import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as path from 'path';
import { SEEDER_MAP } from '@app/shared';
import { readExcel } from '@app/shared/database/seeders/excel-reader.util';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import type { Logger } from 'pino';

@Injectable()
export class SeederService {
   @Inject('LOGGER') private readonly logger: Logger
  private readonly repo: RepositoryService;

  constructor(private prisma: PrismaService) {
    this.repo = new RepositoryService(prisma);
  }

  
 async run(module: string) {
  const config = SEEDER_MAP.master[module];
  if (!config) throw new Error(`No config found for ${module}`);

  const rows = readExcel(path.resolve(__dirname, '../excels', config.file));

  let inserted = 0, skipped = 0;

  for (const row of rows) {
    try {
      let success;

      if (config.handler) {
        success = await (this as any)[config.handler](row);
      } else {
        success = await this.genericInsert(config.table, row);
      }

      success ? inserted++ : skipped++;
    } catch (err) {
      this.logger.error(`Seeder error → ${module}`, err);
      skipped++;
    }
  }

  return { inserted, skipped };
}

async genericInsert(table: string, row: any): Promise<boolean> {
  // Normalize strings
  const data: any = {};
  for (const key of Object.keys(row)) {
    const val = row[key];
    data[key] = typeof val === 'string' ? val.trim() : val;
  }

  // Auto remove empty columns
  Object.keys(data).forEach((k) => {
    if (data[k] === '' || data[k] === null || data[k] === undefined) {
      delete data[k];
    }
  });

  // If row becomes empty, skip
  if (Object.keys(data).length === 0) return false;

  // Duplicate check based on entire row
  const existing = await this.repo.findFirst(table, {
    ...data,
    isDeleted: false
  });

  if (existing) return false;

  // Auto-fill metadata
  data.isActive = true;
  data.createdBy = 'system';

  await this.repo.create(table, data);
  return true;
}



  



/**
 * Create a KeyValue Category from Excel row
 */
async createKeyValueCategory(row: any): Promise<boolean> {
  try {
    const existing = await this.repo.findFirst(
      'apiEngineKeyValueCategory',
      {
        OR: [
          { categoryName: row.categoryName },
          { code: row.code }
        ],
        isDeleted: false,
      }
    );

    if (existing) {
      console.log(`SKIPPED → Already exists: ${row.categoryName} / ${row.code}`);
      return false;  // skip storing
    }
   const newCategory = await this.repo.create(
  'apiEngineKeyValueCategory',
  {
    id: row.id,
    categoryName: row.categoryName?.trim(),
    code: row.code,
    description: row.description,
    isActive: true,
    createdBy: 'system',
  }
) as { id: string };

    console.log("NEW CATEGORY CREATED:", newCategory.id);

    if (row.parentCategoryId) {
      console.log(row.parentCategoryId, "→ creating relation");

      await this.repo.create(
        'apiEngineCategoryRelation',
        {
          childCategoryId: newCategory.id,
          parentCategoryId: row.parentCategoryId,
          isActive: true,
          createdBy: 'system',
        }
      );

      console.log("RELATION STORED SUCCESSFULLY");
    }

    return true;

  } catch (error) {
    console.log("ERROR:", error);
    return false;
  }
}









}
