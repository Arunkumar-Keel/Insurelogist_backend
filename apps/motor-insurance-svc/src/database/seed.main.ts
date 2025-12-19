import { NestFactory } from '@nestjs/core';

import { PrismaService } from '../prisma/prisma.service';
import { SeedModule } from './seed.module';
import { KvCategoryInsurerSeeder } from './seeders/insurer-kv-category.seeder';

async function bootstrap() {

  const app = await NestFactory.createApplicationContext(SeedModule);
  const prisma = app.get(PrismaService);

  const seeders = [
    app.get(KvCategoryInsurerSeeder),
    //other seeders
  ];

  for (const seeder of seeders) {
    await seeder.seed({
      skipExisting: true,
      verbose: true,
      batchSize: 100,
    });
  }

  await prisma.$disconnect();
  await app.close();
}

bootstrap().catch((error) => {
  console.error(' Seeding failed:', error);
  process.exit(1);
});
