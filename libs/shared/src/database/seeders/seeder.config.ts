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
    generalPincode: { file: 'generalPincode.xlsx', handler: 'generalPincode' },
    generalBank: { file: 'generalBank.xlsx', table: 'generalBank' },
    generalKeyValueCategory: { file: 'generalKeyValueCategory.xlsx', handler: 'createKeyValueCategory' },
    generalFinancierList: { file: 'generalFinancierList.xlsx', table: 'generalFinancerList' },
    generalInsurer: { file: 'generalInsurer.xlsx', table: 'generalInsurer' }
  },

  user: {
    users: {
      file: 'users.xlsx',
      handler: 'createUsers',
    },
    roles: {
      file: 'roles.xlsx',
      handler: 'createRoles',
    },
  }
};
