import { ResponseFactory } from '@app/shared';
import { ValidationError, ValidationStage } from './validation.types';

export class ValidationHandler {
  private errors: ValidationError[] = [];

  add(error: ValidationError) {
    this.errors.push(error);
  }

  addSimple(
    stage: ValidationStage,
    message: string,
    fieldPath?: string,
    value?: any,
    meta?: any,
  ) {
    this.errors.push({ stage, message, fieldPath, value, meta });
  }

  hasErrors(): boolean {
    return this.errors.length > 0;
  }

 throwIfAny() {
  if (this.hasErrors()) {
    const errors = this.errors.map((e: ValidationError) => ({
      code: 'VALIDATION_FAILED', 
      message: e.message,
      fieldPath: e.fieldPath,
      value: e.value,
      stage: e.stage,
    }));

    ResponseFactory.validationError(errors, 'Validation failed');
  }
}

  getErrors() {
    return this.errors;
  }
}
