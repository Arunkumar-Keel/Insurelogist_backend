import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KvCategoryGeneralSeeder } from './seeders/kv-category-general.seeder';
import { KvCategoryMotorSeeder } from './seeders/kv-category-motor.seeder';
import { AppLoggerModule } from '@app/shared/logger';
import { MasterSeederService } from './seeders/seeder.service';

@Module({
  imports:[AppLoggerModule],
  providers: [MasterSeederService, PrismaService],
  // exports: [
  //   KvCategoryGeneralSeeder,
  //   KvCategoryMotorSeeder,
  // ],
})
export class SeedModule {}
