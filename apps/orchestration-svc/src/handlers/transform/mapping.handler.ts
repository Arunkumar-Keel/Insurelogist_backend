import { getValue, normalizeFieldPath } from "./utils/path-utils";
import { validateDataType } from "./utils/datatype.handler";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { resolveBySourceType } from "./utils/generation-type.resolver";
import { ValidationHandler } from "../validation-handler/validation.handler";
import { ResponseFactory } from "@app/shared";

export class MappingHandler {
  constructor(
    private readonly dataTransformer: DataTransformerService,
    private readonly grpcService: DynamicGrpcValidationService,
    private readonly validator: ValidationHandler
  ) {}

  // Set value at a nested path
  private setNestedValue(obj: any, path: string, value: any) {
    const parts = path.split(".");
    let current = obj;
    for (let i = 0; i < parts.length; i++) {
      const key = parts[i];
      if (i === parts.length - 1) {
        current[key] = value;
      } else {
        if (!current[key] || typeof current[key] !== "object") current[key] = {};
        current = current[key];
      }
    }
  }

  // Recursively search for a key (case-insensitive) in object/array
  private findValueRecursive(obj: any, key: string): any {
    if (obj === null || obj === undefined) return undefined;

    if (Array.isArray(obj)) {
      for (const item of obj) {
        const val = this.findValueRecursive(item, key);
        if (val !== undefined) return val;
      }
      return undefined;
    }

    if (typeof obj === "object") {
      // Exact match
      const exactKey = Object.keys(obj).find((k) => k.toLowerCase() === key.toLowerCase());
      if (exactKey) return obj[exactKey];

      // Recurse
      for (const k of Object.keys(obj)) {
        const val = this.findValueRecursive(obj[k], key);
        if (val !== undefined) return val;
      }
    }

    return undefined;
  }

  // Extract value safely from internalData
  private extractValue(internalData: any, externalFieldPath: string): any {
    let value = getValue(internalData, externalFieldPath);
    if (value !== undefined) return value;

    const normalizedPath = normalizeFieldPath(externalFieldPath, internalData);
    value = getValue(internalData, normalizedPath);
    if (value !== undefined) return value;

    const lastKey = externalFieldPath.split(".").at(-1) || "";
    return this.findValueRecursive(internalData, lastKey);
  }

  async applyMappings(
    internalData: any,
    mappingRes: any[],
    fieldDicts: any[],
    schema: any
  ) {
    const output: any = {};
    const consumedPaths = new Set<string>();
    const fieldDictMap = new Map<string, any>();
        const sortedMappings = [...mappingRes].sort((a, b) => {
      // Example: sort by depth of path or specific field priority
      const aDepth = a.externalFieldPath?.split('.').length || 0;
      const bDepth = b.externalFieldPath?.split('.').length || 0;
      return aDepth - bDepth; // Process parent paths first
    });
    for (const fd of fieldDicts) fieldDictMap.set(fd.id, fd);

    for (const record of sortedMappings) {
      const { fieldId, externalFieldPath, transformFnId, mappingConfig } = record;
      if (!externalFieldPath) continue;

      const targetPath = externalFieldPath;

      let value = this.extractValue(internalData, externalFieldPath);
      if (fieldId && value !== undefined && value !== null && value !== "") {
        const fieldDict = fieldDictMap.get(fieldId);
        if (fieldDict?.dataTypeId) {
          const kvResp: any = await this.grpcService.verify(
            "api_engine",
            "getApiEngineKeyValueStore",
            { id: fieldDict.dataTypeId },
            "getApiEngineKeyValueStore",
            { returnData: true }
          );
          const dataTypeCode = kvResp?.code || kvResp?.keyName;
          if (dataTypeCode && !validateDataType(value, dataTypeCode)) {
            return ResponseFactory.badRequest(
              `Datatype validation failed for field "${targetPath}". Expected ${dataTypeCode}, received: ${JSON.stringify(value)}`
            );
          }
        }
      }

      value = await resolveBySourceType(value, mappingConfig, this.grpcService, this.validator, targetPath);

      if (transformFnId) {
        const fnResp: any = await this.grpcService.verify(
          "api_engine",
          "getTransformFnDictionary",
          { id: transformFnId },
          "TransformFnDictionary",
          { returnData: true }
        );
        if (fnResp?.code) value = await this.dataTransformer.transform(value, fnResp.code, {});
      }
      this.setNestedValue(output, targetPath, value ?? "");
      consumedPaths.add(externalFieldPath);
      consumedPaths.add(targetPath);
    }

    return output;
  }
}
