import { Module } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { AppLoggerModule } from '@app/shared/logger';
import { MasterSeederService } from './seeder/seeder.service';

@Module({
  imports:[AppLoggerModule],
  providers: [MasterSeederService, PrismaService],
 
})
export class SeedModule {}
