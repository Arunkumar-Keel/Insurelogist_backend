import { getValue, normalizeFieldPath } from "./path-utils";
import { validateDataType } from "./datatype.handler";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

export class MappingHandler {
  constructor(
    private readonly dataTransformer: DataTransformerService,
    private readonly grpcService: DynamicGrpcValidationService
  ) {}

  // async applyMappings(internalData: any, mappingRes: any[], fieldDicts: any[]) {
  //   const output: any = {};
  //   for (const mappingRecord of mappingRes) {
  //     const { fieldId, transformFnId } = mappingRecord;
  //     const fd = fieldDicts.find((f) => f.id === fieldId);
  //     if (!fd) continue;

  //     const original = fd.name;
  //     const normalized = normalizeFieldPath(original, internalData);
  //     let value = getValue(internalData, normalized);
  //     let transformedValue = value;

  //     if (transformFnId) {
  //       const fnResp: any = await this.grpcService.verify(
  //         "api_engine",
  //         "getTransformFnDictionary",
  //         { id: transformFnId },
  //         "TransformFnDictionary",
  //         { returnData: true }
  //       );

  //       const code = fnResp?.code;
  //       const meta = await this.dataTransformer.transform(value, code, {});
  //       transformedValue = meta;
  //     }

  //     if (fd.dataTypeId && !validateDataType(transformedValue, fd.dataTypeId))
  //       transformedValue = null;

  //     // Build nested output
  //     const parts = original.split(".");
  //     let current = output;
  //     for (let i = 0; i < parts.length; i++) {
  //       const key = parts[i];
  //       if (i === parts.length - 1) current[key] = transformedValue ?? "";
  //       else {
  //         if (!current[key]) current[key] = {};
  //         current = current[key];
  //       }
  //     }
  //   }

  //   return output;
  // }
  async applyMappings(internalData: any, mappingRes: any[], fieldDicts: any[], schema: any) {
  const output: any = {};
  
  // Get all schema properties
  const schemaProperties = schema?.jsonSchema?.properties || {};
  const allSchemaPaths = this.getAllSchemaPaths(schemaProperties);
  
  // Process mapped fields (with fieldId)
  for (const mappingRecord of mappingRes) {
    const { fieldId, transformFnId } = mappingRecord;
    if (!fieldId) continue; // Skip if no fieldId
    
    const fd = fieldDicts.find((f) => f.id === fieldId);
    if (!fd) continue;

    const original = fd.name;
    const normalized = normalizeFieldPath(original, internalData);
    let value = getValue(internalData, normalized);
    let transformedValue = value;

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

    if (fd.dataTypeId && !validateDataType(transformedValue, fd.dataTypeId))
      transformedValue = null;

    // Build nested output
    this.setNestedValue(output, original, transformedValue ?? "");
  }

  // Process unmapped fields (without fieldId in mappingRes)
  // These are fields that exist in the schema but don't have explicit mappings
  for (const path of allSchemaPaths) {
    // If already processed in mapped fields, skip
    if (this.getValue(output, path) !== undefined) continue;
    
    // Try to get value from internal data
    const normalized = normalizeFieldPath(path, internalData);
    let value = getValue(internalData, normalized);
    
    // If value exists in internal data, add to output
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
