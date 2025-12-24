import { Module } from '@nestjs/common';
import { PrismaService } from '../../src/prisma/prisma.service';
import { AppLoggerModule } from '@app/shared/logger';
import { OrchestrationSeederService } from './seeder.service';

@Module({
  imports:[AppLoggerModule],
  providers: [OrchestrationSeederService, PrismaService],
 
})
export class SeedModule {}
