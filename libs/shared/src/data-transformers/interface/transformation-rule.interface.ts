import { TransformStep } from './transform-step.interface';

export interface TransformationRule {
  fieldId: string;           // source key in incoming data (e.g. 'kyc.full_name' or 'full_name')
  externalPath: string;      // target path for output (e.g. 'customer.name')
  steps?: TransformStep[];   // explicit transform steps
  transformFn?: string;      // optional short code referencing a transform (e.g. 'tfn-date-fmt')
  mappingConfig?: Record<string, any>; // e.g. { default: 'Webagg', format: 'DD-MM-YYYY' }
}
