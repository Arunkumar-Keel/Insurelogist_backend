export interface SafeError {
  stage: string;
  fieldPath: string;
  message: string;
  value: any;
}

export interface ResolvedData extends Record<string, any> { }

export interface ArrayConfig {
  arrayPath: string;
  filters?: Record<string, any>;
  returnField?: string;
  outputField: string;
}