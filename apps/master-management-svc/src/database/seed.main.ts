import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module';
import { KvCategoryGeneralSeeder } from './seeders/kv-category-general.seeder';
import { KvCategoryMotorSeeder } from './seeders/kv-category-motor.seeder';
import { PrismaService } from '../prisma/prisma.service';
import { MasterSeederService } from './seeders/seeder.service';

// async function bootstrap() {
//   console.log('Starting Master Data Seeding...\n');

//   const app = await NestFactory.createApplicationContext(SeedModule);
//   const prisma = app.get(PrismaService);

//   const seeders = [
//     app.get(KvCategoryGeneralSeeder),
//     app.get(KvCategoryMotorSeeder),
//   ];

//   for (const seeder of seeders) {
//     console.log(`Running ${seeder.constructor.name}...`);
//     await seeder.seed({
//       skipExisting: true,
//       verbose: true,
//       batchSize: 100,
//     });
//     console.log(`${seeder.constructor.name} completed.\n`);
//   }

//   console.log('All seeders executed successfully!');
//   await prisma.$disconnect();
//   await app.close();
// }
async function bootstrap() {
  const app = await NestFactory.createApplicationContext(SeedModule);
  const seeder = app.get(MasterSeederService);

  const modules = ['generalCountry', 'generalState','generalDistrict','generalCity','generalPincode','generalBank','generalKeyValueCategory','generalFinancierList','generalInsurer','generalKeyValueStore','generalAddon','generalCoverage','generalDiscount','motorBodyType','motorBodyStyle','motorMake','motorModel','motorKeyValueCategory','motorKeyValueStore','motorVariant','generalBankBranch','motorRto'];

  for (const moduleName of modules) {
    console.log(`Running seeder for ${moduleName}...`);
    const result = await seeder.run(moduleName);
    console.log(
      `${moduleName} → inserted: ${result.inserted}, skipped: ${result.skipped}\n`
    );
  }

  console.log('All seeders executed successfully!');
  await app.close();
}
bootstrap();

