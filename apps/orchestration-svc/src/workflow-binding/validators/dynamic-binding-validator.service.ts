import { Injectable } from '@nestjs/common';
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';
import { BINDING_CONFIG } from './validator.config';

@Injectable()
export class DynamicBindingValidatorService {
  constructor(private readonly grpc: DynamicGrpcValidationService) {}
private normalizeKey(key: string): string {
    if (!key) return key;

    // Force API_OPERATION → apiOperation
    if (key === "API_OPERATION") return "apiOperation";

    return key;
  }
  async validate(key: string, id: string) {
    console.log(key,"keyyyy")
    const normalizedKey = this.normalizeKey(key);
    const config = BINDING_CONFIG[normalizedKey];
    if (!config) {
      throw new Error(`Unsupported binding type: ${normalizedKey}`);
    }
    const result = await this.grpc.verify(
      config.grpcService,
      config.grpcMethod,
      { id },
      config.dataField,
      { returnData: true }
    );
    if (!result) throw new Error(`Invalid bindingId for binding type: ${key}`);
    return result[config.dataField] ?? result;
  }

  async fetch(key: string, id: string) {
    return this.validate(key, id);
  }
}

