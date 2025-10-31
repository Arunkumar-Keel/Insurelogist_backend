import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module';
import { KvCategoryGeneralSeeder } from './seeders/kv-category-general.seeder';
import { KvCategoryMotorSeeder } from './seeders/kv-category-motor.seeder';
import { PrismaService } from '../prisma/prisma.service';

async function bootstrap() {
  console.log('Starting Master Data Seeding...\n');

  const app = await NestFactory.createApplicationContext(SeedModule);
  const prisma = app.get(PrismaService);

  const seeders = [
    app.get(KvCategoryGeneralSeeder),
    app.get(KvCategoryMotorSeeder),
  ];

  for (const seeder of seeders) {
    console.log(`Running ${seeder.constructor.name}...`);
    await seeder.seed({
      skipExisting: true,
      verbose: true,
      batchSize: 100,
    });
    console.log(`${seeder.constructor.name} completed.\n`);
  }

  console.log('All seeders executed successfully!');
  await prisma.$disconnect();
  await app.close();
}

bootstrap().catch((error) => {
  console.error(' Seeding failed:', error);
  process.exit(1);
});
