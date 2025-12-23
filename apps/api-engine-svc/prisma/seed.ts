import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module';
import { ApiEngineSeederService } from './seeder/seeder.service';

async function main() {
  const app = await NestFactory.createApplicationContext(SeedModule);
  const seeder = app.get(ApiEngineSeederService);

  const modules = [
    'apiEngineKeyValueCategory',
    'apiEngineCategoryRelation',
    'apiEngineKeyValueStore',
    'fieldDictionary',
    'transformFnDictionary',
    'insurerRegistry',
    'insurerProductRegistry',
    'insurerProductRegistryEnv',
    'fieldMapping',
    'formBlueprint',
    'formUiSchema',
    'formOverlay',
    'formSection',
    'formTemplate',
    'formBinding',
    'schema',
    'schemaVersion',
    'schemaOverlay',
    'schemaDependency',
    'schemaBinding',
    'schemaValidation',
    'schemaChangelog',
    'apiRegistry',
    'apiEndpoint',
    'apiOperation',
    // 'workflowDictionary',
    // 'workflowStep',
    // 'workflowStepDependency',
    // 'workflowBinding',
    // 'workflowStepFieldMapping',
    // 'workflowInstance',
    // 'workflowStepInstance',
  ];

  for (const moduleName of modules) {
    console.log(` Running seeder for ${moduleName}...`);
 const result = await seeder.run(
      'apiengine',   
      moduleName,    
    );    console.log(
      `${moduleName} → inserted: ${result.inserted}, skipped: ${result.skipped}\n`,
    );
  }

  await app.close();
}

main().catch((e) => {
  console.error(' Prisma seed failed', e);
  process.exit(1);
});
