import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KvCategoryGeneralSeeder } from './seeders/kv-category-general.seeder';
import { KvCategoryMotorSeeder } from './seeders/kv-category-motor.seeder';

@Module({
  providers: [
    PrismaService,
    KvCategoryGeneralSeeder,
    KvCategoryMotorSeeder,
  ],
  exports: [
    KvCategoryGeneralSeeder,
    KvCategoryMotorSeeder,
  ],
})
export class SeedModule {}
