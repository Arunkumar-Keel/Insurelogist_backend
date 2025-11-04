import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KvCategoryInsurerSeeder } from './seeders/insurer-kv-category.seeder';

@Module({
  providers: [
    PrismaService,
    KvCategoryInsurerSeeder,
  ],
  exports: [
    KvCategoryInsurerSeeder,
  ],
})
export class SeedModule {}
