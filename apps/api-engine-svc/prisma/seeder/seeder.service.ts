import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../src/prisma-service/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { BaseSeederService } from '@app/shared/database/seeders/base-seeder.service';
import { SEEDER_MAP } from '@app/shared';

@Injectable()
export class ApiEngineSeederService extends BaseSeederService {
  constructor(prisma: PrismaService) {
    super(new RepositoryService(prisma));
  }

  getSeederConfig() {
    return SEEDER_MAP.apiengine;
  }

  
}
