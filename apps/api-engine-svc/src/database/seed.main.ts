import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module';
import { ApiEngineSeederService } from './seeder/seeder.service';


async function bootstrap() {
  const app = await NestFactory.createApplicationContext(SeedModule);
  const seeder = app.get(ApiEngineSeederService);

  const modules = ['apiEngineKeyValueCategory','apiEngineKeyValueStore','fieldDictionary','transformFnDictionary','insurerRegistry'];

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