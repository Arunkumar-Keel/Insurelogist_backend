import { Module } from '@nestjs/common';
import { PrismaService } from '../../src/prisma-service/prisma.service';
import { AppLoggerModule } from '@app/shared/logger';
import { InsurelogistSeederService } from './seeder.service';

@Module({
  imports:[AppLoggerModule],
  providers: [InsurelogistSeederService, PrismaService],
 
})
export class SeedModule {}
