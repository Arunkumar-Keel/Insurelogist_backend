export interface SeederResult {
  created: number;
  skipped: number;
  updated: number;
  failed: number;
}

export interface SeederOptions {
  skipExisting?: boolean;
  batchSize?: number;
  verbose?: boolean;
}

export interface ISeeder {
  seed(options?: SeederOptions): Promise<SeederResult>;
  rollback?(): Promise<void>;
}
