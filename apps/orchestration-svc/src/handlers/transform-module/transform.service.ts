import { Injectable } from "@nestjs/common";
import { MappingHandler } from "../transform/mapping.handler";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { DataTransformerService } from "@app/shared/data-transformers/data-tranformer.service";
import { ValidationHandler } from "../validation-handler/validation.handler";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ArrayConfig, ResolvedData } from "./types/transform.types";
import { FieldDictionary, FieldMapping } from "./types/mapping.types";
import {
  buildNestedOverlay,
  reorderByOverlay,
} from "./common/schema-overlay.util";
import { isSafeError, safeCall } from "./common/safe-call.util";
import { resolveArrayField } from "./common/array-resolver.util";
import { DataDirectionService } from "./common/data-direction.service";
import { ArrayMappingHandler } from "../transform/array-mapping.handler";
import { FileUploadService } from "@app/shared/uploads/file-upload/file-upload.service";

// ─────────────────────────────────────────────────────────────────────────────
// PATH UTILITIES
// ─────────────────────────────────────────────────────────────────────────────

/** Read a dot-path from an object, stripping [*] and [0] notation */
function getPath(obj: any, path: string): any {
  if (!path || obj == null) return undefined;
  const segments = path
    .replace(/\[\*\]/g, "")
    .replace(/\[\d+\]/g, "")
    .split(".")
    .filter(Boolean);
  return segments.reduce(
    (acc: any, key: string) => (acc != null ? acc[key] : undefined),
    obj,
  );
}

/** Write a value to a dot-path in an object, creating intermediate objects */
function setPath(obj: Record<string, any>, path: string, value: any): void {
  const segments = path.split(".").filter(Boolean);
  let cur: any = obj;
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i];
    if (cur[seg] == null || typeof cur[seg] !== "object") cur[seg] = {};
    cur = cur[seg];
  }
  cur[segments[segments.length - 1]] = value;
}

/** Parse arrayMetadata — may be string JSON or object. Returns null if absent. */
function parseArrayMeta(mapping: FieldMapping): Record<string, any> | null {
  try {
    const raw =
      (mapping as any).arrayMetadata ?? (mapping as any).array_metadata;
    if (!raw) return null;
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
}

/**
 * Split "InsuredDetailsList[*].PreExistingDisease.IsExistingIllness"
 * → { arrayKey: "InsuredDetailsList", itemPath: "PreExistingDisease.IsExistingIllness" }
 */
function splitArrayPath(externalFieldPath: string): {
  arrayKey: string;
  itemPath: string;
} {
  const bracketIdx = externalFieldPath.indexOf("[*]");
  if (bracketIdx === -1) return { arrayKey: externalFieldPath, itemPath: "" };
  const arrayKey = externalFieldPath.slice(0, bracketIdx);
  const after = externalFieldPath.slice(bracketIdx + 3);
  const itemPath = after.startsWith(".") ? after.slice(1) : after;
  return { arrayKey, itemPath };
}

/** Count how many [*] appear in a path */
function countStars(path: string): number {
  return (path.match(/\[\*\]/g) ?? []).length;
}

/** Remove the first "SomeArray[*]." prefix from a path */
function stripFirstStar(path: string): string {
  const idx = path.indexOf("[*]");
  if (idx === -1) return path;
  const after = path.slice(idx + 3);
  return after.startsWith(".") ? after.slice(1) : after;
}

/**
 * Flatten one level of nesting so resolvers can access nested properties
 * by their leaf name directly.
 * e.g. { memberDetails: { gender: "M" } } → { memberDetails: {...}, gender: "M" }
 */
function flattenOneLevel(obj: any): Record<string, any> {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
  const flat: Record<string, any> = { ...obj };
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      Object.assign(flat, v);
    }
  }
  return flat;
}

/**
 * For USER_INPUT array field mappings: inject sourcePath derived from
 * arrayMetadata.genericItemPath so the resolver knows which key to read
 * from itemContext.
 *
 * Only patches USER_INPUT configs that have no sourcePath already.
 * All other sourceTypes (STATIC_VALUE, CONDITIONAL_LOGIC, MASTER_TABLE_LOOKUP,
 * COMPUTED_FIELD, DATE_ARITHMETIC) are returned completely unchanged.
 */
function injectSourcePathIfNeeded(
  fm: FieldMapping,
  itemContext: Record<string, any>,
): FieldMapping {
  let config: any;
  try {
    const raw = (fm as any).mappingConfig ?? (fm as any).mapping_config ?? "{}";
    config = typeof raw === "string" ? JSON.parse(raw) : { ...raw };
  } catch {
    return fm;
  }

  if (config.sourceType !== "USER_INPUT" || config.sourcePath) {
    return fm;
  }

  const meta = parseArrayMeta(fm);
  if (!meta?.genericItemPath) {
    return fm;
  }

  const fullPath = meta.genericItemPath as string;
  const leafKey = fullPath.split(".").pop() ?? fullPath;

  const sourcePath =
    getPath(itemContext, fullPath) !== undefined ? fullPath : leafKey;

  return {
    ...fm,
    mappingConfig: JSON.stringify({ ...config, sourcePath }),
  } as any;
}

// ─────────────────────────────────────────────────────────────────────────────
// CLASSIFICATION
// ─────────────────────────────────────────────────────────────────────────────

/** Motor-style: arrayMetadata has parentArrayPath (old nested-loop motor pattern) */
/** Motor-style: arrayMetadata has parentArrayPath OR uses __root_array */
function isMotorStyleArray(mapping: FieldMapping): boolean {
  const meta = parseArrayMeta(mapping);
  return !!meta?.parentArrayPath || meta?.genericArrayPath === "__root_array";
}

/** Health-style: externalFieldPath contains [*] */
function isHealthStyleArray(mapping: FieldMapping): boolean {
  const path = (mapping as any).externalFieldPath ?? "";
  return typeof path === "string" && path.includes("[*]");
}

// ─────────────────────────────────────────────────────────────────────────────
// SOURCE ARRAY INFERENCE
// ─────────────────────────────────────────────────────────────────────────────

function resolveSourceArrayPath(
  arrayKey: string,
  meta: Record<string, any> | null,
  context: Record<string, any>,
): string {
  if (meta?.genericArrayPath) return meta.genericArrayPath;
  if (meta?.externalArrayPath) return meta.externalArrayPath;

  const candidates = collectArrayPaths(context);
  const keyLower = arrayKey.toLowerCase();

  let best = "";
  let bestScore = -1;

  for (const candidate of candidates) {
    const candLower = candidate.toLowerCase();
    const candLeaf = candLower.split(".").pop() ?? "";
    let score = 0;

    if (candLower === keyLower) score = 100;
    else if (candLower.endsWith("." + keyLower)) score = 90;
    else if (keyLower.includes("insured") && candLeaf.includes("member"))
      score = 80;
    else if (keyLower.includes("member") && candLeaf.includes("member"))
      score = 80;
    else if (keyLower.includes("premium") && candLeaf.includes("premium"))
      score = 80;
    else if (keyLower.includes("discount") && candLeaf.includes("discount"))
      score = 80;
    else if (keyLower.includes("cover") && candLeaf.includes("cover"))
      score = 80;
    else if (candLower.includes(keyLower) || keyLower.includes(candLeaf))
      score = 60;

    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  if (best && bestScore > 0) {
    console.log(
      `[ARRAY] Inferred source "${best}" (score=${bestScore}) for "${arrayKey}"`,
    );
    return best;
  }

  console.warn(
    `[ARRAY] Could not infer source array for "${arrayKey}" — will produce []`,
  );
  return "";
}

function collectArrayPaths(
  obj: any,
  prefix = "",
  visited = new Set<any>(),
): string[] {
  if (!obj || typeof obj !== "object" || visited.has(obj)) return [];
  visited.add(obj);
  const paths: string[] = [];

  if (Array.isArray(obj)) {
    if (prefix) paths.push(prefix);
    return paths;
  }

  for (const [key, val] of Object.entries(obj)) {
    const fullPath = prefix ? `${prefix}.${key}` : key;
    if (Array.isArray(val)) {
      paths.push(fullPath);
    } else if (val && typeof val === "object") {
      paths.push(...collectArrayPaths(val, fullPath, visited));
    }
  }
  return paths;
}

// ─────────────────────────────────────────────────────────────────────────────
// SINGLE FIELD RESOLVER
// ─────────────────────────────────────────────────────────────────────────────

async function resolveOneField(
  fm: FieldMapping,
  itemPath: string,
  itemContext: Record<string, any>,
  fieldDicts: FieldDictionary[],
  mappingHandler: MappingHandler,
): Promise<any> {
  const safeKey = "__f__" + itemPath.replace(/[^a-zA-Z0-9]/g, "_");

  const syntheticMapping: FieldMapping = {
    ...fm,
    externalFieldPath: safeKey,
    isArrayMapping: false,
  };

  try {
    const resolved = await mappingHandler.applyMappings(
      itemContext,
      [syntheticMapping],
      fieldDicts,
    );
    return resolved[safeKey];
  } catch (err) {
    console.warn(`[ARRAY FIELD] Error resolving "${itemPath}":`, err);
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GENERIC ARRAY PROCESSOR
// ─────────────────────────────────────────────────────────────────────────────

interface ArrayGroup {
  arrayKey: string;
  genericArrayPath: string;
  iterationType: "FLAT" | "NESTED_LOOP" | "GROUPED";
  nestedGenericArrayPath?: string;
  nestedExternalArrayPath?: string;
  fieldMappings: FieldMapping[];
}

async function processGenericArrayMappings(
  arrayMappings: FieldMapping[],
  mappingContext: Record<string, any>,
  fieldDicts: FieldDictionary[],
  mappingHandler: MappingHandler,
): Promise<Record<string, any>> {
  if (!arrayMappings.length) return {};

  const groups = new Map<string, ArrayGroup>();

  for (const mapping of arrayMappings) {
    const path = (mapping as any).externalFieldPath ?? "";
    if (!path.includes("[*]")) continue;

    const { arrayKey } = splitArrayPath(path);
    if (!arrayKey) continue;

    if (!groups.has(arrayKey)) {
      const meta = parseArrayMeta(mapping);
      const genericArrayPath = resolveSourceArrayPath(
        arrayKey,
        meta,
        mappingContext,
      );

      groups.set(arrayKey, {
        arrayKey,
        genericArrayPath,
        iterationType: (meta?.iterationType as any) ?? "FLAT",
        nestedGenericArrayPath: meta?.nestedGenericArrayPath,
        nestedExternalArrayPath: meta?.nestedExternalArrayPath,
        fieldMappings: [],
      });
    }

    groups.get(arrayKey)!.fieldMappings.push(mapping);
  }

  const output: Record<string, any> = {};

  for (const group of groups.values()) {
    const sourceArray = group.genericArrayPath
      ? getPath(mappingContext, group.genericArrayPath)
      : null;

    if (!Array.isArray(sourceArray) || sourceArray.length === 0) {
      console.warn(
        `[ARRAY] "${group.genericArrayPath}" not found or empty — [] for "${group.arrayKey}"`,
      );
      output[group.arrayKey] = [];
      continue;
    }

    console.log(
      `[ARRAY] Building "${group.arrayKey}" (${group.iterationType}) ` +
        `from "${group.genericArrayPath}" — ` +
        `${sourceArray.length} items, ${group.fieldMappings.length} fields`,
    );

    const useNested =
      group.iterationType === "NESTED_LOOP" && group.nestedGenericArrayPath;

    output[group.arrayKey] = useNested
      ? await processNestedLoopGroup(
          group,
          sourceArray,
          mappingContext,
          fieldDicts,
          mappingHandler,
        )
      : await processFlatGroup(
          group,
          sourceArray,
          mappingContext,
          fieldDicts,
          mappingHandler,
        );

    console.log(
      `[ARRAY] "${group.arrayKey}" — ${output[group.arrayKey].length} rows built`,
    );
  }

  return output;
}

// ── FLAT: one output object per source item ───────────────────────────────────

async function processFlatGroup(
  group: ArrayGroup,
  sourceArray: any[],
  globalContext: Record<string, any>,
  fieldDicts: FieldDictionary[],
  mappingHandler: MappingHandler,
): Promise<any[]> {
  const result: any[] = [];

  for (let idx = 0; idx < sourceArray.length; idx++) {
    const sourceItem = sourceArray[idx];

    const itemContext: Record<string, any> = {
      ...globalContext,
      ...flattenOneLevel(sourceItem),
      _sourceItem: sourceItem,
      _arrayIndex: idx,
    };

    const outputItem: Record<string, any> = {};

    for (const fm of group.fieldMappings) {
      const fmPath = (fm as any).externalFieldPath ?? "";
      if (countStars(fmPath) !== 1) continue;
      const { itemPath } = splitArrayPath(fmPath);
      if (!itemPath) continue;

      const patchedFm = injectSourcePathIfNeeded(fm, itemContext);
      const value = await resolveOneField(
        patchedFm,
        itemPath,
        itemContext,
        fieldDicts,
        mappingHandler,
      );
      setPath(outputItem, itemPath, value);
    }

    result.push(outputItem);
  }

  return result;
}

// ── NESTED_LOOP: parent + child array per parent ──────────────────────────────

async function processNestedLoopGroup(
  group: ArrayGroup,
  sourceArray: any[],
  globalContext: Record<string, any>,
  fieldDicts: FieldDictionary[],
  mappingHandler: MappingHandler,
): Promise<any[]> {
  const result: any[] = [];

  const parentFields = group.fieldMappings.filter(
    (fm) => countStars((fm as any).externalFieldPath ?? "") === 1,
  );
  const childFields = group.fieldMappings.filter(
    (fm) => countStars((fm as any).externalFieldPath ?? "") > 1,
  );

  for (let pIdx = 0; pIdx < sourceArray.length; pIdx++) {
    const parentItem = sourceArray[pIdx];

    const parentContext: Record<string, any> = {
      ...globalContext,
      ...flattenOneLevel(parentItem),
      _sourceItem: parentItem,
      _arrayIndex: pIdx,
    };

    const parentOutput: Record<string, any> = {};

    for (const fm of parentFields) {
      const fmPath = (fm as any).externalFieldPath ?? "";
      const { itemPath } = splitArrayPath(fmPath);
      if (!itemPath) continue;

      const patchedFm = injectSourcePathIfNeeded(fm, parentContext);
      const value = await resolveOneField(
        patchedFm,
        itemPath,
        parentContext,
        fieldDicts,
        mappingHandler,
      );
      setPath(parentOutput, itemPath, value);
    }

    if (childFields.length > 0 && group.nestedGenericArrayPath) {
      const childArray = getPath(parentItem, group.nestedGenericArrayPath);
      const childKey = group.nestedExternalArrayPath ?? "items";
      parentOutput[childKey] = [];

      if (Array.isArray(childArray)) {
        for (let cIdx = 0; cIdx < childArray.length; cIdx++) {
          const childItem = childArray[cIdx];

          const childContext: Record<string, any> = {
            ...parentContext,
            ...flattenOneLevel(childItem),
            _childItem: childItem,
            _childIndex: cIdx,
          };

          const childOutput: Record<string, any> = {};
          for (const fm of childFields) {
            const fmPath = (fm as any).externalFieldPath ?? "";
            const stripped = stripFirstStar(fmPath);
            const { itemPath } = splitArrayPath(stripped);
            if (!itemPath) continue;

            const patchedFm = injectSourcePathIfNeeded(fm, childContext);
            const value = await resolveOneField(
              patchedFm,
              itemPath,
              childContext,
              fieldDicts,
              mappingHandler,
            );
            setPath(childOutput, itemPath, value);
          }
          parentOutput[childKey].push(childOutput);
        }
      }
    }

    result.push(parentOutput);
  }

  return result;
}
// ─────────────────────────────────────────────────────────────────────────────
// MOTOR ARRAY PROCESSOR
// ─────────────────────────────────────────────────────────────────────────────

interface MotorArrayGroup {
  arrayKey: string;
  genericArrayPath: string;
  iterationType: "FLAT" | "NESTED_LOOP" | "GROUPED";
  nestedGenericArrayPath?: string;
  nestedExternalArrayPath?: string;
  fieldMappings: FieldMapping[];
}

async function processMotorArrayMappings(
  arrayMappings: FieldMapping[],
  mappingContext: Record<string, any>,
  fieldDicts: FieldDictionary[],
  mappingHandler: MappingHandler,
): Promise<Record<string, any>> {
  if (!arrayMappings.length) return {};

  const groups = new Map<string, MotorArrayGroup>();

  for (const mapping of arrayMappings) {
    const path = (mapping as any).externalFieldPath ?? "";
    if (!path.includes("[*]")) continue;

    const { arrayKey } = splitArrayPath(path);
    if (!arrayKey) continue;

    const meta = parseArrayMeta(mapping);
    
    const isNested = meta?.iterationType === "NESTED_LOOP";
    const childPath = isNested ? (meta?.nestedGenericArrayPath ?? meta?.childArrayPath) : null;
    const groupKey = childPath ? `${arrayKey}.${childPath}` : arrayKey;

    if (!groups.has(groupKey)) {
      let genericArrayPath = meta?.genericArrayPath === "__root_array" 
        ? "__root_array" 
        : resolveSourceArrayPath(arrayKey, meta, mappingContext);

      if (isNested && genericArrayPath !== "__root_array") {
        genericArrayPath = "__root_array";
      }

      groups.set(groupKey, {
        arrayKey,
        genericArrayPath,
        iterationType: (meta?.iterationType as any) ?? "FLAT",
        nestedGenericArrayPath: meta?.nestedGenericArrayPath ?? meta?.childArrayPath,
        nestedExternalArrayPath: meta?.nestedExternalArrayPath ?? meta?.nestedGenericArrayPath ?? meta?.childArrayPath,
        fieldMappings: [],
      });
    }

    groups.get(groupKey)!.fieldMappings.push(mapping);
  }

  const output: Record<string, any> = {};

  for (const [groupKey, group] of groups.entries()) {
    let sourceArray: any[] | null = null;

    if (group.genericArrayPath === "__root_array") {
      sourceArray = [mappingContext];
    } else if (group.genericArrayPath) {
      const raw = getPath(mappingContext, group.genericArrayPath);
      sourceArray = Array.isArray(raw) ? raw : raw != null ? [raw] : null;
    }

    if (!sourceArray || sourceArray.length === 0) {
      if (!output[group.arrayKey]) output[group.arrayKey] = [];
      continue;
    }

    const useNested = group.iterationType === "NESTED_LOOP" && group.nestedGenericArrayPath;
    const processedResult = useNested
      ? await processMotorNestedLoopGroup(group, sourceArray, mappingContext, fieldDicts, mappingHandler)
      : await processMotorFlatGroup(group, sourceArray, mappingContext, fieldDicts, mappingHandler);

    if (useNested) {
      if (!output[group.arrayKey]) {
        output[group.arrayKey] = processedResult;
      } else {
        for (let i = 0; i < processedResult.length; i++) {
          if (!output[group.arrayKey][i]) output[group.arrayKey][i] = {};
          const nestedKey = group.nestedExternalArrayPath ?? group.nestedGenericArrayPath ?? 'items';
          output[group.arrayKey][i][nestedKey] = processedResult[i][nestedKey];
        }
      }
    } else {
      output[group.arrayKey] = processedResult;
    }
  }

  return output;
}

async function processMotorFlatGroup(
  group: MotorArrayGroup,
  sourceArray: any[],
  globalContext: Record<string, any>,
  fieldDicts: FieldDictionary[],
  mappingHandler: MappingHandler,
): Promise<any[]> {
  const result: any[] = [];

  for (let idx = 0; idx < sourceArray.length; idx++) {
    const sourceItem = sourceArray[idx];
    const isRootItem = sourceItem === globalContext;
    
    const itemContext = isRootItem
      ? { ...globalContext, _arrayIndex: idx }
      : { ...globalContext, ...flattenOneLevel(sourceItem), _arrayIndex: idx };

    const outputItem: Record<string, any> = {};

    for (const fm of group.fieldMappings) {
      const fmPath = (fm as any).externalFieldPath ?? "";
      if (countStars(fmPath) !== 1) continue;
      const { itemPath } = splitArrayPath(fmPath);
      if (!itemPath) continue;

      const patchedFm = injectSourcePathIfNeeded(fm, itemContext);
      const value = await resolveOneField(patchedFm, itemPath, itemContext, fieldDicts, mappingHandler);
      setPath(outputItem, itemPath, value);
    }

    result.push(outputItem);
  }

  return result;
}

async function processMotorNestedLoopGroup(
  group: MotorArrayGroup,
  sourceArray: any[],
  globalContext: Record<string, any>,
  fieldDicts: FieldDictionary[],
  mappingHandler: MappingHandler,
): Promise<any[]> {
  const result: any[] = [];

  const parentFields = group.fieldMappings.filter(
    (fm) => countStars((fm as any).externalFieldPath ?? "") === 1,
  );
  const childFields = group.fieldMappings.filter(
    (fm) => countStars((fm as any).externalFieldPath ?? "") > 1,
  );

  for (let pIdx = 0; pIdx < sourceArray.length; pIdx++) {
    const parentItem = sourceArray[pIdx];
    const isRootItem = parentItem === globalContext;

    const parentContext = isRootItem
      ? { ...globalContext, _arrayIndex: pIdx }
      : { ...globalContext, ...flattenOneLevel(parentItem), _arrayIndex: pIdx };

    const parentOutput: Record<string, any> = {};

    for (const fm of parentFields) {
      const fmPath = (fm as any).externalFieldPath ?? "";
      const { itemPath } = splitArrayPath(fmPath);
      if (!itemPath) continue;

      const patchedFm = injectSourcePathIfNeeded(fm, parentContext);
      const value = await resolveOneField(patchedFm, itemPath, parentContext, fieldDicts, mappingHandler);
      setPath(parentOutput, itemPath, value);
    }

    if (childFields.length > 0 && group.nestedGenericArrayPath) {
      let childArray = getPath(parentItem, group.nestedGenericArrayPath);
      const childKey = group.nestedExternalArrayPath ?? group.nestedGenericArrayPath ?? "items";
      
      if (!Array.isArray(childArray) || childArray.length === 0) {
        childArray = [{}];
      }
      
      parentOutput[childKey] = [];

      for (let cIdx = 0; cIdx < childArray.length; cIdx++) {
        const childItem = childArray[cIdx];

        const childContext = {
          ...parentContext,
          ...flattenOneLevel(childItem),
          _childIndex: cIdx,
        };

        const childOutput: Record<string, any> = {};
        for (const fm of childFields) {
          const fmPath = (fm as any).externalFieldPath ?? "";
          const stripped = stripFirstStar(fmPath);
          const { itemPath } = splitArrayPath(stripped);
          if (!itemPath) continue;

          const patchedFm = injectSourcePathIfNeeded(fm, childContext);
          const value = await resolveOneField(patchedFm, itemPath, childContext, fieldDicts, mappingHandler);
          setPath(childOutput, itemPath, value);
        }
        parentOutput[childKey].push(childOutput);
      }
    }

    result.push(parentOutput);
  }

  return result;
}
// ─────────────────────────────────────────────────────────────────────────────
// TRANSFORM SERVICE
// ─────────────────────────────────────────────────────────────────────────────

@Injectable()
export class TransformService {
  private mappingHandler: MappingHandler;

  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly dataTransformer: DataTransformerService,
    private readonly validator: ValidationHandler,
    private readonly repo: RepositoryService,
    private readonly dataDirectionService: DataDirectionService,
    private readonly fileUploadService: FileUploadService,
    
  ) {
    this.mappingHandler = new MappingHandler(
      this.dataTransformer,
      this.grpc,
      this.validator,
    );
  }

  private getSchema = (id: string) =>
    this.grpc.verify("api_engine", "GetSchema", { id }, "schema", {
      returnData: true,
    });

  private getInsurerRegistry = (id: string) =>
    this.grpc.verify(
      "api_engine",
      "GetInsurerRegistry",
      { id },
      "InsurerRegistry",
      { returnData: true },
    );

  private getFieldDictionary = (id: string) =>
    this.grpc.verify(
      "api_engine",
      "getFieldDictionary",
      { id },
      "FieldDictionary",
      { returnData: true },
    );

  private getFieldMapping = (
    iRegistryId: string,
    apiCategoryId: string,
    dataDirectionId: string,
    gSubProductId?: string,
  ) =>
    this.grpc.verify(
      "api_engine",
      "getFieldMap",
      {
        iRegistryId,
        apiCategoryId,
        dataDirectionId,
        ...(gSubProductId ? { gSubProductId } : {}),
      },
      "getFieldMapping",
      { returnData: true },
    );

  private fetchApiSchema = (
    schemaId: string,
    apiCategoryId: string,
    direction: "request" | "response",
  ) => {
    if (direction === "response") {
      return this.grpc.verify(
        "api_engine",
        "getApiSchemaResponse",
        { responseSchemaId: schemaId, apiCategoryId },
        "apiOperation",
        { returnData: true },
      );
    }

    return this.grpc.verify(
      "api_engine",
      "getApiSchema",
      { requestSchemaId: schemaId, apiCategoryId },
      "apiOperation",
      { returnData: true },
    );
  };

  private getSchemaOverlay = (baseSchemaId: string, iRegistryId: string) =>
    this.grpc.verify(
      "api_engine",
      "GetSchemaOverlayTransform",
      { baseSchemaId, iRegistryId },
      "schemaOverlay",
      { returnData: true },
    );

  async transformData(internalData: any, mappings: any) {

    const workflowInstance = (await this.repo.findActiveById(
      "workflowInstance",
      mappings?.workflowInstanceId,
    )) as any;
    const contextData: Record<string, any> = {
      ...(workflowInstance?.contextData ?? {}),
      ...internalData,
    };
    const insurer = await this.getInsurerRegistry(mappings.iRegistryId);
    const gInsurerId: string = insurer?.insurerRegistry?.gInsurerId;
     const gSubProductId = mappings?.gSubProductId;
     const isValidGSubProductId = gSubProductId !== undefined && gSubProductId !== null && gSubProductId !== "";

    const productCategory =
      contextData?.productCategory ?? mappings?.productCategory;
    const isMotor = productCategory === "motor";

    if (isMotor) {
      const makeId = contextData?.makeId ?? contextData?.vaahanData?.mMakeId;
      const modelId = contextData?.modelId ?? contextData?.vaahanData?.mModelId;
      const rtoId = contextData?.rtoId ?? contextData?.vaahanData?.mRtoId;
      const variantId =
        contextData?.variantId ?? contextData?.vaahanData?.mVariantId;
      if (makeId) contextData.makeId = makeId;
      if (modelId) contextData.modelId = modelId;
      if (rtoId) contextData.rtoId = rtoId;
      if (variantId) contextData.variantId = variantId;

      console.log(JSON.stringify(contextData, null, 2), "Motor internalData");

      const getKvs = (baseKvsId: string) =>
        this.grpc.verify(
          "motor_insurer",
          "GetInsurerKeyValueByPolicy",
          { baseKvsId, gInsurerId },
          "kvs",
          { returnData: true },
        );

      const [businessRes, policyTypeRes, subProductRes] = await Promise.all([
        contextData.businessTypeId ? getKvs(contextData.businessTypeId) : null,
        contextData.policyTypeId ? getKvs(contextData.policyTypeId) : null,
        contextData.subProductId ? getKvs(contextData.subProductId) : null,
      ]);

      contextData.businessKeyName = businessRes?.keyName ?? null;
      contextData.businesscode = businessRes?.code ?? null;
      contextData.cover = (policyTypeRes as any)?.code ?? null;
      contextData.vehicleTypeCode = subProductRes?.code ?? null;
      contextData.policyTypeKeyName = (policyTypeRes as any)?.keyName ?? null;
      contextData.subProductKeyName = (subProductRes as any)?.keyName ?? null;
      contextData.subProductCode = (subProductRes as any)?.code ?? null;
      if (gInsurerId) {
    const motorInsurerRes = await this.grpc.verify(
      "masters",
      "GetInsurer",
      { id: gInsurerId },
      "insurer",
      { returnData: true }
    );
    contextData.insurerLogoPath = motorInsurerRes?.logo
      ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_INSURER', motorInsurerRes.logo) ?? null
      : null;
  }

      // console.log('contextDatacontextDatacontextData', contextData);

    } else if (productCategory === "health") {
      console.log(
        "Full Health Context Data:",
        JSON.stringify(contextData, null, 2),
      );
      const maritalStatus = contextData?.basicDetails?.maritalStatus;
      console.log("Marital Status ID:", maritalStatus);
      const getKvs = (baseKvsId: string) =>
        this.grpc.verify(
          "motor_insurer",
          "GetInsurerKeyValueByPolicy",
          { baseKvsId, gInsurerId },
          "kvs",
          { returnData: true },
        );
          
// First: only keep the first two inside Promise.all
const [maritalStatusRes, planTypeRes] = await Promise.all([
  contextData?.basicDetails?.maritalStatus
    ? getKvs(contextData?.basicDetails?.maritalStatus)
    : null,
  contextData?.basicDetails?.planType
    ? getKvs(contextData?.basicDetails?.planType)
    : null,
]);

// Then: call remaining APIs separately
let subProductRes : any = null;
let insurerRes : any = null;
let sumInsuredRes : any = null;

if (gSubProductId) {
  subProductRes = await this.grpc.verify(
    "masters",
    "GetGeneralKeyValueStore",
    { id: gSubProductId },
    "subProduct",
    { returnData: true }
  );
}

if (gInsurerId) {
  insurerRes = await this.grpc.verify(
    "masters",
    "GetInsurer",
    { id: gInsurerId },
    "insurer",
    { returnData: true }
  );
}

if (contextData?.basicDetails?.applicableSumInsured) {
  sumInsuredRes = await getKvs(
    contextData.basicDetails.applicableSumInsured
  );
}

// Logs
console.log("subProductRes", subProductRes);
console.log("insurerRes", insurerRes);
console.log("sumInsuredRes", sumInsuredRes); 
  
      contextData.maritalStatusKeyName = maritalStatusRes?.code ?? null;
      contextData.planTypeKeyName = planTypeRes?.code ?? null;
      contextData.proposerMaritalStatus = contextData?.members?.[0]?.memberDetails?.maritalStatus ?? null;
      contextData.proposerGender = contextData?.members?.[0]?.memberDetails?.gender ?? null;

      contextData.subProductName = subProductRes?.keyName ?? subProductRes?.name ?? null;
   contextData.insurerLogoPath = insurerRes?.logo
  ? this.fileUploadService.buildFileUrl('UPLOAD_PATH_GENERAL_INSURER', insurerRes.logo) ?? null
  : null;
    contextData.sumInsuredValue = sumInsuredRes?.keyName ?? sumInsuredRes?.code ?? null;
      console.log(maritalStatusRes, "maritalStatusRes");
      console.log(planTypeRes, "planTypeRes");      
    }

    let resolvedData: ResolvedData = { ...contextData };

    const arrayConfigs: ArrayConfig[] = mappings.arrayConfigs || [];
    for (const cfg of arrayConfigs) {
      resolvedData[cfg.outputField] = resolveArrayField(
        resolvedData,
        cfg.arrayPath,
        cfg.filters,
        cfg.returnField,
      );
    }

    const directionItem =
      await this.dataDirectionService.resolveDataDirectionItem(
        mappings.dataDirection,
      );
    if (isSafeError(directionItem)) return directionItem;

    const mappingRes = await safeCall<{ items: FieldMapping[] }>(
      () =>
        isValidGSubProductId
          ? this.getFieldMapping(
              mappings.iRegistryId,
              mappings.apiCategoryId,
              directionItem.id,
              gSubProductId,
            )
          : this.getFieldMapping(
              mappings.iRegistryId,
              mappings.apiCategoryId,
              directionItem.id,
            ),
      "MAPPING",
      directionItem.id,
    );

    if (isSafeError(mappingRes) || !(mappingRes as any).items?.length)
      return mappingRes;
    const mappingResTyped = mappingRes as { items: FieldMapping[] };

    const mappingsWithFieldId = mappingResTyped.items.filter(
      (item) => item.fieldId,
    );
    const fieldDicts: FieldDictionary[] = (
      await Promise.all(
        mappingsWithFieldId.map((i) =>
          safeCall(
            () => this.getFieldDictionary(i.fieldId!),
            "FIELD",
            i.fieldId,
          ),
        ),
      )
    ).filter((f) => f && !isSafeError(f)) as FieldDictionary[];

  // ── Classification ────────────────────────────────────────────────────────
// Step 1: collect motor anchor arrayKeys
const motorArrayKeys = new Set<string>();
for (const m of mappingResTyped.items) {
  if (isMotorStyleArray(m)) {
    const { arrayKey } = splitArrayPath((m as any).externalFieldPath ?? "");
    if (arrayKey) motorArrayKeys.add(arrayKey);
  }
}

console.log(`[CLASSIFY] Motor array keys: ${Array.from(motorArrayKeys).join(', ')}`);

const scalarMappings: FieldMapping[] = [];
const motorArrayMappings: FieldMapping[] = [];
const healthArrayMappings: FieldMapping[] = [];

for (const m of mappingResTyped.items) {
  const path = (m as any).externalFieldPath ?? "";
  if (typeof path === "string" && path.includes("[*]")) {
    const { arrayKey } = splitArrayPath(path);
    if (motorArrayKeys.has(arrayKey)) {
      // All mappings for a motor array key go to motor
      motorArrayMappings.push(m);
    } else if (isHealthStyleArray(m)) {
      healthArrayMappings.push(m);
    } else {
      scalarMappings.push(m);
    }
  } else {
    scalarMappings.push(m);
  }
}



    console.log(
      `[TRANSFORM] scalar=${scalarMappings.length}, ` +
        `motorArray=${motorArrayMappings.length}, ` +
        `healthArray=${healthArrayMappings.length}`,
    );

    const mappingContext: Record<string, any> = {
      ...resolvedData,
      ...contextData,
      gInsurerId,
    };

    // for (const arrayMapping of motorArrayMappings) {
    //   console.log(
    //     `[MOTOR ARRAY] Processing: ${(arrayMapping as any).externalFieldPath}`,
    //   );
    //   if ((arrayMapping as any).arrayMetadata) {
    //     const result = ArrayMappingHandler.processArrayMapping(
    //       resolvedData,
    //       arrayMapping,
    //       contextData,
    //     );
    //     console.log(`[MOTOR ARRAY] Result:`, JSON.stringify(result, null, 2));
    //   }
    // }

    const mappedOutput = await this.mappingHandler.applyMappings(
      mappingContext,
      scalarMappings,
      fieldDicts,
    );
if (motorArrayMappings.length > 0) {
  const motorArrayOutput = await processMotorArrayMappings(
    motorArrayMappings,
    mappingContext,
    fieldDicts,
    this.mappingHandler,
  );

  for (const [arrayKey, arrayValue] of Object.entries(motorArrayOutput)) {
    delete mappedOutput[`${arrayKey}[*]`];
    mappedOutput[arrayKey] = arrayValue;
  }
}
    if (healthArrayMappings.length > 0) {
      const arrayOutput = await processGenericArrayMappings(
        healthArrayMappings,
        mappingContext,
        fieldDicts,
        this.mappingHandler,
      );

      for (const [arrayKey, arrayValue] of Object.entries(arrayOutput)) {
        delete mappedOutput[`${arrayKey}[*]`];
        mappedOutput[arrayKey] = arrayValue;
      }
    }

    if (mappings?.workflowInstanceId && internalData?.Data) {
   const idvPatch: Record<string, any> = {};

const idvFields = ["idv_1", "idv_2", "idv_3", "idv_4"];

for (const key of idvFields) {
  if (internalData?.Data?.[key] !== undefined) {
    idvPatch[key] = internalData.Data[key];
  }
}

if (Object.keys(idvPatch).length > 0) {
  await this.repo.update(
    "workflowInstance",
    { id: mappings.workflowInstanceId },
    {
      contextData: {
        ...(workflowInstance?.contextData ?? {}),
        ...idvPatch,
      },
    },
  );

  console.log("contextData patched with IDV values:", idvPatch);
}
    }
console.log(contextData,"idvvv")
    let output = mappedOutput;
    
    if (
      productCategory === "health" &&
      (!mappedOutput?.premiumOptions ||
        mappedOutput.premiumOptions.length === 0) &&
      contextData?.Premium
    ) {
      const members = Array.isArray(contextData?.InsuredDetailsList)
        ? contextData.InsuredDetailsList.map((m: any) => ({
            memberId: m.RelationshipWithProposerID,
            relationship: m.RelationshipWithProposer,
            premium: {
              basePremium: null,
              totalPremium: null,
            },
          }))
        : [];

      output.premiumOptions = [
        {
          premiumFrequency: "A",
          premium: {
            basePremium: Number(contextData.Premium.BasicPremium ?? 0),
            totalDiscount: Number(contextData.Premium.TotalDiscountAmount ?? 0),
            premiumAfterDiscount: Number(contextData.Premium.FinalPremium ?? 0),
            totalLoading: Number(contextData.Premium.TotalLoadingAmount ?? 0),
            tax: Array.isArray(contextData.Premium.LstTaxComponentDetails)
              ? contextData.Premium.LstTaxComponentDetails.reduce(
                  (sum: number, t: any) => sum + Number(t?.Amount ?? 0),
                  0,
                )
              : 0,
            totalPremium: Number(contextData.Premium.NetPremium ?? 0),
          },
          discounts: Array.isArray(contextData.LstDiscount)
            ? contextData.LstDiscount.map((d: any) => ({
                discountName: d.CoverName,
                rate: Number(d.Rate ?? 0),
                amount: Number(d.Premium ?? 0),
              }))
            : [],
          members: members, // ✅ FIXED HERE
        },
      ];

  output.subProductName = contextData.subProductName ?? null;
  output.insurerLogoPath = contextData.insurerLogoPath ?? null;
  output.sumInsured = contextData.sumInsuredValue ?? contextData?.basicDetails?.applicableSumInsured ?? null;
    }
    if (mappings.dataDirection === "request") {
      const schemaRes = (await safeCall(
        () =>
          this.fetchApiSchema(
            mappings.requestSchemaId,
            mappings.apiCategoryId,
            mappings.dataDirection,
          ),
        "SCHEMA",
        mappings.requestSchemaId,
      )) as any;
      if (isSafeError(schemaRes)) return schemaRes;

      const schemaOverlayRes = (await safeCall(
        () =>
          this.getSchemaOverlay(
            schemaRes.requestSchemaId!,
            mappings.iRegistryId,
          ),
        "SCHEMA_OVERLAY",
        schemaRes.requestSchemaId,
      )) as any;

      const overlayRaw = schemaOverlayRes?.overlaySchema;
      const overlayParsed =
        typeof overlayRaw === "string" ? JSON.parse(overlayRaw) : overlayRaw;

      if (overlayParsed?.order) {
        const nestedOrder = buildNestedOverlay(
          overlayParsed.order,
          overlayParsed,
        );
        output = reorderByOverlay(output, nestedOrder);
      }

      const schemaId = schemaRes.requestSchemaId || mappings.requestSchemaId;
      const schema = (await safeCall(
        () => this.getSchema(schemaId),
        "SCHEMA",
        schemaId,
      )) as any;
      if (isSafeError(schema)) return schema;

      if (schema?.jsonSchema && typeof schema.jsonSchema === "string") {
        schema.jsonSchema = JSON.parse(schema.jsonSchema);
      }
    }

    console.log("FINAL REQUEST OUTPUT:\n", JSON.stringify(output, null, 2));
    return output;
  }
}
