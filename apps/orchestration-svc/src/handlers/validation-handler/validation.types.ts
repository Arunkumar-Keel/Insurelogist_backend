export enum ValidationStage {
  PARSE = 'PARSE',
  SCHEMA = 'SCHEMA',
  MAPPING = 'MAPPING',
  GENERATION = 'GENERATION',
  TRANSFORM = 'TRANSFORM',
  DATATYPE = 'DATATYPE',
  GRPC = 'GRPC',
}

export interface ValidationError {
  stage: ValidationStage;
  fieldPath?: string;
  message: string;
  value?: any;
  meta?: any;
}
