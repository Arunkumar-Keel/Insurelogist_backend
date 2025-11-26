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
    insurerRegistry: { file: 'insurerRegistry.xlsx', handler: 'createInsurer' },
    fieldMapping: { file: 'fieldMapping.xlsx', table: 'fieldMapping' },
    formBlueprint: { file: 'formBlueprint.xlsx', table: 'formBlueprint' },
    formUiSchema: { file: 'formUiSchema.xlsx', table: 'formUiSchema' },
    formOverlay: { file: 'formOverlay.xlsx', table: 'formOverlay' },
    formSection: { file: 'formSection.xlsx', table: 'formSection' },
    formTemplate: { file: 'formTemplate.xlsx', table: 'formTemplate' },
    schema: { file: 'schema.xlsx', table: 'schema' },
    schemaVersion: { file: 'schemaVersion.xlsx', table: 'schemaVersion' },
    schemaOverlay: { file: 'schemaOverlay.xlsx', table: 'schemaOverlay' },
    schemaDependency: { file: 'schemaDependency.xlsx', table: 'schemaDependency' },
    schemaBinding: { file: 'schemaBinding.xlsx', table: 'schemaBinding' },
    schemaValidation:{file:'schemaValidation.xlsx',table:'schemaValidation'},
    schemaChangelog:{file:'schemaChangelog.xlsx',table:'schemaChangelog'},
    apiRegistry:{file:'apiRegistry.xlsx',table:'apiRegistry'},
    apiEndpoint:{file:'apiEndpoint.xlsx',table:'apiEndpoint'},
    apiOperation:{file:'apiOperation.xlsx',table:'apiOperation'},
    workflowDictionary:{file:'workflowDictionary.xlsx',table:'workflowDictionary'},
    workflowStep:{file:'workflowStep.xlsx',table:'workflowStep'},
    workflowStepDependency:{file:'workflowStepDependency.xlsx',table:'workflowStepDependency'},
    workflowBinding:{file:'workflowBinding.xlsx',table:'workflowBinding'},
    workflowStepFieldMapping:{file:'workflowStepFieldMapping.xlsx',table:'workflowStepFieldMapping'},
    workflowInstance:{file:'workflowInstance.xlsx',table:'workflowInstance'},
    workflowStepInstance:{file:'workflowStepInstance.xlsx',table:'workflowStepInstance'}
    
  }
};
