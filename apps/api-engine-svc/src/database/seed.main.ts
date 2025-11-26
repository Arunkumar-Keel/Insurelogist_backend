import { NestFactory } from '@nestjs/core';
import { ApiEngineSeederService } from './seeder/seeder.service';
import { SeedModule } from './seed.module';

async function runSeed() {
  const app = await NestFactory.createApplicationContext(SeedModule);
  const seeder = app.get(ApiEngineSeederService);

  const modules = [
    'apiEngineKeyValueCategory', 'apiEngineKeyValueStore',
    'fieldDictionary', 'transformFnDictionary', 'insurerRegistry',
    'fieldMapping', 'formBlueprint', 'formUiSchema', 'formOverlay',
    'formSection', 'formTemplate', 'schema', 'schemaVersion',
    'schemaOverlay', 'schemaDependency', 'schemaBinding', 'schemaValidation',
    'schemaChangelog', 'apiRegistry', 'apiEndpoint', 'apiOperation',
    'workflowDictionary', 'workflowStep', 'workflowStepDependency',
    'workflowBinding', 'workflowStepFieldMapping',
    'workflowInstance', 'workflowStepInstance'
  ];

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

runSeed();
