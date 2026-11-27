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
    let firstErrorLogged = false;

    for (const rawRow of rows) {
      const row = this.normalizeRow(rawRow);
      if (moduleName === 'insurerVariant' && (row.name === null || row.name === undefined)) {
        row.name = '';
      }

      try {
        const success = await this.genericInsert(moduleName, row);
        success ? inserted++ : skipped++;
      } catch (err: any) {
        if (!firstErrorLogged) {
          console.error(`Seeder error for ${moduleName}:`, err?.message || err);
          firstErrorLogged = true;
        }
        skipped++;
      }
    }

    return { inserted, skipped };
  }
}











