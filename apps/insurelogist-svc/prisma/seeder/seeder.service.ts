import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../src/prisma-service/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { BaseSeederService } from '@app/shared/database/seeders/base-seeder.service';

@Injectable()
export class InsurelogistSeederService extends BaseSeederService {

  constructor(prisma: PrismaService) {
    super(new RepositoryService(prisma));
  }

  async seedModule(moduleName: string, rows: any[]) {
    return this.seedModuleBatch(moduleName, rows);
  }
}












