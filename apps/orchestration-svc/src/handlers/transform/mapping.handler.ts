/**
 * MAPPING HANDLER
 * Applies field mappings to internal data
 * Handles both scalar and array mappings
 */

import { getValue, normalizeFieldPath, setValue } from "./utils/path-utils";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { resolveBySourceType } from "./utils/generation-type.resolver";
import { ValidationHandler } from "../validation-handler/validation.handler";
import { validateConstraints, isEmpty } from "./utils/datatype.handler";

export class MappingHandler {
  constructor(
    private readonly dataTransformer: DataTransformerService,
    private readonly grpcService: DynamicGrpcValidationService,
    private readonly validator: ValidationHandler,
    private readonly fileUploadService?: {
      readFileAsBuffer(storageKey: string): Promise<Buffer>;
      uploadBuffer?(
        buffer: Buffer,
        filename: string,
        mimetype?: string,
        pathEnvKey?: string,
        isPublic?: boolean,
        exactFilename?: boolean,
      ): Promise<any>;
    },
  ) { }


  /**
     * Extract value from internal data using multiple strategies
     *
     * If fieldId is present → resolve ONLY from fieldDict.name (deliberate mapping)
     * If no fieldId → Strategy 1: Direct path, Strategy 2: Normalized path,
     *                 Strategy 3: Field dict name, Strategy 4: Recursive search
     */
  private extractValue(
    internalData: any,
    externalFieldPath: string,
    fieldDict?: any,
    hasFieldId?: boolean
  ): any {
    // ── fieldId present: resolve ONLY from fieldDict.name ─────────────────
    // Deliberate mapping — do NOT fall through to path/recursive search
    // This prevents bleeding values across unrelated fields
    if (hasFieldId) {
      if (fieldDict?.name) {
        const value = internalData[fieldDict.name];
        if (value !== undefined) {
          // console.log(
          //   `[VALUE EXTRACTION] Found via fieldDict.name: ${fieldDict.name}`
          // );
        } else {
          // console.log(
          //   `[VALUE EXTRACTION] fieldDict.name key not found in internalData: ${fieldDict.name}`
          // );
        }
        return value;
      }
      // console.log(
      //   `[VALUE EXTRACTION] fieldId present but no fieldDict.name available`
      // );
      return undefined;
    }

    // ── No fieldId: multi-strategy extraction ─────────────────────────────

    // Strategy 1: Direct path lookup
    let value = getValue(internalData, externalFieldPath);
    if (value !== undefined) {
      // console.log(
      //   `[VALUE EXTRACTION] Found via direct path: ${externalFieldPath}`
      // );
      return value;
    }

    // Strategy 2: Normalized path (case-insensitive fallback)
    const normalizedPath = normalizeFieldPath(externalFieldPath, internalData);
    if (normalizedPath !== externalFieldPath) {
      value = getValue(internalData, normalizedPath);
      if (value !== undefined) {
        // console.log(
        //   `[VALUE EXTRACTION] Found via normalized path: ${externalFieldPath} → ${normalizedPath}`
        // );
        return value;
      }
    }

    // Strategy 3: Field dictionary name lookup
    if (fieldDict?.name) {
      value = internalData[fieldDict.name];
      if (value !== undefined) {
        // console.log(
        //   `[VALUE EXTRACTION] Found via field dictionary name: ${fieldDict.name}`
        // );
        return value;
      }
    }

    // Strategy 4: Recursive search by last key
    const lastKey = externalFieldPath.split(".").at(-1) || "";
    if (lastKey) {
      value = this.findValueRecursive(internalData, lastKey);
      if (value !== undefined) {

        return value;
      }
    }

    return undefined;
  }


  /**
   * Recursively search for a key (case-insensitive) in nested object/array
   */
  private findValueRecursive(obj: any, key: string): any {
    if (obj === null || obj === undefined) return undefined;

    // Handle arrays — search each item
    if (Array.isArray(obj)) {
      for (const item of obj) {
        const found = this.findValueRecursive(item, key);
        if (found !== undefined) return found;
      }
      return undefined;
    }

    // Handle objects
    if (typeof obj === "object") {
      // Case-insensitive exact key match
      const exactKey = Object.keys(obj).find(
        (k) => k.toLowerCase() === key.toLowerCase()
      );
      if (exactKey) return obj[exactKey];

      // Recurse into nested values
      for (const k of Object.keys(obj)) {
        const found = this.findValueRecursive(obj[k], key);
        if (found !== undefined) return found;
      }
    }

    return undefined;
  }

  /**
   * Set value at nested path, creating intermediate objects
   */
  /**
   * Set value at nested path, creating intermediate objects or arrays as needed.
   * Supports array index notation: "members[0].name"
   */
  private setNestedValue(obj: any, path: string, value: any): void {
    if (!path || obj == null) return;

    const parts = path.split(".");
    let current = obj;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      const arrayMatch = part.match(/^(.+)\[(\d+)\]$/);

      if (arrayMatch) {
        const key = arrayMatch[1];
        const index = parseInt(arrayMatch[2], 10);

        if (!current[key] || !Array.isArray(current[key])) {
          current[key] = [];
        }
        if (!current[key][index] || typeof current[key][index] !== "object") {
          current[key][index] = {};
        }
        current = current[key][index];
      } else {
        if (!current[part] || typeof current[part] !== "object") {
          current[part] = {};
        }
        current = current[part];
      }
    }

    const lastPart = parts[parts.length - 1];
    const arrayMatch = lastPart.match(/^(.+)\[(\d+)\]$/);

    if (arrayMatch) {
      const key = arrayMatch[1];
      const index = parseInt(arrayMatch[2], 10);

      if (!current[key] || !Array.isArray(current[key])) {
        current[key] = [];
      }
      current[key][index] = value;
    } else {
      current[lastPart] = value;
    }
  }


  /**
   * Apply all field mappings
   * Processes both scalar and array mappings
   */
  async applyMappings(
    internalData: any,
    mappingRes: any[],
    fieldDicts: any[]
  ): Promise<any> {
    const output: any = {};
    const fieldDictMap = new Map<string, any>();

    for (const fd of fieldDicts) {
      fieldDictMap.set(fd.id, fd);
    }

    console.log(`\n[MAPPING] Starting to apply ${mappingRes.length} mappings`);

    for (const record of mappingRes) {
      const { fieldId, externalFieldPath, transformFnId, mappingConfig } = record;

      if (!externalFieldPath) {
        // console.warn("[MAPPING] Skipping record with no externalFieldPath");
        continue;
      }

      try {
        const fieldDict = fieldDictMap.get(fieldId);
        const targetPath = externalFieldPath;

        // console.log(`\n[MAPPING] Processing: ${targetPath}${fieldId ? ` (fieldId: ${fieldId})` : ' (no fieldId)'}`);

        // ===== EXTRACT VALUE =====
        let value = this.extractValue(
          internalData,
          externalFieldPath,
          fieldDict,
          !!fieldId   // ← determines which extraction strategy to use
        );

        if (isEmpty(value)) {
          // console.log(`[MAPPING] Value is empty for ${targetPath}`);
        } else {
          // ===== VALIDATE CONSTRAINTS =====
          if (fieldDict?.constraints) {
            const validation = validateConstraints(
              value,
              fieldDict.constraints,
              fieldDict.label || fieldDict.name
            );
            if (!validation.valid) {
              // console.warn(`[MAPPING] Validation failed for ${targetPath}: ${validation.error}`);
              // Log and continue — do not fail entire mapping
            }
          }
        }

        // ===== RESOLVE BY SOURCE TYPE =====
        // console.log(`[MAPPING] Resolving source type for ${targetPath}`);
        value = await resolveBySourceType(
          value,
          mappingConfig,
          this.grpcService,
          this.validator,
          targetPath,
          internalData,
          this.fileUploadService,
        );
        // ===== APPLY TRANSFORMATION =====
        if (transformFnId) {
          // console.log(`[MAPPING] Applying transformation: ${transformFnId}`);
          const fnResp: any = await this.grpcService.verify(
            "api_engine",
            "getTransformFnDictionary",
            { id: transformFnId },
            "TransformFnDictionary",
            { returnData: true }
          );

          if (fnResp?.code && !(Array.isArray(value) && fnResp.code !== 'ARRAY_SAFE_CODE')) {
            value = await this.dataTransformer.transform(value, fnResp.code, {});
            // console.log(`[MAPPING] After transformation: ${JSON.stringify(value)}`);
          }
        }

        // ===== SET IN OUTPUT =====
        // opt-in: mappingConfig.omitIfEmpty = true -> leave the field (and its array element) out of the request.
        // mappingConfig can arrive as a JSON string or as an object, so normalise it first.
        let cfgObj: any = mappingConfig;
        if (typeof cfgObj === "string") {
          try { cfgObj = JSON.parse(cfgObj); } catch { cfgObj = null; }
        }
        if (
          cfgObj?.omitIfEmpty === true &&
          (value === undefined ||
            value === null ||
            (typeof value === "string" && value.trim() === ""))
        ) {
          continue;
        }

        this.setNestedValue(output, targetPath, value !== undefined ? value : "");
        // console.log(`[MAPPING] Set value at ${targetPath}`);

      } catch (error) {
        console.error(
          `[MAPPING ERROR] Failed to process ${record.externalFieldPath}:`,
          error
        );
        // Continue processing other mappings — one failure should not block the rest
      }
    }

    // console.log("\n[MAPPING] Completed successfully\n");
    return output;
  }
}
