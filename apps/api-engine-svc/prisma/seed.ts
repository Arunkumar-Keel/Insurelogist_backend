import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seeder/seed.module';
import { ApiEngineSeederService } from './seeder/seeder.service';
import { readFileWithoutExt } from '@app/shared/database/seeders/read-file.util';
import * as path from 'path';
import * as fs from 'fs';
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

  const excelDir = path.join(__dirname, '..', '..', '..', 'seeders', 'api-engine');  
    console.log(`DEBUG: Excel directory: ${excelDir}`);
    console.log(`DEBUG: Directory exists: ${fs.existsSync(excelDir)}`);
    
    // List all files in the directory
    if (fs.existsSync(excelDir)) {
      const files = fs.readdirSync(excelDir);
      console.log(`DEBUG: Files in directory:`, files);
    } else {
      console.log(`DEBUG: Directory does not exist!`);
    }
  
    for (const moduleName of modules) {
      try {
        console.log(`\nRunning seeder for ${moduleName}...`);
  
        const filePath = path.join(excelDir, moduleName);
        console.log('Looking for file base path:', filePath);
  
        const rows = readFileWithoutExt(filePath); // this function automatically picks .xlsx, .xls, or .csv
  
        const result = await seeder.seedModule(moduleName, rows);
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