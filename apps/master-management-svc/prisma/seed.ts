import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module';
import { MasterSeederService } from './seeder/seeder.service';
async function main() {
    const app = await NestFactory.createApplicationContext(SeedModule);
    const seeder = app.get(MasterSeederService);

    const modules = ['generalCountry', 'generalState', 'generalDistrict', 'generalCity', 'generalPincode', 'generalBank', 'generalKeyValueCategory', 'generalFinancierList', 'generalInsurer', 'generalKeyValueStore', 'generalAddon', 'generalCoverage', 'generalDiscount', 'motorBodyType', 'motorBodyStyle', 'motorMake', 'motorModel', 'motorKeyValueCategory', 'motorKeyValueStore', 'motorVariant', 'generalBankBranch', 'motorRto'];

    for (const moduleName of modules) {
        console.log(` Running seeder for ${moduleName}...`);
        const result = await seeder.run(
            'master',
            moduleName,
        ); console.log(
            `${moduleName} → inserted: ${result.inserted}, skipped: ${result.skipped}\n`,
        );
    }

    await app.close();
}

main().catch((e) => {
    console.error(' Prisma seed failed', e);
    process.exit(1);
});
