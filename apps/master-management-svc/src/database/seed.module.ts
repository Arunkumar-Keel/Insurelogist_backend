import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KvCategoryGeneralSeeder } from './seeders/kv-category-general.seeder';
import { KvCategoryMotorSeeder } from './seeders/kv-category-motor.seeder';
import { SeederService } from './seeders/seeder.service';
import { AppLoggerModule } from '@app/shared/logger';

@Module({
  imports:[AppLoggerModule],
  providers: [SeederService, PrismaService],
  // exports: [
  //   KvCategoryGeneralSeeder,
  //   KvCategoryMotorSeeder,
  // ],
})
export class SeedModule {}
