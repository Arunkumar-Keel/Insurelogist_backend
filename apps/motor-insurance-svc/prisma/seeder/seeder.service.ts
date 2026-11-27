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
      if (moduleName === 'insurerSubProductVariant' && row.variantCode !== null && row.variantCode !== undefined) {
        row.variantCode = String(row.variantCode);
      }
      if (typeof row.createdAt === 'string' && isNaN(Date.parse(row.createdAt))) {
        row.createdAt = new Date();
      }
      if (typeof row.updatedAt === 'string' && isNaN(Date.parse(row.updatedAt))) {
        row.updatedAt = new Date();
      }
      return row;
    });
    return this.seedModuleBatch(moduleName, normalizedRows);
  }
}











