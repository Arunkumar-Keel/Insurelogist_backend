// export interface SeederEnvironmentConfig {
//   enabled: boolean;
//   skipExisting: boolean;
//   batchSize: number;
//   verbose: boolean;
// }

// export const seederConfig: Record<string, SeederEnvironmentConfig> = {
//   development: {
//     enabled: true,
//     skipExisting: true,
//     batchSize: 100,
//     verbose: true,
//   },
//   staging: {
//     enabled: true,
//     skipExisting: true,
//     batchSize: 50,
//     verbose: true,
//   },
//   production: {
//     enabled: false,
//     skipExisting: true,
//     batchSize: 20,
//     verbose: false,
//   },
//   test: {
//     enabled: true,
//     skipExisting: false,
//     batchSize: 500,
//     verbose: false,
//   },
// };

// export function getSeederConfig(
//   env: string = process.env.NODE_ENV || 'development'
// ): SeederEnvironmentConfig {
//   return seederConfig[env] || seederConfig.development;
// }



export const SEEDER_MAP = {
  master: {
    generalCountry: { file: 'generalCountry.xlsx', table: 'generalCountry', },
    generalState: { file: 'generalState.xlsx', table: 'generalState', },
    generalDistrict: { file: 'generalDistrict.xlsx', table: 'generalDistrict' },
    generalCity: { file: 'generalCity.xlsx', table: 'generalCity' },
    generalPincode: { file: 'generalPincode.xlsx', handler: 'createPincode' },
    generalBank: { file: 'generalBank.xlsx', table: 'generalBank' },
    generalKeyValueCategory: { file: 'generalKeyValueCategory.xlsx', handler: 'createKeyValueCategory' },
    generalFinancierList: { file: 'generalFinancierList.xlsx', table: 'generalFinancerList' },
    generalInsurer: { file: 'generalInsurer.xlsx', table: 'generalInsurer' },
    generalKeyValueStore: { file: 'generalKeyValueStore.xlsx', table: 'generalKeyValueStore' },
    generalAddon: { file: 'generalAddon.xlsx', table: 'generalAddon', handler: 'createAddon' },
    generalCoverage: { file: 'generalCoverage.xlsx', handler: 'createCoverage' },
    generalDiscount: { file: 'generalDiscount.xlsx', handler: 'createDiscount' },
    motorBodyType: { file: 'motorBodyType.xlsx', table: 'motorBodyType' },
    motorBodyStyle: { file: 'motorBodyStyle.xlsx', table: 'motorBodyStyle' },
    motorMake: { file: 'motorMake.xlsx', table: 'motorMake' },
    motorModel: { file: 'motorModel.xlsx', table: 'motorModel' },
    motorKeyValueCategory: { file: 'motorKeyValueCategory.xlsx', handler: 'createMotorKeyValueCategory' },
    motorKeyValueStore: { file: 'motorKeyValueStore.xlsx', table: 'motorKeyValueStore' },
    motorVariant: { file: 'motorVariant.xlsx', table: 'motorVariant' },
    generalBankBranch: { file: 'generalBankBranch.xlsx', handler: 'createBankBranch' },
    motorRto: { file: 'motorRto.xlsx', table: 'motorRto' }

  },

  apiengine: {
    apiEngineKeyValueCategory: { file: 'apiEngineKeyValueCategory.xlsx', handler: 'createKeyValueCategory' },
    apiEngineKeyValueStore: { file: 'apiEngineKeyValueStore.xlsx', table: 'apiEngineKeyValueStore' },
    fieldDictionary: { file: 'fieldDictionary.xlsx', table: 'fieldDictionary' },
    transformFnDictionary: { file: 'transformFnDictionary.xlsx', table: 'transformFnDictionary' },
    insurerRegistry: { file: 'insurerRegistry.xlsx', handler: 'createInsurer' }
  }
};
