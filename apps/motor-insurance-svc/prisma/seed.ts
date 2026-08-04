import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seeder/seeder.module';
import { MotorInsuranceSeederService } from './seeder/seeder.service';
import { readFileWithoutExt } from '@app/shared/database/seeders/read-file.util';
import * as path from 'path';
import * as fs from 'fs';

async function main() {
    const app = await NestFactory.createApplicationContext(SeedModule);
    const seeder = app.get(MotorInsuranceSeederService);

    const modules = [
        'insurerBodyType',
        'insurerBodyStyle',
        'insurerMake',
        'insurerModel',
        'insurerVariant',
        'insurerCountry',
        'insurerState',
        'insurerDistrict',
        'insurerCity',
        'insurerPinCode',
        'insurerRto',
        'insurerBank',
        'insurerBankBranch',
        'insurerFinancer',
        'insurerKeyValueCategory',
        'insurerCategoryRelation',
        'insurerKeyValueStore',
        'insurerPreviousInsurer',
        'insurerAddon',
        'insurerCoverage',
        'insurerDiscount',
        'insurerAddonMap',
        'insurerCoverageMap',
        'insurerDiscountMap',
        'insurerSubProductVariant',
        'insurerFeature'
    ];

    const excelDir = path.join(__dirname, "..", "..", "..", "seeders", "motor-insurance");

    if (fs.existsSync(excelDir)) {
        const files = fs.readdirSync(excelDir);
    }

    for (const moduleName of modules) {
        try {
            console.log(`\nRunning seeder for ${moduleName}...`);

            const filePath = path.join(excelDir, moduleName);

            const rows = readFileWithoutExt(filePath);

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