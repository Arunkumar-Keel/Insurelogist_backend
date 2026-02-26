import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../src/prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { BaseSeederService } from '@app/shared/database/seeders/base-seeder.service';

@Injectable()
export class MotorInsuranceSeederService extends BaseSeederService {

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
      console.error(`[${moduleName}] Failed to insert:`, {
        error: err.message,
        row: row // This will show you which row is causing the issue
      }); 
        // this.logger.error(`Seeder error → ${moduleName}`, err);
        skipped++;
      }
    }

    return { inserted, skipped };
  }
}
  


  








