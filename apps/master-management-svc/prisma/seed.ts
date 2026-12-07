import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seeder/seed.module';
import { MasterSeederService } from './seeder/seeder.service';
import { readFileWithoutExt } from '@app/shared/database/seeders/read-file.util';
import { PrismaClient } from '@prisma/client-master';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Ensures the pg_trgm extension exists in the current database.
 * Runs CREATE EXTENSION IF NOT EXISTS so it is safe to call on every seed/migrate.
 * Logs the current state via pg_extension for visibility.
 */
async function ensurePgTrgmExtension(prisma: PrismaClient): Promise<void> {
  // Check if extension already exists
  const existing = await prisma.$queryRaw<{ extname: string }[]>`
    SELECT extname FROM pg_extension WHERE extname = 'pg_trgm'
  `;

  if (existing.length > 0) {
    console.log('✔  pg_trgm extension already exists — skipping creation.');
  } else {
    console.log('⚙  pg_trgm extension not found — creating...');
    await prisma.$executeRaw`CREATE EXTENSION IF NOT EXISTS pg_trgm`;
    console.log('✔  pg_trgm extension created successfully.');
  }
}

async function main() {
  const app = await NestFactory.createApplicationContext(SeedModule);
  const seeder = app.get(MasterSeederService);

  // Run extension check before seeding
  const prisma = new PrismaClient();
  await prisma.$connect();
  await ensurePgTrgmExtension(prisma);
  await prisma.$disconnect();

  const modules = [
    'generalCountry', 'generalState', 'generalDistrict', 'generalCity',
    'generalPincode', 'generalAddress', 'generalEntityType', 'generalAddressMapping', 'generalBank', 'generalBankBranch', 'generalKeyValueCategory', 'generalCategoryRelation', 'generalFinancerList',
    'generalInsurer', 'generalContact', 'generalKeyValueStore', 'generalAddon', 'generalCoverage',
    'generalDiscount', 'generalProductCoverageMap', 'generalProductAddonMap', 'generalProductDiscountMap', 'motorBodyType', 'motorBodyStyle', 'motorMake',
    'motorModel', 'motorCategoryRelation', 'motorKeyValueCategory', 'motorKeyValueStore', 'motorVariant',
    'motorRto', 'healthKeyValueCategory', 'healthKeyValueStore', 'generalFeatureCategory', 'generalFeatureMaster',
    'generalMedicalQuestion', 'generalQuestionOption', 'generalMedicalQuestionMap'
  ];

  const excelDir = path.join(__dirname, "..", "..", "..", "seeders", "master-management");

  if (fs.existsSync(excelDir)) {
    const files = fs.readdirSync(excelDir);
  }

  for (const moduleName of modules) {
    try {
      console.log(`\nRunning seeder for ${moduleName}...`);

      const filePath = path.join(excelDir, moduleName);
      const rows = readFileWithoutExt(filePath);

      const tableName = moduleName === 'generalFinancierList' ? 'generalFinancerList' : moduleName;
      const result = await seeder.seedModule(tableName, rows);
      console.log(`${moduleName} → inserted: ${result.inserted}, skipped: ${result.skipped}\n`);
    } catch (err) {
      console.error(`Failed to seed module: ${moduleName}`, err.message);
    }
  }

  await app.close();
}

main().catch((e) => {
  console.error('Prisma seed failed', e);
  process.exit(1);
});