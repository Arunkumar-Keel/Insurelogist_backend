import { getValue, normalizeFieldPath } from "./utils/path-utils";
import { validateDataType } from "./utils/datatype.handler";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import {  resolveBySourceType } from "./utils/generation-type.resolver";
import { ValidationHandler } from "../validation-handler/validation.handler";
import { ResponseFactory } from "@app/shared";

export class MappingHandler {
  constructor(
    private readonly dataTransformer: DataTransformerService,
    private readonly grpcService: DynamicGrpcValidationService,
    private readonly validator: ValidationHandler
  ) { }

  // async applyMappings(
  //   internalData: any,
  //   mappingRes: any[],
  //   fieldDicts: any[],
  //   schema: any
  // ) {
  //   const output: any = {};


  //   const consumedPaths = new Set<string>();

  //   const fieldDictMap = new Map<string, any>();
  //   for (const fd of fieldDicts) {
  //     fieldDictMap.set(fd.id, fd);
  //   }

  //   for (const record of mappingRes) {
  //     const { fieldId, externalFieldPath, transformFnId, mappingConfig } = record;

  //     if (!externalFieldPath) continue;

  //     let targetPath = externalFieldPath;

  //     let value;

  //     if (fieldId) {
  //       const externalKey = externalFieldPath.split('.').at(-1)?.toLowerCase();

  //       const parentPath = externalFieldPath.includes('.') ? externalFieldPath.split('.').slice(0, -1).join('.') : '';
  //       let parentObj = getValue(internalData, parentPath);

  //       if (!parentObj) {
  //         const findNested = (obj: any): any => {
  //           if (!obj || typeof obj !== 'object') return undefined;
  //           if (externalKey && Object.keys(obj).some(k => k.toLowerCase() === externalKey)) return obj;
  //           for (const key of Object.keys(obj)) {
  //             const val = findNested(obj[key]);
  //             if (val) return val;
  //           }
  //           return undefined;
  //         };
  //         parentObj = findNested(internalData);
  //       }

  //       if (parentObj && typeof parentObj === 'object') {
  //         const exactKey = Object.keys(parentObj).find(k => k.toLowerCase() === externalKey);
  //         if (exactKey) {
  //           value = parentObj[exactKey];
  //         } else {
  //           const fuzzyKey = Object.keys(parentObj).find(
  //             k => externalKey?.includes(k.toLowerCase()) || k.toLowerCase().includes(externalKey || '')
  //           );
  //           value = fuzzyKey ? parentObj[fuzzyKey] : undefined;
  //         }
  //       }
  //     } else {
  //       const externalKey = externalFieldPath.split('.').at(-1)?.toLowerCase();

  //       const findNested = (obj: any): any => {
  //         if (!obj || typeof obj !== 'object') return undefined;
  //         if (Object.keys(obj).some(k => k.toLowerCase() === externalKey)) return obj;
  //         for (const key of Object.keys(obj)) {
  //           const val = findNested(obj[key]);
  //           if (val) return val;
  //         }
  //         return undefined;
  //       };

  //       const parentObj = findNested(internalData);

  //       if (parentObj) {
  //         const exactKey = Object.keys(parentObj).find(k => k.toLowerCase() === externalKey);
  //         value = exactKey ? parentObj[exactKey] : undefined;
  //       } else {
  //         const normalizedPath = normalizeFieldPath(externalFieldPath, internalData);
  //         value = getValue(internalData, normalizedPath);
  //       }
  //     }


  //     value = await resolveByGenerationType(
  //       value,
  //       mappingConfig,
  //       this.grpcService,
  //       this.validator,
  //       targetPath
  //     );

  //     if (transformFnId) {
  //       const fnResp: any = await this.grpcService.verify(
  //         "api_engine",
  //         "getTransformFnDictionary",
  //         { id: transformFnId },
  //         "TransformFnDictionary",
  //         { returnData: true }
  //       );

  //       if (fnResp?.code) {
  //         value = await this.dataTransformer.transform(value, fnResp.code, {});
  //       }
  //     }

  //     this.setNestedValue(output, targetPath, value ?? "");

  //     consumedPaths.add(externalFieldPath);
  //     consumedPaths.add(targetPath);
  //   }



  //   return output;
  // }

async applyMappings(
  internalData: any,
  mappingRes: any[],
  fieldDicts: any[],
  schema: any
) {
  const output: any = {};

  const consumedPaths = new Set<string>();

  // FieldDictionary map
  const fieldDictMap = new Map<string, any>();
  for (const fd of fieldDicts) {
    fieldDictMap.set(fd.id, fd);
  }

  for (const record of mappingRes) {
    const { fieldId, externalFieldPath, transformFnId, mappingConfig } = record;

    if (!externalFieldPath) continue;

    const targetPath = externalFieldPath;
    let value: any;

    /* =========================
       VALUE EXTRACTION
    ========================== */
    if (fieldId) {
      const externalKey = externalFieldPath.split(".").at(-1)?.toLowerCase();

      const parentPath = externalFieldPath.includes(".")
        ? externalFieldPath.split(".").slice(0, -1).join(".")
        : "";

      let parentObj = getValue(internalData, parentPath);

      if (!parentObj) {
        const findNested = (obj: any): any => {
          if (!obj || typeof obj !== "object") return undefined;
          if (
            externalKey &&
            Object.keys(obj).some((k) => k.toLowerCase() === externalKey)
          ) {
            return obj;
          }
          for (const key of Object.keys(obj)) {
            const val = findNested(obj[key]);
            if (val) return val;
          }
          return undefined;
        };
        parentObj = findNested(internalData);
      }

      if (parentObj && typeof parentObj === "object") {
        const exactKey = Object.keys(parentObj).find(
          (k) => k.toLowerCase() === externalKey
        );

        if (exactKey) {
          value = parentObj[exactKey];
        } else {
          const fuzzyKey = Object.keys(parentObj).find(
            (k) =>
              externalKey?.includes(k.toLowerCase()) ||
              k.toLowerCase().includes(externalKey || "")
          );
          value = fuzzyKey ? parentObj[fuzzyKey] : undefined;
        }
      }
    } else {
      const externalKey = externalFieldPath.split(".").at(-1)?.toLowerCase();

      const findNested = (obj: any): any => {
        if (!obj || typeof obj !== "object") return undefined;
        if (
          Object.keys(obj).some((k) => k.toLowerCase() === externalKey)
        ) {
          return obj;
        }
        for (const key of Object.keys(obj)) {
          const val = findNested(obj[key]);
          if (val) return val;
        }
        return undefined;
      };

      const parentObj = findNested(internalData);

      if (parentObj) {
        const exactKey = Object.keys(parentObj).find(
          (k) => k.toLowerCase() === externalKey
        );
        value = exactKey ? parentObj[exactKey] : undefined;
      } else {
        const normalizedPath = normalizeFieldPath(
          externalFieldPath,
          internalData
        );
        value = getValue(internalData, normalizedPath);
      }
    }

    /* =========================
       DATATYPE CHECK (FIRST)
       Only if fieldId exists
    ========================== */
    if (fieldId) {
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

       if (dataTypeCode && value !== undefined && value !== null && value !== "") {
  if (!validateDataType(value, dataTypeCode)) {
    return ResponseFactory.badRequest(
      `Datatype validation failed for field "${targetPath}". ` +
      `Expected ${dataTypeCode}, but received value: ${JSON.stringify(value)}`
    );
  }
}

      }
    }

    /* =========================
       GENERATION LOGIC
    ========================== */
    value = await resolveBySourceType(
      value,
      mappingConfig,
      this.grpcService,
      this.validator,
      targetPath
    );

    /* =========================
       TRANSFORM FUNCTION
    ========================== */
    // if (transformFnId) {
    //   const fnResp: any = await this.grpcService.verify(
    //     "api_engine",
    //     "getTransformFnDictionary",
    //     { id: transformFnId },
    //     "TransformFnDictionary",
    //     { returnData: true }
    //   );

    //   if (fnResp?.code) {
    //     value = await this.dataTransformer.transform(value, fnResp.code, {});
    //   }
    // }

    /* =========================
       SET OUTPUT
    ========================== */
    this.setNestedValue(output, targetPath, value ?? "");

    consumedPaths.add(externalFieldPath);
    consumedPaths.add(targetPath);
  }

  return output;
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
 

}
