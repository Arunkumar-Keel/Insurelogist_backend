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

    // Order matters: the DB has ON DELETE RESTRICT foreign keys, so every parent
    // table must be seeded before its children. Enforced by the @relation fields
    // in prisma/schema.prisma:
    //   insurerBodyStyle  -> insurerBodyType
    //   insurerModel      -> insurerMake
    //   insurerVariant    -> insurerModel, insurerBodyType, insurerBodyStyle,
    //                        insurerKeyValueStore
    //   insurerState      -> insurerCountry
    //   insurerDistrict   -> insurerState
    //   insurerCity       -> insurerDistrict
    //   insurerPinCode    -> insurerCity
    //   insurerRto        -> insurerCity, insurerKeyValueStore
    //   insurerBankBranch -> insurerBank
    //   insurerCategoryRelation -> insurerKeyValueCategory
    //   insurerKeyValueStore     -> insurerKeyValueCategory
    //   insurerAddonMap          -> insurerAddon
    //   insurerCoverageMap       -> insurerCoverage
    //   insurerDiscountMap       -> insurerDiscount
    //   insurerFeature           -> insurerSubProductVariant
    const modules = [
        // Level 1: Standalone Root Masters (No FKs)
        'insurerKeyValueCategory',
        'insurerCountry',
        'insurerMake',
        'insurerBodyType',
        'insurerBodyStyle',
        'insurerMake',
        'insurerModel',
        'insurerKeyValueCategory',
        'insurerCategoryRelation',
        'insurerKeyValueStore',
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
        'insurerPreviousInsurer',
        'insurerAddon',
        'insurerCoverage',
        'insurerDiscount',
        'insurerSubProductVariant',

        // Level 2: Direct children of Level 1
        'insurerKeyValueStore',       // References insurerKeyValueCategory
        'insurerState',               // References insurerCountry
        'insurerModel',               // References insurerMake
        'insurerBodyStyle',           // References insurerBodyType
        'insurerFeature',             // References insurerSubProductVariant
        'insurerAddonMap',            // References insurerAddon
        'insurerCoverageMap',         // References insurerCoverage
        'insurerDiscountMap',         // References insurerDiscount

        // Level 3: Children of Level 2
        'insurerDistrict',            // References insurerState
        'insurerVariant',             // References insurerModel, insurerBodyType, insurerBodyStyle, insurerKeyValueStore

        // Level 4: Children of Level 3
        'insurerCity',                // References insurerDistrict

        // Level 5: Children of Level 4 & Level 2
        'insurerPinCode',             // References insurerCity
        'insurerRto',                 // References insurerCity, insurerKeyValueStore

        // Retained modules
        'insurerBank',
        'insurerBankBranch',
        'insurerCategoryRelation'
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