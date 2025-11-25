import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { ApiEngineSeederService } from './seeder/seeder.service';
import { AppLoggerModule } from '@app/shared/logger';

@Module({
  imports:[AppLoggerModule],
  
  providers: [
    PrismaService,
    ApiEngineSeederService
  ],
  
})
export class SeedModule {}
