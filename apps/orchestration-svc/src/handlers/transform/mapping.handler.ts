import { getValue, normalizeFieldPath } from "./utils/path-utils";
import { validateDataType } from "./utils/datatype.handler";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { resolveByGenerationType } from "./utils/generation-type.resolver";
import { ValidationHandler } from "../validation-handler/validation.handler";

export class MappingHandler {
  constructor(
    private readonly dataTransformer: DataTransformerService,
    private readonly grpcService: DynamicGrpcValidationService,
    private readonly validator: ValidationHandler
  ) {}

 async applyMappings(internalData: any, mappingRes: any[], fieldDicts: any[], schema: any) {
  const output: any = {};
  
  const schemaProperties = schema?.jsonSchema?.properties || {};
  const allSchemaPaths = this.getAllSchemaPaths(schemaProperties);
  
  // Create a map of fieldId to fieldDictionary for quick lookup
  const fieldDictMap = new Map();
  for (const fd of fieldDicts) {
    fieldDictMap.set(fd.id, fd);
  }
  
  // Process ALL mapping records
  for (const mappingRecord of mappingRes) {
    const { fieldId, transformFnId } = mappingRecord;
    let targetField: string;
    let value: any;
    
    if (fieldId) {
      const fd = fieldDictMap.get(fieldId);
      if (!fd) continue;
      
      targetField = fd.name; 
      const normalized = normalizeFieldPath(fd.name, internalData);
      value = getValue(internalData, normalized);
    } else {
    
      targetField =  mappingRecord.externalFieldPath;
      
      if (!targetField) continue;
      const sourceField = targetField; 
      const normalized = normalizeFieldPath(sourceField, internalData);
      value = getValue(internalData, normalized);
    }
    
    // Apply generation type resolution
    // value = await resolveByGenerationType(value, mappingRecord.mappingConfig, this.grpcService);
    value = await resolveByGenerationType(
  value,
  mappingRecord.mappingConfig,
  this.grpcService,
  this.validator,
  targetField
);

    let transformedValue = value;

    // Apply transform function if available
    if (transformFnId) {
      const fnResp: any = await this.grpcService.verify(
        "api_engine",
        "getTransformFnDictionary",
        { id: transformFnId },
        "TransformFnDictionary",
        { returnData: true }
      );

      const code = fnResp?.code;
      const meta = await this.dataTransformer.transform(value, code, {});
      transformedValue = meta;
    }

    // For records with fieldId, validate data type
    if (fieldId) {
      const fd = fieldDictMap.get(fieldId);
      if (fd?.dataTypeId && !validateDataType(transformedValue, fd.dataTypeId)) {
        transformedValue = null;
      }
    }
        this.setNestedValue(output, targetField, transformedValue ?? "");
  }

  for (const path of allSchemaPaths) {
    if (this.getValue(output, path) !== undefined) continue;
    
    const normalized = normalizeFieldPath(path, internalData);
    const value = getValue(internalData, normalized);
        if (value !== undefined) {
      this.setNestedValue(output, path, value);
    }
  }

  return output;
}
private getAllSchemaPaths(properties: any, prefix: string = '', paths: string[] = []): string[] {
  for (const key of Object.keys(properties)) {
    const path = prefix ? `${prefix}.${key}` : key;
    paths.push(path);
    
    const prop = properties[key];
    if (prop.properties && typeof prop.properties === 'object') {
      this.getAllSchemaPaths(prop.properties, path, paths);
    }
  }
  return paths;
}

private setNestedValue(obj: any, path: string, value: any): void {
  const parts = path.split('.');
  let current = obj;
  
  for (let i = 0; i < parts.length; i++) {
    const key = parts[i];
    if (i === parts.length - 1) {
      current[key] = value;
    } else {
      if (!current[key] || typeof current[key] !== 'object') {
        current[key] = {};
      }
      current = current[key];
    }
  }
}
private getValue(obj: any, path: string): any {
  if (!obj || !path) return undefined;

  const normalized = path.replace(/\[(\d+)\]/g, '.$1');
  const keys = normalized.split('.');

  let current = obj;
  for (const k of keys) {
    if (current == null) return undefined;
    if (Array.isArray(current)) {
      const index = Number(k);
      if (isNaN(index)) return undefined;
      current = current[index];
    } else {
      current = current[k];
    }
  }

  return current;
}

}
