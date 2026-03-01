import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../src/prisma-service/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { BaseSeederService } from '@app/shared/database/seeders/base-seeder.service';

@Injectable()
export class ApiEngineSeederService extends BaseSeederService {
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
        console.error('Full Error Object:', err); 
      }
    }

    return { inserted, skipped };
  }

  
}
