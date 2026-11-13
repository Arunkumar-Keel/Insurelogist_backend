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
    'apiAuthenticationConfig',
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

      if (moduleName === 'fieldMapping') {
        const singleExists = ['.csv', '.xlsx', '.xls'].some(ext =>
          fs.existsSync(path.join(excelDir, `${moduleName}${ext}`))
        );

        if (singleExists) {
          const filePath = path.join(excelDir, moduleName);
          const rows = readFileWithoutExt(filePath);
          const result = await seeder.seedModule(moduleName, rows);
          console.log(`${moduleName} → inserted: ${result.inserted}, skipped: ${result.skipped}\n`);
        } else {
          const splitFiles = fs.readdirSync(excelDir).filter(
            f => f.startsWith('fieldMapping') && !f.includes('- Copy') && (f.endsWith('.csv') || f.endsWith('.xlsx'))
          );

          let totalInserted = 0;
          let totalSkipped = 0;

          for (const file of splitFiles) {
            const baseName = path.parse(file).name;
            const subFilePath = path.join(excelDir, baseName);
            try {
              const rows = readFileWithoutExt(subFilePath);
              const result = await seeder.seedModule('fieldMapping', rows);
              totalInserted += result.inserted;
              totalSkipped += result.skipped;
              console.log(`  ${file} → inserted: ${result.inserted}, skipped: ${result.skipped}`);
            } catch (err) {
              console.error(`  Failed to seed ${file}:`, err.message);
            }
          }
          console.log(`${moduleName} (all split files) → inserted: ${totalInserted}, skipped: ${totalSkipped}\n`);
        }
      } else {
        const filePath = path.join(excelDir, moduleName);
        const rows = readFileWithoutExt(filePath);
        const result = await seeder.seedModule(moduleName, rows);
        console.log(`${moduleName} → inserted: ${result.inserted}, skipped: ${result.skipped}\n`);
      }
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