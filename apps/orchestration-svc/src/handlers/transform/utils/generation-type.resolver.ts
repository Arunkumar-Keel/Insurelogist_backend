import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';
import { v4 as uuidv4 } from 'uuid';


export async function resolveByGenerationType(
  value: any,
  mappingConfig: string | any, 
  grpc: DynamicGrpcValidationService
): Promise<any> {
  
  let configObj: any;
  if (typeof mappingConfig === 'string') {
    try {
      configObj = JSON.parse(mappingConfig);
    } catch (e) {
      throw new Error(`Invalid mappingConfig JSON: ${mappingConfig}`);
    }
  } else {
    configObj = mappingConfig;
  }

  const generationType = configObj?.generationType;
  const sourceType = configObj?.sourceType;
  if (!generationType) {
    throw new Error(`Missing generationType in mappingConfig: ${JSON.stringify(configObj)}`);
  }

  switch (generationType) {
    
    case 'DIRECT':
    case 'TRANSFORM': // TRANSFORM handled by transformFn later
      return value;

    case 'INTERNAL_GENERATION':
      return handleInternalGeneration(value, configObj, grpc);

    case 'UUID':
      if (sourceType === 'SYSTEM')
 return uuidv4();
      return value;

    default:
      throw new Error(`Unsupported generationType: ${generationType}`);
  }
}

async function handleInternalGeneration(
  value: any,
  config: any,
  grpc: DynamicGrpcValidationService
) {
  if (!config?.resolver || value === undefined || value === null) return value;

  const resolver = config.resolver;

  if (resolver.type === 'GRPC') {
    const res = await grpc.verify(
      resolver.service,
      resolver.method,
      { [resolver.param]: value },
      resolver.method,
      { returnData: true }
    );

    return resolver.responseKey ? res?.[resolver.responseKey] : res;
    
  }

  return value;
}
