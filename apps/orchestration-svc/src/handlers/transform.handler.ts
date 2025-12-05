import { Injectable } from '@nestjs/common';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { DataTransformerService } from '../../../../libs/shared/src/data-transformers/data-tranformer.service';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class TransformService {
  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly dataTransformer: DataTransformerService
  ) { }

  /* ======================================================
        FETCH METADATA
  ======================================================= */

  async getFieldDictionary(id: string) {
    return this.grpc.verify(
      'api_engine',
      'getFieldDictionary',
      { id },
      'FieldDictionary',
      { returnData: true }
    );
  }

  async getTransformFn(id: string) {
    return this.grpc.verify(
      'api_engine',
      'getTransformFnDictionary',
      { id },
      'TransformFnDictionary',
      { returnData: true }
    );
  }

  async getFieldMapping(iRegistryId: string, apiCategoryId: string) {
    return this.grpc.verify(
      'api_engine',
      'getFieldMap',
      { iRegistryId, apiCategoryId },
      'getFieldMapping',
      { returnData: true }
    );
  }

  async getApiEngineKeyValueStore(id: string) {
    return this.grpc.verify(
      'api_engine',
      'getApiEngineKeyValueStore',
      { id },
      'getApiEngineKeyValueStore',
      { returnData: true }
    );
  }

  /* ======================================================
        SCHEMA FETCH (dynamic)
  ======================================================= */

  async getSchemaForDirection(apiCategoryId: string, schemaTypeId: string) {
    const schema = await this.grpc.verify(
      'api_engine',
      'getSchemaResponse',
      {
        apiCategoryId,
        schemaTypeId
      },
      'Schema',
      { returnData: true }
    );

    // Parse JSON if schema.jsonSchema is a string
    if (schema?.jsonSchema && typeof schema.jsonSchema === 'string') {
      schema.jsonSchema = JSON.parse(schema.jsonSchema);
    }

    return schema;
  }

  /* ======================================================
        REQUIRED FIELD VALIDATION FIXED
  ======================================================= */

  private validateRequiredFields(schema: any, input: any) {
    const required = schema?.jsonSchema?.required || [];
    const missing: string[] = [];

    for (const field of required) {
      const value = this.getInternalValue(input, field);
      if (value === undefined || value === null || value === "") {
        missing.push(field);
      }
    }

    if (missing.length > 0) {
      return ResponseFactory.notFound(
        `Missing required fields: ${missing.join(", ")}`
      );
    }
  }


  private typeValidators: Record<string, (value: any) => boolean> = {
    string: (v) => typeof v === 'string',
    character: (v) => typeof v === 'string' && v.length === 1,
    integer: (v) => Number.isInteger(Number(v)),
    number: (v) => !isNaN(Number(v)),
    float: (v) => !isNaN(Number(v)),
    decimal: (v) => !isNaN(Number(v)),
    boolean: (v) => typeof v === 'boolean' || v === 'true' || v === 'false',
    date: (v) => !isNaN(new Date(v).getTime()),
  };
  private dataTypeCache: Record<string, string> = {};

  private async getDatatypeNameCached(dataTypeId: string): Promise<string | null> {
    if (this.dataTypeCache[dataTypeId]) {
      return this.dataTypeCache[dataTypeId];
    }

    const kv = await this.getApiEngineKeyValueStore(dataTypeId);
    const typeName = kv?.keyName || null;

    this.dataTypeCache[dataTypeId] = typeName;
    return typeName;
  }

  private validateDataType(value: any, typeName: string): boolean {
    if (value === null || value === undefined) return true;

    const validator = this.typeValidators[typeName.toLowerCase()];
    if (validator) return validator(value);

    console.warn(`No validator found for type ${typeName}, skipping check.`);
    return true;
  }

  /* ======================================================
        HELPERS
  ======================================================= */

  private flattenObjectPaths(obj: any, prefix = ''): string[] {
    const paths: string[] = [];

    if (obj === null || obj === undefined) return paths;

    if (typeof obj !== 'object' || Array.isArray(obj)) {
      if (prefix) paths.push(prefix);
      return paths;
    }

    for (const key of Object.keys(obj)) {
      const newPrefix = prefix ? `${prefix}.${key}` : key;
      paths.push(newPrefix);
      const child = obj[key];
      if (child && typeof child === 'object' && !Array.isArray(child)) {
        paths.push(...this.flattenObjectPaths(child, newPrefix));
      }
    }

    return paths;
  }


  private getInternalValue(internalData: any, fieldPath: string) {
    if (!internalData || !fieldPath) return undefined;

    const parts = fieldPath.split('.');
    const lastKey = parts[parts.length - 1];

    if (
      Object.prototype.hasOwnProperty.call(internalData, lastKey) &&
      internalData[lastKey] !== undefined
    ) {
      return internalData[lastKey];
    }

    let exact = parts.reduce((obj, key) => obj?.[key], internalData);
    if (exact !== undefined) return exact;

    const flatPaths = this.flattenObjectPaths(internalData);

    const match = flatPaths.find(
      (p) => p.endsWith(`.${lastKey}`) || p === lastKey
    );

    return match
      ? match.split('.').reduce((obj, k) => obj?.[k], internalData)
      : undefined;
  }




  private setNestedValue(obj: any, path: string, value: any) {
    const parts = path.split('.');
    let current = obj;

    for (let i = 0; i < parts.length; i++) {
      const key = parts[i];

      if (i === parts.length - 1) {
        current[key] = value;
      } else {
        current[key] = current[key] || {};
        current = current[key];
      }
    }
  }

  /* ======================================================
        MAIN TRANSFORM LOGIC
  ======================================================= */

  async transformInternalToExternal(internalData: any, mappings: any[]) {
    {
      // internalData = {
      //   "id_type": "kmm",
      //   "id_num": "123",
      //   "dob": "30-08-1997",
      //   "full_name": "kk",
      //   "gender": "female",
      //   "url_type": "kk",
      //   "system_name": "kk",
      //   "user_id": "ll",
      //   "customer": {
      //     "req_id": "hhhhv"
      //   },
      //   "customer_type": "arul"



      // }
    } const output: any = {};

    for (const map of mappings) {
      const { iRegistryId, apiCategoryId, dataDirectionId } = map;

      const mappingRes = await this.getFieldMapping(iRegistryId, apiCategoryId);
      if (!mappingRes?.items?.length) continue;

      // Dynamic schema for this direction
      const schemaRes = await this.getSchemaForDirection(
        apiCategoryId,
        dataDirectionId
      );

      // Validate required fields ONCE at root level
      if (schemaRes?.jsonSchema?.required) {
        this.validateRequiredFields(schemaRes, internalData);
      }

      // Pre-load field dictionary list
      const fieldDicts = await Promise.all(
        mappingRes.items.map((i) => this.getFieldDictionary(i.fieldId))
      );

      for (const mappingRecord of mappingRes.items) {
        const { fieldId, transformFnId } = mappingRecord;

        const fd = fieldDicts.find((f) => f.id === fieldId);
        if (!fd) continue;

        const fieldPath = fd.name;

        let value = this.getInternalValue(internalData, fieldPath);
        if (fd.dataTypeId) {
          const typeName = await this.getDatatypeNameCached(fd.dataTypeId);

          if (typeName && !this.validateDataType(value, typeName)) {
            throw ResponseFactory.badRequest(
              `Datatype mismatch for '${fieldPath}'. Received '${value}', expected '${typeName}'`
            );
          }

        }

        let transformedValue = value;

        if (transformFnId) {
          try {
            const meta = await this.getTransformFn(transformFnId);
            transformedValue = await this.dataTransformer.transform(
              value,
              meta.code
            );
          } catch (err) {
            console.error(`TransformFn failed for ${fieldPath}`, err);
          }
        }

        if (fd.dataTypeId) {
          const kv = await this.getApiEngineKeyValueStore(fd.dataTypeId);
          const typeName = kv?.keyName;

          if (typeName && !this.validateDataType(transformedValue, typeName)) {
            console.warn(
              `Datatype mismatch → Field: ${fieldPath}, Value: ${transformedValue}, Expected: ${typeName}`
            );
            transformedValue = null;
          }
        }

        this.setNestedValue(output, fieldPath, transformedValue ?? "");
      }
    }

    console.log("FINAL OUTPUT:", output);
    return output;
  }

}
