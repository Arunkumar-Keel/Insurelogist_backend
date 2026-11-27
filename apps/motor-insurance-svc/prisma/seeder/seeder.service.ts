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
    const normalizedRows = rows.map((rawRow) => {
      const row = this.normalizeRow(rawRow);
      if (moduleName === 'insurerVariant' && (row.name === null || row.name === undefined)) {
        row.name = '';
      }
      return row;
    });
    return this.seedModuleBatch(moduleName, normalizedRows);
  }
}











