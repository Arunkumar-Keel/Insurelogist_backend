import { Injectable } from '@nestjs/common';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { DataTransformerService } from '../../../../libs/shared/src/data-transformers/data-tranformer.service';

@Injectable()
export class TransformService {
  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly transformSvc: DataTransformerService
  ) {}

  // ----------------- Fetch metadata -----------------
  async getFieldDictionary(id: string) {
    return this.grpc.verify('api_engine', 'GetFieldDictionary', { id }, 'Field Dictionary');
  }

  async getTransformFn(id: string) {
    if (!id) return null;
    return this.grpc.verify('api_engine', 'GetTransformFnDictionary', { id }, 'Transform Function');
  }

  async getFieldMapping(id: string) {
    if (!id) return null;
    return this.grpc.verify('api_engine', 'GetFieldMapping', { id }, 'Field Mapping');
  }

  // ----------------- Transform single mapping -----------------
  async transformSingle(mapping: any, inputData: any) {
    const field = await this.getFieldDictionary(mapping.fieldId);
    const transformFn = await this.getTransformFn(mapping.transformFnId);
    const fieldMapping = await this.getFieldMapping(mapping.id);

    if (!field) throw new Error(`Field dictionary not found for id ${mapping.fieldId}`);
    const sourceField = field.name;

    const targetPath = fieldMapping?.external_field_path;
    if (!targetPath) throw new Error(`external_field_path missing for mapping ${mapping.id}`);

    const rawValue = inputData[sourceField];
    let transformedValue = rawValue;

    if (transformFn?.code) {
      transformedValue = this.transformSvc.transform(rawValue, transformFn.code);
    }

    return { [targetPath]: transformedValue };
  }

  // ----------------- Transform multiple mappings -----------------
  async transformMultiple(mappings: any[], inputData: any) {
    const allResults = await Promise.all(
      mappings.map(mapping => this.transformSingle(mapping, inputData))
    );
    return allResults.reduce((acc, curr) => ({ ...acc, ...curr }), {});
  }
}



