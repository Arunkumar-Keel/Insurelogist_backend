import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../src/prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { BaseSeederService } from '@app/shared/database/seeders/base-seeder.service';

@Injectable()
export class MasterSeederService extends BaseSeederService {

  constructor(prisma: PrismaService) {
    super(new RepositoryService(prisma));
  }

    async seedModule(moduleName: string, rows: any[]) {
    let inserted = 0;
    let skipped = 0;

    for (const rawRow of rows) {
      const row = this.normalizeRow(rawRow);
      try {
        const success = await this.genericInsert(moduleName, row);
        success ? inserted++ : skipped++;
      } catch (err) {
        this.logger.error(`Seeder error → ${moduleName}`, err);
        skipped++;
          this.logger.error({
        msg: `Seeder error → ${moduleName}`,
        error: {
          message: err.message,
          stack: err.stack,
          code: err.code,
          meta: err.meta,
          // For Prisma errors
          cause: err.cause,
          // For PostgreSQL errors
          detail: err.detail,
          constraint: err.constraint,
          table: err.table,
          column: err.column,
          data: row // Log the problematic data
        }
      });
     if (moduleName === 'generalState') {

    console.error(`❌ Seeder failed`);
    console.error(`Module: ${moduleName}`);
    console.error(`Row data:`, row);
    console.error(`Error message:`, err.message);
    console.error(`Prisma Code:`, err.code);
    console.error(`Prisma Meta:`, err.meta);

  }
      }
    }

    return { inserted, skipped };
  }
}
  


  








