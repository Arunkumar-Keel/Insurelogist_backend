export interface SeederEnvironmentConfig {
  enabled: boolean;
  skipExisting: boolean;
  batchSize: number;
  verbose: boolean;
}

export const seederConfig: Record<string, SeederEnvironmentConfig> = {
  development: {
    enabled: true,
    skipExisting: true,
    batchSize: 100,
    verbose: true,
  },
  staging: {
    enabled: true,
    skipExisting: true,
    batchSize: 50,
    verbose: true,
  },
  production: {
    enabled: false,
    skipExisting: true,
    batchSize: 20,
    verbose: false,
  },
  test: {
    enabled: true,
    skipExisting: false,
    batchSize: 500,
    verbose: false,
  },
};

export function getSeederConfig(
  env: string = process.env.NODE_ENV || 'development'
): SeederEnvironmentConfig {
  return seederConfig[env] || seederConfig.development;
}