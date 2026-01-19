import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';
import { v4 as uuidv4 } from 'uuid';
import { ValidationHandler } from '../../validation-handler/validation.handler';
import { ValidationStage } from '../../validation-handler/validation.types';

export async function resolveByGenerationType(
  value: any,
  mappingConfig: string | any,
  grpc: DynamicGrpcValidationService,
  validator: ValidationHandler,
  fieldPath?: string
): Promise<any> {

  let configObj: any;

  if (typeof mappingConfig === 'string') {
    try {
      configObj = JSON.parse(mappingConfig);
    } catch (e) {
      validator.addSimple(
        ValidationStage.GENERATION,
        'Invalid mappingConfig JSON',
        fieldPath,
        mappingConfig
      );
      return null;
    }
  } else {
    configObj = mappingConfig;
  }

  const generationType = configObj?.generationType;
  const sourceType = configObj?.sourceType;

  if (!generationType) {
    validator.addSimple(
      ValidationStage.GENERATION,
      'Missing generationType in mappingConfig',
      fieldPath,
      configObj
    );
    return null;
  }

  switch (generationType) {

    case 'DIRECT':
    case 'TRANSFORM':
      return value;

    case 'INTERNAL_GENERATION':
      return handleInternalGeneration(value, configObj, grpc, validator, fieldPath);

    case 'UUID':
      return sourceType === 'SYSTEM' ? uuidv4() : value;

    default:
      validator.addSimple(
        ValidationStage.GENERATION,
        `Unsupported generationType: ${generationType}`,
        fieldPath,
        configObj
      );
      return null;
  }
}

async function handleInternalGeneration(
  value: any,
  config: any,
  grpc: DynamicGrpcValidationService,
  validator: ValidationHandler,
  fieldPath?: string
) {
  if (!config?.resolver || value === undefined || value === null) return value;

  const resolver = config.resolver;

  if (resolver.type === 'GRPC') {
    try {
      const res = await grpc.verify(
        resolver.service,
        resolver.method,
        { [resolver.param]: value },
        resolver.method,
        { returnData: true }
      );

      return resolver.responseKey ? res?.[resolver.responseKey] : res;
    } catch (err) {
      validator.add({
        stage: ValidationStage.GENERATION,
        fieldPath,
        message: 'GRPC resolver failed',
        value,
        meta: err,
      });
      return null;
    }
  }

  return value;
}

