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
import { FileUploadService } from "@app/shared/uploads/file-upload/file-upload.service";

// ─────────────────────────────────────────────────────────────────────────────
// WHY: parseHealthSumInsured
// Purpose: Normalizes varied health sum insured representations (e.g., "10L", "10 Lakhs",
// "10,00,000", `10`, or raw numbers) into standardized rupee integers (e.g., 1000000).
// Prevents invalid UUID strings or string artifacts from propagating into numeric SI calculations.
// ─────────────────────────────────────────────────────────────────────────────
function parseHealthSumInsured(val: any): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") {
    if (isNaN(val)) return 0;
    return val > 0 && val <= 100 ? val * 100000 : val;
  }
  const str = String(val).replace(/,/g, "").trim();
  if (!str) return 0;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)) {
    return 0;
  }
  const matchLakh = str.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs|l\b)/i);
  if (matchLakh) {
    return Math.round(parseFloat(matchLakh[1]) * 100000);
  }
  const matchCr = str.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)/i);
  if (matchCr) {
    return Math.round(parseFloat(matchCr[1]) * 10000000);
  }
  const num = Number(str);
  if (!isNaN(num) && num > 0) {
    return num <= 100 ? num * 100000 : num;
  }
  return 0;
}

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 1: PATH UTILITIES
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

/** Write a value to a dot-path in an object, supporting array notation like "members[0].name" */
function setPath(obj: Record<string, any>, path: string, value: any): void {
  const segments = path.split(".").filter(Boolean);
  let cur: any = obj;

  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i];
    const arrayMatch = seg.match(/^(.+)\[(\d+)\]$/);

    if (arrayMatch) {
      const [, key, index] = arrayMatch;
      const idx = parseInt(index, 10);
      if (!Array.isArray(cur[key])) cur[key] = [];
      if (!cur[key][idx] || typeof cur[key][idx] !== "object")
        cur[key][idx] = {};
      cur = cur[key][idx];
    } else {
      if (cur[seg] == null || typeof cur[seg] !== "object") cur[seg] = {};
      cur = cur[seg];
    }
  }

  const lastSeg = segments[segments.length - 1];
  const arrayMatch = lastSeg.match(/^(.+)\[(\d+)\]$/);

  if (arrayMatch) {
    const [, key, index] = arrayMatch;
    const idx = parseInt(index, 10);
    if (!Array.isArray(cur[key])) cur[key] = [];
    cur[key][idx] = value;
  } else {
    cur[lastSeg] = value;
  }
}

/**
 * Deep merge source into target.
 * - Objects: merged key-by-key recursively.
 * - Arrays: merged element-by-element by index.
 * - Primitives: source overrides target.
 */
function deepMergeObjects(target: any, source: any): any {
  if (source === null || source === undefined) return target;
  if (target === null || target === undefined) return source;

  if (Array.isArray(target) && Array.isArray(source)) {
    const maxLength = Math.max(target.length, source.length);
    const result: any[] = [];
    for (let i = 0; i < maxLength; i++) {
      if (i < target.length && i < source.length) {
        result[i] = deepMergeObjects(target[i], source[i]);
      } else if (i < source.length) {
        result[i] = source[i];
      } else {
        result[i] = target[i];
      }
    }
    return result;
  }

  if (
    typeof target === "object" &&
    typeof source === "object" &&
    !Array.isArray(target) &&
    !Array.isArray(source)
  ) {
    const result: Record<string, any> = { ...target };
    for (const key of Object.keys(source)) {
      if (key in target) {
        result[key] = deepMergeObjects(target[key], source[key]);
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }

  return source;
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

  // If sourcePath contains array wildcard (e.g. "members[*].heightCm"),
  // strip the array prefix so it evaluates relative to the current itemContext:
  if (
    config.sourcePath &&
    typeof config.sourcePath === "string" &&
    config.sourcePath.includes("[*]")
  ) {
    const relativePath = config.sourcePath.replace(/^.*?\[\*\]\./, "");
    config = { ...config, sourcePath: relativePath };
    return {
      ...fm,
      mappingConfig: JSON.stringify(config),
    } as any;
  }

  // Also strip array wildcard from MASTER_TABLE_LOOKUP resolver params if present
  if (config.resolver?.params && Array.isArray(config.resolver.params)) {
    let modified = false;
    const newParams = config.resolver.params.map((p: any) => {
      if (p.path && typeof p.path === "string" && p.path.includes("[*]")) {
        modified = true;
        return { ...p, path: p.path.replace(/^.*?\[\*\]\./, "") };
      }
      return p;
    });
    if (modified) {
      config = {
        ...config,
        resolver: { ...config.resolver, params: newParams },
      };
      return {
        ...fm,
        mappingConfig: JSON.stringify(config),
      } as any;
    }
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
  let sourcePath =
    getPath(itemContext, fullPath) !== undefined ? fullPath : leafKey;

  if (sourcePath === leafKey && itemContext[leafKey] === undefined) {
    const exactKey = Object.keys(itemContext).find(
      (k) => k.toLowerCase() === leafKey.toLowerCase(),
    );
    if (exactKey) {
      sourcePath = exactKey;
    }
  }

  return {
    ...fm,
    mappingConfig: JSON.stringify({ ...config, sourcePath }),
  } as any;
}

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 2: ARRAY CLASSIFICATION
// ─────────────────────────────────────────────────────────────────────────────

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
// SECTION 3: SOURCE ARRAY INFERENCE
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

function resolveArraySourceValue(
  context: Record<string, any>,
  arrayPath: string,
): any[] | undefined {
  if (!arrayPath) return undefined;

  const candidates = [
    arrayPath,
    `quoteRequest.${arrayPath}`,
    arrayPath.split(".").slice(1).join("."),
    arrayPath.split(".").pop() ?? "",
  ].filter(Boolean);

  for (const candidate of candidates) {
    const value = getPath(context, candidate);
    if (Array.isArray(value) && value.length > 0) return value;
  }

  for (const candidate of candidates) {
    const value = getPath(context, candidate);
    if (Array.isArray(value)) return value;
  }

  return undefined;
}

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 4: SINGLE FIELD RESOLVER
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

  // WHY: Fallback to defaultValue configured in mappingConfig when resolved array field is null/empty/undefined
  let cfg: any;
  try {
    const raw = (fm as any).mappingConfig ?? (fm as any).mapping_config ?? "{}";
    cfg = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {}
  const defaultVal = cfg?.default ?? cfg?.defaultValue;

  try {
    const resolved = await mappingHandler.applyMappings(
      itemContext,
      [syntheticMapping],
      fieldDicts,
    );
    const val = resolved?.[safeKey];
    if ((val === undefined || val === null || val === "") && defaultVal !== undefined) {
      return defaultVal;
    }
    return val;
  } catch (err) {
    console.warn(`[ARRAY FIELD] Error resolving "${itemPath}":`, err);
    if (defaultVal !== undefined) return defaultVal;
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 5: HEALTH ARRAY PROCESSOR
// ─────────────────────────────────────────────────────────────────────────────

interface ArrayGroup {
  arrayKey: string;
  genericArrayPath: string;
  iterationType: "FLAT" | "NESTED_LOOP" | "GROUPED";
  nestedGenericArrayPath?: string;
  nestedExternalArrayPath?: string;
  fieldMappings: FieldMapping[];
}

/**
 * Read declarative array condition flags (skipWhenField / fallbackWhenField) from mapped scalar
 * outputs first, falling back to input mappingContext without mutating or shadowing mappingContext.
 */
function resolveContextFlagValue(
  field: string,
  mappingContext: Record<string, any>,
  mappedOutput?: Record<string, any>,
): any {
  if (mappedOutput) {
    const mappedVal = getPath(mappedOutput, field) ?? mappedOutput[field];
    if (mappedVal !== undefined) return mappedVal;
  }
  return getPath(mappingContext, field) ?? mappingContext[field];
}

async function processGenericArrayMappings(
  arrayMappings: FieldMapping[],
  mappingContext: Record<string, any>,
  fieldDicts: FieldDictionary[],
  mappingHandler: MappingHandler,
  mappedOutput?: Record<string, any>,
): Promise<Record<string, any>> {
  if (!arrayMappings.length) return {};

  const groups = new Map<string, ArrayGroup>();

  for (const mapping of arrayMappings) {
    const path = (mapping as any).externalFieldPath ?? "";
    if (!path.includes("[*]")) continue;

    const { arrayKey } = splitArrayPath(path);
    if (!arrayKey) continue;

    const meta = parseArrayMeta(mapping);
    const isNested = meta?.iterationType === "NESTED_LOOP";
    const childPath = isNested ? meta?.nestedGenericArrayPath : null;
    const groupKey = childPath ? `${arrayKey}.${childPath}` : arrayKey;

    if (!groups.has(groupKey)) {
      const genericArrayPath = resolveSourceArrayPath(
        arrayKey,
        meta,
        mappingContext,
      );
      groups.set(groupKey, {
        arrayKey,
        genericArrayPath,
        iterationType: (meta?.iterationType as any) ?? "FLAT",
        nestedGenericArrayPath: meta?.nestedGenericArrayPath,
        nestedExternalArrayPath: meta?.nestedExternalArrayPath,
        fieldMappings: [],
      });
    }

    groups.get(groupKey)!.fieldMappings.push(mapping);
  }

  const output: Record<string, any> = {};

  for (const [groupKey, group] of groups.entries()) {
    let sourceArray = group.genericArrayPath
      ? resolveArraySourceValue(mappingContext, group.genericArrayPath)
      : null;

    // Dynamic auto-fallback (Zero Hardcoding):
    // If dedicated array is not found in context, inspect whether mapped fields exist directly in root context
    if (!Array.isArray(sourceArray) || sourceArray.length === 0) {
      // Changes made for Liberty: evaluate declarative arrayMetadata fallbackWhenField before generic root fallback
      const groupMeta = group.fieldMappings.map((fm) => parseArrayMeta(fm)).find((m) => m?.fallbackWhenField);
      let hasMatchingRootFields = false;
      if (groupMeta?.fallbackWhenField) {
        const flagVal = resolveContextFlagValue(
          groupMeta.fallbackWhenField,
          mappingContext,
          mappedOutput,
        );
        hasMatchingRootFields = groupMeta.fallbackWhenValue !== undefined
          ? String(flagVal).toLowerCase() === String(groupMeta.fallbackWhenValue).toLowerCase() || flagVal === true
          : Boolean(flagVal);
      } else {
        hasMatchingRootFields = group.fieldMappings.some((fm) => {
          const meta = parseArrayMeta(fm);
          if (meta?.genericArrayPath === "__root_array") return true;
          const itemProp = meta?.genericItemPath;
          if (itemProp && (getPath(mappingContext, itemProp) !== undefined || (mappingContext as any)[itemProp] !== undefined)) {
            return true;
          }
          try {
            const rawCfg = (fm as any).mappingConfig;
            const cfg = rawCfg ? (typeof rawCfg === "string" ? JSON.parse(rawCfg) : rawCfg) : null;
            const srcPath = cfg?.sourcePath;
            if (srcPath && (getPath(mappingContext, srcPath) !== undefined || (mappingContext as any)[srcPath] !== undefined)) {
              return true;
            }
          } catch {
            // ignore
          }
          return false;
        });
      }

      if (hasMatchingRootFields) {
        console.log(
          `[ARRAY] Dynamically falling back to root context for array "${group.arrayKey}" — matching root fields detected`,
        );
        sourceArray = [mappingContext];
      }
    }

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

    const processedResult = useNested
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
    if (useNested) {
      if (!output[group.arrayKey]) {
        output[group.arrayKey] = processedResult;
      } else {
        for (let i = 0; i < processedResult.length; i++) {
          if (!output[group.arrayKey][i]) output[group.arrayKey][i] = {};
          const nestedKey =
            group.nestedExternalArrayPath ??
            group.nestedGenericArrayPath ??
            "items";
          output[group.arrayKey][i][nestedKey] = processedResult[i][nestedKey];
        }
      }
    } else if (!output[group.arrayKey]) {
      output[group.arrayKey] = processedResult;
    } else {
      for (let i = 0; i < processedResult.length; i++) {
        output[group.arrayKey][i] = {
          ...(output[group.arrayKey][i] || {}),
          ...processedResult[i],
        };
      }
    }

    console.log(
      `[ARRAY] "${group.arrayKey}" — ${output[group.arrayKey].length} rows built`,
    );
  }

  return output;
}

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

    // WHY: Ensure member age and relationship are accessible on itemContext.memberDetails
    // so nested conditional rules can evaluate against individual member attributes
    if (sourceItem && typeof sourceItem === "object") {
      if (!itemContext.memberDetails) itemContext.memberDetails = {};
      if (sourceItem.age !== undefined && itemContext.memberDetails.age === undefined) {
        itemContext.memberDetails.age = sourceItem.age;
      }
      if (sourceItem.relationship !== undefined && itemContext.memberDetails.relationship === undefined) {
        itemContext.memberDetails.relationship = sourceItem.relationship;
      }
    }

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

          if (
            childKey === "covers" &&
            (!childOutput.coverCode ||
              String(childOutput.coverCode).trim() === "")
          ) {
            continue;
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
// SECTION 6: MOTOR ARRAY PROCESSOR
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
  mappedOutput?: Record<string, any>,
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
    const childPath = isNested
      ? (meta?.nestedGenericArrayPath ?? meta?.childArrayPath)
      : null;
    const groupKey = childPath ? `${arrayKey}.${childPath}` : arrayKey;

    if (!groups.has(groupKey)) {
      let genericArrayPath =
        meta?.genericArrayPath === "__root_array"
          ? "__root_array"
          : resolveSourceArrayPath(arrayKey, meta, mappingContext);

      groups.set(groupKey, {
        arrayKey,
        genericArrayPath,
        iterationType: (meta?.iterationType as any) ?? "FLAT",
        nestedGenericArrayPath:
          meta?.nestedGenericArrayPath ?? meta?.childArrayPath,
        nestedExternalArrayPath:
          meta?.nestedExternalArrayPath ??
          meta?.nestedGenericArrayPath ??
          meta?.childArrayPath,
        fieldMappings: [],
      });
    }

    groups.get(groupKey)!.fieldMappings.push(mapping);
  }

  const output: Record<string, any> = {};

  for (const [groupKey, group] of groups.entries()) {
    const skipMeta = group.fieldMappings.map((fm) => parseArrayMeta(fm)).find((m) => m?.skipWhenField);
    if (skipMeta?.skipWhenField) {
      const skipActual = resolveContextFlagValue(
        skipMeta.skipWhenField,
        mappingContext,
        mappedOutput,
      );
      const matchesSkip = skipMeta.skipWhenValue !== undefined
        ? String(skipActual ?? "").trim().toLowerCase() === String(skipMeta.skipWhenValue).trim().toLowerCase()
        : Boolean(skipActual);
      if (matchesSkip) {
        output[group.arrayKey] = [];
        continue;
      }
    }

    let sourceArray: any[] | null = null;

    const hasExplicitRoot =
      group.genericArrayPath === "__root_array" ||
      group.fieldMappings.some(
        (m) => parseArrayMeta(m)?.genericArrayPath === "__root_array",
      );

    if (hasExplicitRoot) {
      sourceArray = [mappingContext];
    } else if (group.genericArrayPath) {
      const raw = getPath(mappingContext, group.genericArrayPath);
      sourceArray = Array.isArray(raw) ? raw : raw != null ? [raw] : null;
    }

    // Dynamic auto-fallback (Zero Hardcoding):
    // If sourceArray is not found in mappingContext, check if any field mapping's sourcePath exists directly in mappingContext
    // Changes made for Liberty: skip NESTED_LOOP root fallback and support declarative fallbackWhenField in arrayMetadata
    if ((!sourceArray || sourceArray.length === 0) && group.iterationType !== "NESTED_LOOP") {
      const groupMeta = group.fieldMappings.map((fm) => parseArrayMeta(fm)).find((m) => m?.fallbackWhenField);
      let hasMatchingRootFields = false;
      if (groupMeta?.fallbackWhenField) {
        const flagVal = resolveContextFlagValue(
          groupMeta.fallbackWhenField,
          mappingContext,
          mappedOutput,
        );
        hasMatchingRootFields = groupMeta.fallbackWhenValue !== undefined
          ? String(flagVal).toLowerCase() === String(groupMeta.fallbackWhenValue).toLowerCase() || flagVal === true
          : Boolean(flagVal);
      } else {
        hasMatchingRootFields = group.fieldMappings.some((fm) => {
          const meta = parseArrayMeta(fm);
          const itemProp = meta?.genericItemPath;
          if (itemProp && (getPath(mappingContext, itemProp) !== undefined || (mappingContext as any)[itemProp] !== undefined)) {
            return true;
          }
          try {
            const rawCfg = (fm as any).mappingConfig;
            const cfg = rawCfg ? (typeof rawCfg === "string" ? JSON.parse(rawCfg) : rawCfg) : null;
            const srcPath = cfg?.sourcePath;
            if (srcPath && (getPath(mappingContext, srcPath) !== undefined || (mappingContext as any)[srcPath] !== undefined)) {
              return true;
            }
          } catch {
            // ignore
          }
          return false;
        });
      }

      if (hasMatchingRootFields) {
        console.log(
          `[MOTOR ARRAY] Dynamically falling back to root context for array "${group.arrayKey}" — matching root fields detected`,
        );
        sourceArray = [mappingContext];
      }
    }

    if (!sourceArray || sourceArray.length === 0) {
      if (!output[group.arrayKey]) output[group.arrayKey] = [];
      continue;
    }

    const useNested =
      group.iterationType === "NESTED_LOOP" && group.nestedGenericArrayPath;

    const processedResult = useNested
      ? await processMotorNestedLoopGroup(
          group,
          sourceArray,
          mappingContext,
          fieldDicts,
          mappingHandler,
        )
      : await processMotorFlatGroup(
          group,
          sourceArray,
          mappingContext,
          fieldDicts,
          mappingHandler,
        );

    if (useNested) {
      if (!output[group.arrayKey]) {
        output[group.arrayKey] = processedResult;
      } else {
        for (let i = 0; i < processedResult.length; i++) {
          if (!output[group.arrayKey][i]) output[group.arrayKey][i] = {};
          const nestedKey =
            group.nestedExternalArrayPath ??
            group.nestedGenericArrayPath ??
            "items";
          output[group.arrayKey][i][nestedKey] = processedResult[i][nestedKey];
        }
      }
    } else if (!output[group.arrayKey]) {
      output[group.arrayKey] = processedResult;
    } else {
      for (let i = 0; i < processedResult.length; i++) {
        output[group.arrayKey][i] = {
          ...(output[group.arrayKey][i] || {}),
          ...processedResult[i],
        };
      }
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
      let childArray = getPath(parentItem, group.nestedGenericArrayPath);
      const childKey =
        group.nestedExternalArrayPath ??
        group.nestedGenericArrayPath ??
        "items";

      if (!Array.isArray(childArray) || childArray.length === 0) {
        childArray = [{}];
      }

      // Changes made for Liberty: preserve accumulated child items and skip empty placeholder addons
      const isLiberty =
        (globalContext._insurerCode || globalContext.insurerCode) === "LGI" ||
        (globalContext.gInsurerId || globalContext.insurerId) ===
          "6ceb3c30-8d62-41e4-8349-4e595c7c4447";

      parentOutput[childKey] =
        isLiberty && Array.isArray(parentOutput[childKey])
          ? parentOutput[childKey]
          : [];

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
          const value = await resolveOneField(
            patchedFm,
            itemPath,
            childContext,
            fieldDicts,
            mappingHandler,
          );
          setPath(childOutput, itemPath, value);
        }

        if (
          isLiberty &&
          childKey === "addons" &&
          !childOutput.name &&
          !childOutput.coverName &&
          !childOutput.code
        ) {
          continue;
        }

        parentOutput[childKey].push(childOutput);
      }
    }

    result.push(parentOutput);
  }

  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 7: TRANSFORM SERVICE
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
      this.fileUploadService,
    );
  }

  // ── Private gRPC Helpers ──────────────────────────────────────────────────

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
      {
        returnData: true,
      },
    );

  private getFieldDictionary = (id: string) =>
    this.grpc.verify(
      "api_engine",
      "getFieldDictionary",
      { id },
      "FieldDictionary",
      {
        returnData: true,
      },
    );

  private getFieldMapping = (
    iRegistryId: string,
    apiCategoryId: string,
    dataDirectionId: string,
    gSubProductId?: string,
    iPlanVariantId?: string,
  ) =>
    this.grpc.verify(
      "api_engine",
      "getFieldMap",
      {
        iRegistryId,
        apiCategoryId,
        dataDirectionId,
        ...(gSubProductId ? { gSubProductId } : {}),
        ...(iPlanVariantId ? { iPlanVariantId } : {}),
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

  // ── Context Enrichment: Motor ─────────────────────────────────────────────

  private async enrichMotorContext(
    contextData: Record<string, any>,
    gInsurerId: string,
    gSubProductId?: string,
  ): Promise<void> {
    const makeId = contextData?.makeId ?? contextData?.vaahanData?.mMakeId;
    const modelId = contextData?.modelId ?? contextData?.vaahanData?.mModelId;
    const rtoId = contextData?.rtoId ?? contextData?.vaahanData?.mRtoId;
    const variantId =
      contextData?.variantId ?? contextData?.vaahanData?.mVariantId;
    const fuelTypeId =
      contextData?.fuelTypeId ??
      contextData?.fuelId ??
      contextData?.vaahanData?.fuelTypeId;

    if (makeId) contextData.makeId = makeId;
    if (modelId) contextData.modelId = modelId;
    if (rtoId) contextData.rtoId = rtoId;
    if (variantId) contextData.variantId = variantId;
    if (fuelTypeId) contextData.fuelTypeId = fuelTypeId;

    const getKvs = async (baseKvsId: string) => {
      try {
        return await this.grpc.verify(
          "motor_insurer",
          "GetInsurerKeyValueByPolicy",
          { baseKvsId, gInsurerId },
          "kvs",
          { returnData: true },
        );
      } catch (err) {
        console.warn(
          `[enrichMotorContext] Missing kvs for baseKvsId ${baseKvsId} and insurer ${gInsurerId}. Passing null.`,
        );
        return null;
      }
    };

    const getGeneralAddon = (gAddonId: string) =>
      this.grpc
        .verify("masters", "GetGeneralAddons", { id: gAddonId }, "addon", {
          returnData: true,
        })
        .catch(() => null);

    const getInsurerAddon = (gAddonId: string) =>
      this.grpc.verify(
        "motor_insurer",
        "GetInsurerAddons",
        { gAddonId, gInsurerId },
        "addon",
        { returnData: true },
      );

    const getGeneralCoverage = (gCoverageId: string) =>
      this.grpc
        .verify(
          "masters",
          "GetGeneralCoverages",
          { id: gCoverageId },
          "addon",
          {
            returnData: true,
          },
        )
        .catch(() => null);

    const getInsurerCoverage = (gCoverageId: string) =>
      this.grpc.verify(
        "motor_insurer",
        "GetInsurerCoverages",
        { gCoverageId, gInsurerId },
        "coverage",
        { returnData: true },
      );

    const getGeneralDiscount = (gDiscountId: string) =>
      this.grpc
        .verify(
          "masters",
          "GetGeneralDiscount",
          { id: gDiscountId },
          "discount",
          {
            returnData: true,
          },
        )
        .catch(() => null);

    const getInsurerDiscount = (gDiscountId: string) =>
      this.grpc.verify(
        "motor_insurer",
        "GetInsurerDiscounts",
        { gDiscountId, gInsurerId },
        "discount",
        { returnData: true },
      );

    const inputAddons: Array<{ id: string; name?: string }> =
      Array.isArray(contextData.addons) && contextData.addons.length > 0
        ? contextData.addons
        : [];

    const inputCoverages: Array<{ id: string; name?: string }> =
      Array.isArray(contextData.coverages) && contextData.coverages.length > 0
        ? contextData.coverages
        : [];

    const inputDiscounts: Array<{ id: string; name?: string }> =
      Array.isArray(contextData.discounts) && contextData.discounts.length > 0
        ? contextData.discounts
        : [];

    const resolvedAddonMeta = await Promise.all(
      inputAddons.map(async (a) => {
        const generalAddonRes = await getGeneralAddon(a.id);
        const generalAddon = generalAddonRes?.addon ?? generalAddonRes;

        if (
          gSubProductId &&
          generalAddon?.motorCategoryId &&
          generalAddon.motorCategoryId !== gSubProductId
        ) {
          console.log(
            `[ADDON] Skipping ${a.id} — motorCategoryId ${generalAddon.motorCategoryId} != subProduct ${gSubProductId}`,
          );
          return null;
        }

        try {
          const res = await getInsurerAddon(a.id);
          if (res) {
            return {
              id: a.id,
              name: res.name ?? generalAddon?.name ?? a.name ?? null,
              generalName: generalAddon?.name ?? null,
              code: res.code ?? null,
              isAvailable: true,
            };
          }
        } catch {}

        return {
          id: a.id,
          name: generalAddon?.name ?? a.name ?? null,
          generalName: generalAddon?.name ?? null,
          code: null,
          isAvailable: false,
        };
      }),
    );

    const resolvedCoverageMeta = await Promise.all(
      inputCoverages.map(async (c) => {
        const generalCoverageRes = await getGeneralCoverage(c.id);
        const generalCoverage =
          generalCoverageRes?.coverage ?? generalCoverageRes;

        if (
          gSubProductId &&
          generalCoverage?.motorCategoryId &&
          generalCoverage.motorCategoryId !== gSubProductId
        ) {
          console.log(
            `[COVERAGE] Skipping ${c.id} — motorCategoryId ${generalCoverage.motorCategoryId} != subProduct ${gSubProductId}`,
          );
          return null;
        }

        try {
          const res = await getInsurerCoverage(c.id);
          if (res) {
            return {
              id: c.id,
              name: res.name ?? generalCoverage?.name ?? c.name ?? null,
              code: res.code ?? null,
              isAvailable: true,
            };
          }
        } catch {}

        return {
          id: c.id,
          name: generalCoverage?.name ?? c.name ?? null,
          code: null,
          isAvailable: false,
        };
      }),
    );

    const resolvedDiscountMeta = await Promise.all(
      inputDiscounts.map(async (d) => {
        const generalDiscountRes = await getGeneralDiscount(d.id);
        const generalDiscount =
          generalDiscountRes?.discount ?? generalDiscountRes;

        if (
          gSubProductId &&
          generalDiscount?.motorCategoryId &&
          generalDiscount.motorCategoryId !== gSubProductId
        ) {
          console.log(
            `[DISCOUNT] Skipping ${d.id} — motorCategoryId ${generalDiscount.motorCategoryId} != subProduct ${gSubProductId}`,
          );
          return null;
        }

        try {
          const res = await getInsurerDiscount(d.id);
          if (res) {
            return {
              id: d.id,
              name: res.name ?? generalDiscount?.name ?? d.name ?? null,
              code: res.code ?? null,
              isAvailable: true,
            };
          }
        } catch {}

        return {
          id: d.id,
          name: generalDiscount?.name ?? d.name ?? null,
          code: null,
          isAvailable: false,
        };
      }),
    );

    contextData.resolvedAddonMeta = resolvedAddonMeta;
    contextData.resolvedCoverageMeta = resolvedCoverageMeta;
    contextData.resolvedDiscountMeta = resolvedDiscountMeta;

    if (!contextData.addonMetaByInsurer) contextData.addonMetaByInsurer = {};
    contextData.addonMetaByInsurer[gInsurerId] = resolvedAddonMeta;

    if (!contextData.coverageMetaByInsurer)
      contextData.coverageMetaByInsurer = {};
    contextData.coverageMetaByInsurer[gInsurerId] = resolvedCoverageMeta;

    if (!contextData.discountMetaByInsurer)
      contextData.discountMetaByInsurer = {};
    contextData.discountMetaByInsurer[gInsurerId] = resolvedDiscountMeta;
    console.log(resolvedDiscountMeta, "ResolvedDiscountMeta");
    contextData.addonCodes = resolvedAddonMeta
      .map((a: any) => a?.code)
      .filter(Boolean);
    contextData.addonKeyNames = resolvedAddonMeta
      .map((a: any) => a?.name)
      .filter(Boolean);
    contextData.coverageCodes = resolvedCoverageMeta
      .map((c: any) => c?.code)
      .filter(Boolean);
    contextData.coverageKeyNames = resolvedCoverageMeta
      .map((c: any) => c?.name)
      .filter(Boolean);
    contextData.discountCodes = resolvedDiscountMeta
      .map((d: any) => d?.code)
      .filter(Boolean);
    console.log(contextData.discountCodes, "DiscountCodes");
    contextData.discountKeyNames = resolvedDiscountMeta
      .map((d: any) => d?.name)
      .filter(Boolean);
    console.log(contextData.discountKeyNames, "DiscountKeyNames");

    const [businessRes, policyTypeRes, subProductRes, fuelRes] = await Promise.all([
      contextData.businessTypeId ? getKvs(contextData.businessTypeId) : null,
      contextData.policyTypeId ? getKvs(contextData.policyTypeId) : null,
      contextData.subProductId ? getKvs(contextData.subProductId) : null,
      contextData.fuelTypeId ? getKvs(contextData.fuelTypeId) : null,
    ]);

    contextData.fuelKeyName = fuelRes?.keyName ?? null;

    contextData.businessKeyName = businessRes?.keyName ?? null;
    console.log(contextData.businessKeyName, "BusinessKeyName");

    contextData.businesscode = businessRes?.code ?? null;
    console.log(contextData.businesscode, "BusinessCode");

    contextData.cover = (policyTypeRes as any)?.code ?? null;
    console.log(contextData.cover, "Cover");

    contextData.vehicleTypeCode = subProductRes?.code ?? null;
    console.log(contextData.vehicleTypeCode, "VehicleTypeCode");

    contextData.policyTypeKeyName = (policyTypeRes as any)?.keyName ?? null;
    console.log(contextData.policyTypeKeyName, "PolicyTypeKeyName");

    contextData.subProductKeyName = (subProductRes as any)?.keyName ?? null;
    console.log(contextData.subProductKeyName, "SubProductKeyName");

    contextData.subProductCode = (subProductRes as any)?.code ?? null;
    console.log(contextData.subProductCode, "SubProductCode");

    // Kotak: default cover (CPA / IMT_29) + user-ticked coverage codes (EA, NEA, CNG...)
    {
      const defaultCover: string[] =
        contextData.policyTypeKeyName === "SAOD"
          ? []
          : contextData.customerType === "Corporate"
            ? ["IMT_29"]
            : contextData.CPACover === false
              ? []
              : ["CPA"];

      contextData.requestCoverageCodes = Array.from(
        new Set([...defaultCover, ...(contextData.coverageCodes ?? [])]),
      );
    }

    if (gInsurerId) {
      const motorInsurerRes = await this.grpc.verify(
        "masters",
        "GetInsurer",
        { id: gInsurerId },
        "insurer",
        { returnData: true },
      );
      contextData._insurerCode = motorInsurerRes?.code;
      contextData.insurerLogoPath = motorInsurerRes?.logo
        ? (/^https?:\/\//i.test(motorInsurerRes.logo)
          ? (motorInsurerRes.logo.includes("/master-management/insurer/")
            ? motorInsurerRes.logo
            : `${motorInsurerRes.logo.replace(/\/+$/, "").replace(/\/[^/]*$/, "")}/master-management/insurer/${motorInsurerRes.logo.split("/").pop()}`)
          : (this.fileUploadService.buildFileUrl(
            "UPLOAD_PATH_GENERAL_INSURER",
            motorInsurerRes.logo,
          ) ?? null))
        : null;

    }
  }

  // ── Context Enrichment: Health ────────────────────────────────────────────

  private resolveHealthVariantId(
    contextData: Record<string, any>,
    mappingVariantId?: string,
  ): string | undefined {
    const candidates = [
      mappingVariantId,
      contextData?.iPlanVariantId,
      contextData?.planVariantId,
      contextData?.variantId,
      contextData?.variantID,
      contextData?.quoteRequest?.iPlanVariantId,
      contextData?.quoteRequest?.variantId,
      contextData?.quoteRequest?.variantID,
      contextData?.workFlowInPut?.iPlanVariantId,
      contextData?.workFlowInPut?.variantId,
      contextData?.workFlowInPut?.variantID,
    ];
    return candidates.find(
      (v) => typeof v === "string" && v.trim() !== "",
    );
  }

  private async enrichHealthContext(
    contextData: Record<string, any>,
    internalData: any,
    gInsurerId: string,
    gSubProductId: string,
    mappingVariantId?: string,
  ): Promise<void> {
    console.log(
      "Full Health Context Data:",
      JSON.stringify(contextData, null, 2),
    );

    const getKvs = async (baseKvsId: string) => {
      try {
        return await this.grpc.verify(
          "motor_insurer",
          "GetInsurerKeyValueByPolicy",
          { baseKvsId, gInsurerId },
          "kvs",
          { returnData: true },
        );
      } catch (err) {
        console.warn(
          `[enrichHealthContext] Missing kvs for baseKvsId ${baseKvsId} and insurer ${gInsurerId}. Passing null.`,
        );
        return null;
      }
    };

    const GetGeneralKeyValueStore = async (id: string) => {
      try {
        return await this.grpc.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id },
          "generalKeyValueStore",
          { returnData: true },
        );
      } catch (err) {
        console.warn(
          `[enrichHealthContext] Missing generalKeyValueStore for id ${id}. Passing null.`,
        );
        return null;
      }
    };

    const [maritalStatusRes, planTypeRes] = await Promise.all([
      contextData?.basicDetails?.maritalStatus
        ? getKvs(contextData.basicDetails.maritalStatus)
        : null,
      contextData?.basicDetails?.planType
        ? getKvs(contextData.basicDetails.planType)
        : null,
    ]);

    let subProductRes: any = null;
    let insurerRes: any = null;
    let sumInsuredRes: any = null;

    if (gSubProductId) {
      subProductRes = await this.grpc.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: gSubProductId },
        "subProduct",
        { returnData: true },
      );
    }

    if (gInsurerId) {
      insurerRes = await this.grpc.verify(
        "masters",
        "GetInsurer",
        { id: gInsurerId },
        "insurer",
        { returnData: true },
      );
    }

    if (contextData?.basicDetails?.applicableSumInsured) {
      sumInsuredRes = await getKvs(
        contextData.basicDetails.applicableSumInsured,
      );
    }

    let policyTenureRes: any = null;
    let premiumFrequencyRes: any = null;

    if (contextData?.basicDetails?.policyTenure) {
      policyTenureRes = await GetGeneralKeyValueStore(
        contextData.basicDetails.policyTenure,
      );
      // WHY: If direct KVS lookup fails, normalize synthetic tenure UUIDs (e.g. ...000000000001 -> 1 Year)
      // to the canonical policy tenure KVS record so tenureCode and tenureType resolve properly
      if (
        !policyTenureRes &&
        typeof contextData.basicDetails.policyTenure === "string"
      ) {
        const rawPt = contextData.basicDetails.policyTenure.trim();
        const uuidTail = rawPt.match(/0{6,}(\d+)$/);
        if (uuidTail && Number(uuidTail[1]) >= 1 && Number(uuidTail[1]) <= 10) {
          const matchedNum = Number(uuidTail[1]);
          const formattedId = `cc22dd33-200${matchedNum}-4000-8000-00000000000${matchedNum}`;
          policyTenureRes = await GetGeneralKeyValueStore(formattedId);
        }
      }
    }

    if (contextData?.basicDetails?.premiumFrequency) {
      premiumFrequencyRes = await getKvs(
        contextData.basicDetails.premiumFrequency,
      );
    }

    contextData.maritalStatusKeyName = maritalStatusRes?.code ?? null;
    contextData.planTypeKeyName = planTypeRes?.code ?? null;

    const resolvedMembers =
      resolveArraySourceValue(contextData, "members") ??
      resolveArraySourceValue(contextData, "quoteRequest.members") ??
      [];

    if (
      (!Array.isArray(contextData?.members) ||
        contextData.members.length === 0) &&
      resolvedMembers.length > 0
    ) {
      contextData.members = resolvedMembers;
    }

    contextData.proposerMaritalStatus =
      contextData?.members?.[0]?.memberDetails?.maritalStatus ?? null;
    contextData.proposerGender =
      contextData?.members?.[0]?.memberDetails?.gender ?? null;
    contextData.subProductName =
      subProductRes?.keyName ?? subProductRes?.name ?? null;
    contextData.insurerLogoPath = insurerRes?.logo
      ? (/^https?:\/\//i.test(insurerRes.logo)
          ? (insurerRes.logo.includes("/master-management/insurer/")
              ? insurerRes.logo
              : `${insurerRes.logo.replace(/\/+$/, "") .replace(/\/[^/]*$/, "")}/master-management/insurer/${insurerRes.logo.split("/").pop()}`)
          : (this.fileUploadService.buildFileUrl(
              "UPLOAD_PATH_GENERAL_INSURER",
              insurerRes.logo,
            ) ?? null))
      : null;
    contextData.sumInsuredValue =
      sumInsuredRes?.keyName ?? sumInsuredRes?.code ?? null;

    let tenureCodeNum = 1;
    if (
      policyTenureRes?.code !== undefined &&
      policyTenureRes?.code !== null &&
      policyTenureRes?.code !== ""
    ) {
      tenureCodeNum = Number(policyTenureRes.code);
    } else if (policyTenureRes?.sortOrder) {
      tenureCodeNum = Number(policyTenureRes.sortOrder);
    } else if (policyTenureRes?.keyName) {
      tenureCodeNum = parseInt(policyTenureRes.keyName, 10) || 1;
    } else if (typeof contextData?.basicDetails?.policyTenure === "number") {
      tenureCodeNum = contextData.basicDetails.policyTenure;
    } else {
      const rawPt = String(
        contextData?.basicDetails?.policyTenure || "",
      ).trim();
      const tailMatch = rawPt.match(/0{6,}(\d+)$/);
      const numMatch = rawPt.match(/\b([1-9])\s*(?:year|yr|y)?\b/i);
      if (tailMatch && Number(tailMatch[1]) >= 1 && Number(tailMatch[1]) <= 10) {
        tenureCodeNum = Number(tailMatch[1]);
      } else if (numMatch) {
        tenureCodeNum = Number(numMatch[1]);
      } else {
        tenureCodeNum = parseInt(rawPt, 10) || 1;
      }
    }

    const tenureYears = tenureCodeNum > 0 ? tenureCodeNum : 1;
    contextData.policyTenureCode = tenureYears;
    contextData.tenure = tenureYears;
    contextData.confirmedPolicyTenure = String(tenureYears);
    const tenureLabel =
      policyTenureRes?.keyName ??
      `${tenureYears} ${tenureYears > 1 ? "Years" : "Year"}`;
    contextData.resolvedPolicyTenure = tenureLabel;
    contextData.resolvedPremiumFrequency = premiumFrequencyRes?.code ?? null;
    contextData.policyTenure = tenureLabel;

    contextData.discount =
      contextData.discount ??
      contextData?.workFlowInPut?.discount ??
      contextData?.basicDetails?.discount ??
      { flat: {}, percentage: {}, flatPerMember: {} };

    if (contextData?.basicDetails) {
      // WHY: Clone basicDetails before adding derived Care/health fields so caller objects are never mutated in place.
      contextData.basicDetails = { ...contextData.basicDetails };
      if (!contextData.basicDetails.pincode && contextData.basicDetails.proposerPinCode) {
        contextData.basicDetails.pincode = contextData.basicDetails.proposerPinCode;
      }
      if (!contextData.basicDetails.numberOfAdults && Array.isArray(contextData.members)) {
        const adultCount = contextData.members.filter((m: any) => {
          const age = Number(m?.memberDetails?.age ?? m?.age ?? 30);
          return age >= 18;
        }).length;
        contextData.basicDetails.numberOfAdults = String(adultCount || 1);
      }
      if (!contextData.basicDetails.numberOfChildren && Array.isArray(contextData.members)) {
        const childCount = contextData.members.filter((m: any) => {
          const age = Number(m?.memberDetails?.age ?? m?.age ?? 30);
          return age < 18;
        }).length;
        contextData.basicDetails.numberOfChildren = String(childCount || 0);
      }
      const numericSI =
        parseHealthSumInsured(contextData.sumInsuredValue) ||
        parseHealthSumInsured(contextData.basicDetails.applicableSumInsured) ||
        parseHealthSumInsured(contextData.basicDetails.sumInsured) ||
        parseHealthSumInsured(contextData.sumInsured);
      if (numericSI > 0) {
        contextData.confirmedSumInsured = numericSI;
        const inLakhs = Math.round(numericSI / 100000);
        contextData.basicDetails.sumInsured = inLakhs > 0 ? inLakhs : numericSI;
        contextData.sumInsured = inLakhs > 0 ? inLakhs : numericSI;

        const isFloater = String(
          contextData.coverType ||
            contextData.policyType ||
            contextData.planTypeKeyName ||
            contextData?.basicDetails?.planTypeKeyName ||
            contextData?.basicDetails?.planType ||
            "",
        )
          .toLowerCase()
          .includes("floater");

        if (numericSI === 700000) contextData.resolvedPlanCode = isFloater ? "224" : "223";
        else if (numericSI === 1000000) contextData.resolvedPlanCode = isFloater ? "226" : "225";
        else if (numericSI === 1500000) contextData.resolvedPlanCode = isFloater ? "228" : "227";
        else if (numericSI === 2000000) contextData.resolvedPlanCode = isFloater ? "230" : "229";
        else if (numericSI === 2500000) contextData.resolvedPlanCode = isFloater ? "232" : "231";
        else contextData.resolvedPlanCode = isFloater ? "226" : "225";

        if (!contextData.basicDetails.planCode) {
          contextData.basicDetails.planCode = contextData.resolvedPlanCode;
        }
        contextData.planCode = contextData.resolvedPlanCode;
      }
    }

    const memberAges = (contextData.members || [])
      .map((m: any) => m?.memberDetails?.age ?? m?.age)
      .filter((a: any) => a !== undefined && a !== null)
      .map((a: any) => Number(a));
    contextData.memberAges = memberAges.length > 0 ? memberAges : [30];
    contextData.customerPincode =
      contextData?.basicDetails?.pincode ??
      contextData?.basicDetails?.proposerPinCode ??
      null;
    contextData.premiumFrequency =
      premiumFrequencyRes?.keyName ??
      premiumFrequencyRes?.code ??
      contextData.premiumFrequency;
    contextData.insurerResponse = internalData;

    // ── GHI Specific Enrichment ──
    const ghiRoot = Array.isArray(internalData)
      ? internalData[0]
      : internalData;
    const isGHI =
      ghiRoot?.applicationNumber || ghiRoot?.productCode?.startsWith("GAL");

    if (isGHI) {
      console.log("TransformService - GHI detected. Enriching context.");
      contextData.quoteId = ghiRoot.applicationNumber ?? null;
      contextData.productCode = ghiRoot.productCode ?? null;
      contextData.quoteDate =
        ghiRoot.quoteStartDate ?? new Date().toISOString().split("T")[0];

      if (Array.isArray(contextData.members)) {
        await Promise.all(
          contextData.members.map(async (member: any) => {
            if (
              member.memberDetails?.relationship &&
              member.memberDetails.relationship.length > 20
            ) {
              try {
                const relRes = await getKvs(member.memberDetails.relationship);
                if (relRes?.code)
                  member.memberDetails.relationship = relRes.code;
              } catch {}
            }
          }),
        );
      }
    }

    const healthPlanVariantId = this.resolveHealthVariantId(
      contextData,
      mappingVariantId,
    );

    // ── Generic Health Addon Availability & Value Verification ──
    const getInsurerAddon = async (gAddonId: string) => {
      try {
        return await this.grpc.verify(
          "motor_insurer",
          "GetInsurerAddons",
          {
            gAddonId,
            gInsurerId,
            ...(healthPlanVariantId
              ? { iPlanVariantId: healthPlanVariantId }
              : {}),
          },
          "addon",
          { returnData: true },
        );
      } catch (err) {
        return null;
      }
    };

    const notApplicableAddons: any[] = [];

    if (Array.isArray(contextData.members)) {
      await Promise.all(
        contextData.members.map(async (member: any) => {
          const rawCovers = Array.isArray(member.covers) ? member.covers : [];
          const validCovers: any[] = [];

          for (const cover of rawCovers) {
            const addonId = cover.addonId ?? cover.id ?? cover.gAddonId;
            if (!addonId) continue;

            const insurerAddonRes = await getInsurerAddon(addonId);

            let isAvailable = false;
            let mappedVal: string | null = null;

            if (insurerAddonRes) {
              const subProdMatch =
                !gSubProductId ||
                !insurerAddonRes.gSubProductId ||
                insurerAddonRes.gSubProductId === gSubProductId;

              if (subProdMatch) {
                let configObj: any = insurerAddonRes.config;
                if (typeof configObj === "string") {
                  try {
                    configObj = JSON.parse(configObj);
                  } catch (_) {}
                }

                if (cover.selectedValue) {
                  const valMapping = configObj?.valueMapping;
                  if (valMapping && valMapping[cover.selectedValue]) {
                    isAvailable = true;
                    mappedVal = String(valMapping[cover.selectedValue]);
                  }
                } else {
                  isAvailable = true;
                }

                if (isAvailable) {
                  const resolvedCode =
                    insurerAddonRes?.code ??
                    insurerAddonRes?.addonCode ??
                    insurerAddonRes?.benefitCode ??
                    configObj?.benefitCode ??
                    cover.coverCode ??
                    cover.code ??
                    null;

                  validCovers.push({
                    ...cover,
                    coverCode: resolvedCode,
                    code: resolvedCode,
                    isAvailable: true,
                  });
                }
              }
            }

            if (!isAvailable) {
              notApplicableAddons.push({
                addonId,
                addonName: cover.name ?? addonId,
                gInsurerId,
                gSubProductId,
                status: "not_applicable",
              });
            }
          }

          member.covers = validCovers;
        }),
      );
    }

    contextData.notApplicableAddons = notApplicableAddons;

    console.log(maritalStatusRes, insurerRes, "maritalStatusRes");
    console.log(planTypeRes, "planTypeRes");
  }

  // ── Output Post-processing: Health Fallback ───────────────────────────────

  private applyHealthOutputFallback(
    output: Record<string, any>,
    contextData: Record<string, any>,
  ): void {
    if (
      (!output?.premiumOptions || output.premiumOptions.length === 0) &&
      contextData?.Premium
    ) {
      const members = Array.isArray(contextData?.InsuredDetailsList)
        ? contextData.InsuredDetailsList.map((m: any) => ({
            memberId: m.RelationshipWithProposerID,
            relationship: m.RelationshipWithProposer,
            premium: { basePremium: null, totalPremium: null },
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
          members,
        },
      ];

      output.subProductName = contextData.subProductName ?? null;
      output.insurerLogoPath = contextData.insurerLogoPath ?? null;
      output.sumInsured =
        contextData.sumInsuredValue ??
        contextData?.basicDetails?.applicableSumInsured ??
        null;

      if (contextData.quoteId && output.quoteResponse) {
        output.quoteResponse.quoteId = String(contextData.quoteId);
        console.log(
          "TransformService - Final QuoteId Force Success:",
          output.quoteResponse.quoteId,
        );
      }

      if (contextData.productCode && output.quoteResponse) {
        output.quoteResponse.productCode = contextData.productCode;
      }
    }
  }

  // ── Output Post-processing: Schema Overlay (request direction only) ───────

  private async applySchemaOverlay(
    output: Record<string, any>,
    mappings: any,
  ): Promise<Record<string, any>> {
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
        this.getSchemaOverlay(schemaRes.requestSchemaId!, mappings.iRegistryId),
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

    return output;
  }

  // ── Main Entry Point ──────────────────────────────────────────────────────

  async transformData(internalData: any, mappings: any) {
    console.log(JSON.stringify(internalData, null, 2), "internalDatass");

    // ── Step 1: Load workflow instance ────────────────────────────────────
    const workflowInstance = (await this.repo.findActiveById(
      "workflowInstance",
      mappings?.workflowInstanceId,
    )) as any;

    // ── Step 2: Persist fields via unified persistFields

    const persistFields: Array<
      string | { from: string; to: string; regex?: string }
    > = mappings?.persistFields ?? [];

    const combinedPatch: Record<string, any> = {};

    for (const field of persistFields) {
      if (typeof field === "string") {
        let val = internalData?.[field];
        if (val === undefined && field === "productSourcingResponse") {
          val = internalData?.response ?? internalData;
        }
        if (val !== undefined && val !== null) {
          combinedPatch[field] = val;
        }
      } else {
        let val = getPath(internalData, field.from);
        if (val !== undefined && val !== null) {
          if (field.regex && typeof val === "string") {
            const match = val.match(new RegExp(field.regex, "i"));
            if (match && match[1]) {
              val = match[1];
            } else {
              val = undefined;
            }
          }
          if (val !== undefined && val !== null) {
            combinedPatch[field.to] = val;
          }
        }
      }
    }

    if (Object.keys(combinedPatch).length > 0 && mappings?.workflowInstanceId) {
      await this.repo
        .update(
          "workflowInstance",
          { id: mappings.workflowInstanceId },
          {
            contextData: {
              ...(workflowInstance?.contextData ?? {}),
              ...combinedPatch,
            },
          },
        )
        .catch((err) =>
          console.warn("[PATCH] persistFields write failed:", err.message),
        );
    }

    // ── Step 3: Re-fetch fresh context after patch ─────────────────────────
    const freshInstance = (await this.repo.findActiveById(
      "workflowInstance",
      mappings?.workflowInstanceId,
    )) as any;

    const dbContext = freshInstance?.contextData ?? {};

    // ── Step 4: Merge internalData on top of fresh dbContext ──────────────
    const contextData: Record<string, any> = {
      ...dbContext,
      ...(mappings?.stepInputData ?? {}),
      ...internalData,
      ...(mappings?.operationCode ? { operationCode: mappings.operationCode } : {}),
      ...(mappings?.stepCode ? { stepCode: mappings.stepCode } : {}),
      ...(mappings?.requestSchemaId ? { requestSchemaId: mappings.requestSchemaId } : {}),
    };
    // ── Step 5: PRESERVE FIELDS — fresh DB always wins for these ──────────
    //    const PRESERVE_FIELDS = ["coverages", "addons", "discounts"];
    // for (const field of PRESERVE_FIELDS) {
    //   const dbVal = dbContext[field];
    //   if (Array.isArray(dbVal) && dbVal.length > 0) {
    //     contextData[field] = dbVal;
    //   } else if (!Array.isArray(contextData[field])) {
    //     // never let a non-array value survive into contextData
    //     contextData[field] = [];
    //   }
    // }
    const PRESERVE_FIELDS = ["coverages", "addons", "discounts"];
    // Only "discounts" has a genuine dual-shape collision with insurer responses
    // (GoDigit's discounts breakdown object vs. the user's selection array).
    const FOREIGN_SHAPE_EXEMPT_FIELDS = new Set(["discounts"]);

    for (const field of PRESERVE_FIELDS) {
      const dbVal = dbContext[field];
      const internalVal = internalData?.[field];

      const internalIsForeignShape =
        FOREIGN_SHAPE_EXEMPT_FIELDS.has(field) &&
        internalVal !== undefined &&
        internalVal !== null &&
        typeof internalVal === "object" &&
        !Array.isArray(internalVal);

      if (internalIsForeignShape) {
        contextData.insurerDiscountsRaw = internalVal; // GoDigit's {specialDiscountAmount, otherDiscounts}
        contextData[field] = Array.isArray(dbVal)
          ? dbVal
          : Array.isArray(contextData[field])
            ? contextData[field]
            : [];
        continue;
      }

      if (Array.isArray(dbVal) && dbVal.length > 0) {
        contextData[field] = dbVal;
      } else if (!Array.isArray(contextData[field])) {
        contextData[field] = [];
      }
    }
    // Flatten workFlowInPut fields so paths like "proposer.mobileNumber"
    // are directly resolvable without the "workFlowInPut." prefix.
    if (
      internalData?.workFlowInPut &&
      typeof internalData.workFlowInPut === "object"
    ) {
      const wfi = internalData.workFlowInPut;
      Object.assign(contextData, wfi);
      if (Array.isArray(wfi.members) && wfi.members.length > 0) {
        contextData.members = wfi.members;
      }
    }

    if (!contextData.addons && workflowInstance?.contextData?.addons) {
      contextData.addons = workflowInstance.contextData.addons;
    }
    if (!contextData.coverages && workflowInstance?.contextData?.coverages) {
      contextData.coverages = workflowInstance.contextData.coverages;
    }

    // ── Step 6: Resolve insurer + product category ─────────────────────────
    const insurer = await this.getInsurerRegistry(mappings.iRegistryId);
    const gInsurerId: string =
      insurer?.insurerRegistry?.gInsurerId ??
      (insurer as any)?.insurer_registry?.gInsurerId;
    const gSubProductId = mappings?.gSubProductId;
    const isValidGSubProductId =
      gSubProductId !== undefined &&
      gSubProductId !== null &&
      gSubProductId !== "";

    const productCategory =
      contextData?.productCategory ?? mappings?.productCategory;

    const isMotor = productCategory === "motor";
    const isHealth = productCategory === "health";

    // ── Check if addons are insurer-specific (HEALTH ONLY) ───────────────────────────
    const isInsurerSpecificAddon =
      isHealth &&
      mappings?.dataDirection !== "response" &&
      (contextData?.isInsurerSpecificAddon === true ||
        contextData?.workFlowInPut?.isInsurerSpecificAddon === true);

    if (isInsurerSpecificAddon) {
      const targetInsurerId =
        contextData?.targetGInsurerId ??
        contextData?.gInsurerId ??
        contextData?.workFlowInPut?.gInsurerId;
      const targetSubProductId =
        contextData?.targetGSubProductId ??
        contextData?.gSubproductID ??
        contextData?.gSubProductId ??
        contextData?.workFlowInPut?.gSubproductID ??
        contextData?.workFlowInPut?.gSubProductId;
      const targetVariantId =
        contextData?.targetVariantId ??
        contextData?.variantID ??
        contextData?.variantId ??
        contextData?.iPlanVariantId ??
        contextData?.workFlowInPut?.variantID ??
        contextData?.workFlowInPut?.variantId ??
        contextData?.workFlowInPut?.iPlanVariantId;

      const insurerMatches = !targetInsurerId || targetInsurerId === gInsurerId;
      const subProductMatches =
        !targetSubProductId ||
        !gSubProductId ||
        targetSubProductId === gSubProductId;
      const variantMatches =
        !targetVariantId ||
        !mappings?.variantId ||
        targetVariantId === mappings.variantId;

      const isTargetQuoteRequest =
        insurerMatches && subProductMatches && variantMatches;

      if (!isTargetQuoteRequest) {
        contextData.addons = [];
        if (Array.isArray(contextData.members)) {
          contextData.members = contextData.members.map((m: any) => ({
            ...m,
            covers: [],
          }));
        }
      }
    }

    // ── Step 7: Product-specific context enrichment ────────────────────────
    if (isMotor) {
      await this.enrichMotorContext(contextData, gInsurerId, gSubProductId);
    } else if (isHealth) {
      await this.enrichHealthContext(
        contextData,
        internalData,
        gInsurerId,
        gSubProductId,
        mappings?.variantId,
      );
    }

    // ── Step 8: Resolve array configs ─────────────────────────────────────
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

    // ── Step 9: Resolve data direction ─────────────────────────────────────
    const directionItem =
      await this.dataDirectionService.resolveDataDirectionItem(
        mappings.dataDirection,
      );
    if (isSafeError(directionItem)) return directionItem;

    // ── Step 10: Fetch field mappings ──────────────────────────────────────
    const variantId = mappings?.variantId;
    const isValidVariantId =
      variantId !== undefined && variantId !== null && variantId !== "";

    const mappingRes = await safeCall<{ items: FieldMapping[] }>(
      () =>
        this.getFieldMapping(
          mappings.iRegistryId,
          mappings.apiCategoryId,
          directionItem.id,
          isValidGSubProductId ? gSubProductId : undefined,
          isValidVariantId ? variantId : undefined,
        ),
      "MAPPING",
      directionItem.id,
    );

    if (isSafeError(mappingRes) || !(mappingRes as any).items?.length)
      return mappingRes;

    const mappingResTyped = mappingRes as { items: FieldMapping[] };
    // WHY: Filter out soft-deleted (isDeleted === true) or disabled (isActive === false) field mappings
    // so obsolete or deprecated mapping rules from CSV/DB are strictly excluded from execution
    const validItems = (mappingResTyped.items || []).filter(
      (item: any) =>
        item.isActive !== false &&
        item.is_active !== false &&
        item.isDeleted !== true &&
        item.is_deleted !== true,
    );

    // ── Step 11: Fetch field dictionaries ──────────────────────────────────
    const mappingsWithFieldId = validItems.filter(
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

    // ── Step 12: Classify mappings ─────────────────────────────────────────
    const motorArrayKeys = new Set<string>();
    for (const m of validItems) {
      if (isMotorStyleArray(m)) {
        const { arrayKey } = splitArrayPath((m as any).externalFieldPath ?? "");
        if (arrayKey) motorArrayKeys.add(arrayKey);
      }
    }

    const scalarMappings: FieldMapping[] = [];
    const motorArrayMappings: FieldMapping[] = [];
    const healthArrayMappings: FieldMapping[] = [];

    for (const m of validItems) {
      const path = (m as any).externalFieldPath ?? "";
      if (typeof path === "string" && path.includes("[*]")) {
        const { arrayKey } = splitArrayPath(path);
        if (motorArrayKeys.has(arrayKey)) {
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

    // ── Step 13: Apply mappings ────────────────────────────────────────────
    const isLiberty =
      (gInsurerId || contextData?.gInsurerId || contextData?.insurerId) ===
      "6ceb3c30-8d62-41e4-8349-4e595c7c4447";

    const sanitizeSelectedPlan = (plan: any) => {
      if (!plan || typeof plan !== "object") return plan;
      const onlyAvailable = (list: any) =>
        Array.isArray(list) ? list.filter((item) => item?.isAvailable !== false) : list;
      return {
        ...plan,
        addons: onlyAvailable(plan.addons),
        coverages: onlyAvailable(plan.coverages),
        discounts: onlyAvailable(plan.discounts),
      };
    };

    const mappingContext: Record<string, any> = {
      ...resolvedData,
      ...contextData,
      gInsurerId,
      // WHY: Inject active operationCode, stepCode, and requestSchemaId into mapping context
      // so conditional logic rules can inspect the active step to tailor payload formats
      operationCode: mappings?.operationCode ?? contextData?.operationCode,
      stepCode: mappings?.stepCode ?? contextData?.stepCode,
      requestSchemaId: mappings?.requestSchemaId ?? contextData?.requestSchemaId,
      iPlanVariantId: this.resolveHealthVariantId(contextData, variantId),
    };

    // For Liberty request mappings, strip unavailable (isAvailable: false) items from
    // selectedPlan so IN_ARRAY checks never send unconfigured/unavailable covers as "Yes".
    if (isLiberty && mappings.dataDirection === "request") {
      if (mappingContext.selectedPlan) {
        mappingContext.selectedPlan = sanitizeSelectedPlan(mappingContext.selectedPlan);
      }
      if (mappingContext.workFlowInPut?.selectedPlan) {
        mappingContext.workFlowInPut = {
          ...mappingContext.workFlowInPut,
          selectedPlan: sanitizeSelectedPlan(mappingContext.workFlowInPut.selectedPlan),
        };
      }
    }

    const mappedOutput = await this.mappingHandler.applyMappings(
      mappingContext,
      scalarMappings,
      fieldDicts,
    );
    if (contextData?.cover === "SAOD") {
      delete mappedOutput.PAAddon;
    }
    if (motorArrayMappings.length > 0) {
      const motorArrayOutput = await processMotorArrayMappings(
        motorArrayMappings,
        mappingContext,
        fieldDicts,
        this.mappingHandler,
        mappedOutput,
      );

      for (const [arrayKey, arrayValue] of Object.entries(motorArrayOutput)) {
        delete mappedOutput[`${arrayKey}[*]`];
        const existing = mappedOutput[arrayKey];
        const merged = existing
          ? deepMergeObjects(existing, arrayValue)
          : arrayValue;
        setPath(mappedOutput, arrayKey, merged);
      }
    }

    if (healthArrayMappings.length > 0) {
      const arrayOutput = await processGenericArrayMappings(
        healthArrayMappings,
        mappingContext,
        fieldDicts,
        this.mappingHandler,
        mappedOutput,
      );

      for (const [arrayKey, arrayValue] of Object.entries(arrayOutput)) {
        delete mappedOutput[`${arrayKey}[*]`];
        const existing = mappedOutput[arrayKey];
        const merged = existing
          ? deepMergeObjects(existing, arrayValue)
          : arrayValue;
        setPath(mappedOutput, arrayKey, merged);
      }
    }

    // ── Step 14: Health output fallback ───────────────────────────────────
    // Liberty does not permit Owner Driver CPA for corporate customers. Some
    // quote responses still echo CPA in add-ons and totals, so remove it from
    // corporate quotes and reconcile each plan premium before proposal/payment.
    const customerType = String(
      mappingContext.customerType ??
        mappingContext.CustomerType ??
        mappingContext.workFlowInPut?.customerType ??
        mappingContext.workFlowInPut?.CustomerType ??
        "",
    ).trim().toLowerCase();
    const isCorporate =
      customerType === "corporate" ||
      customerType === "c" ||
      mappingContext.isCorporate === true;

    const subplans = mappedOutput.subplans;
    const cpaName = "compulsory personal accident";
    const cpaPremiumFrom = (addons: any[]) => {
      const addon = addons.find(
        (item: any) => String(item?.name ?? "").trim().toLowerCase() === cpaName,
      );
      const premium = Number(addon?.premium);
      return Number.isFinite(premium) && premium > 0 ? premium : 0;
    };
    const markCpaUnavailable = (addons: any[]) => {
      for (const addon of addons) {
        if (String(addon?.name ?? "").trim().toLowerCase() === cpaName) {
          addon.premium = 0;
          addon.isAvailable = false;
        }
      }
    };
    const reconcileCorporatePremium = (premium: any, addonPremium: number) => {
      if (!premium || typeof premium !== "object") return;
      const net = Number(premium.netPremium);
      const gst = Number(premium.gst);
      const total = Number(premium.totalPremium);
      const cpa = Number(premium.CPACover) > 0 ? Number(premium.CPACover) : addonPremium;

      if (cpa > 0 && Number.isFinite(net) && Number.isFinite(gst)) {
        const taxRate = net > 0 ? gst / net : 0;
        const cpaTax = Math.round(cpa * taxRate * 100) / 100;
        // When CPA is embedded in the breakdown, remove its premium and tax.
        if (Number.isFinite(total) && Math.abs(total - (net + gst)) <= 2) {
          premium.netPremium = Math.max(0, Math.round((net - cpa) * 100) / 100);
          premium.gst = Math.max(0, Math.round((gst - cpaTax) * 100) / 100);
          premium.totalPremium = Math.round((premium.netPremium + premium.gst) * 100) / 100;
        } else if (Number.isFinite(total) && total > net + gst) {
          // Liberty may report CPA outside netPremium and GST (root quote case).
          premium.totalPremium = Math.round((net + gst) * 100) / 100;
        }
      } else if (Number.isFinite(net) && Number.isFinite(gst)) {
        // Root response can already report CPA=0 in the breakdown while the
        // total still includes CPA and its tax.
        const breakdownTotal = net + gst;
        if (Number.isFinite(total) && total > breakdownTotal + 1) {
          premium.totalPremium = Math.round(breakdownTotal * 100) / 100;
        }
      }
      premium.CPACover = 0;
    };

    if (isLiberty && isCorporate) {
      const rootCpaPremium = Array.isArray(mappedOutput.addons)
        ? cpaPremiumFrom(mappedOutput.addons)
        : 0;
      if (Array.isArray(mappedOutput.addons)) {
        markCpaUnavailable(mappedOutput.addons);
      }
      if (Array.isArray(subplans)) {
        let fallbackCpaPremium = 0;
        for (const subplan of subplans) {
          const addons = Array.isArray(subplan?.addons) ? subplan.addons : [];
          const cpaPremium = cpaPremiumFrom(addons);
          fallbackCpaPremium = Math.max(fallbackCpaPremium, cpaPremium);
          markCpaUnavailable(addons);
          reconcileCorporatePremium(subplan?.premium, cpaPremium);
        }
        reconcileCorporatePremium(
          mappedOutput.premium,
          rootCpaPremium || fallbackCpaPremium,
        );
      } else {
        reconcileCorporatePremium(mappedOutput.premium, rootCpaPremium);
      }
    }

    let output = mappedOutput;

    if (productCategory === "health" && mappings.dataDirection === "response") {
      this.applyHealthOutputFallback(output, contextData);
    }

    // ── Step 15: Schema overlay (request direction only) ──────────────────
    if (mappings.dataDirection === "request") {
      output = await this.applySchemaOverlay(output, mappings);
      if (isSafeError(output)) return output;
    }

    // ── Step 16: Final Injector (response direction only) ─────────────
    // Only enriches output.quoteResponse if it was already produced by field
    // mapping (i.e. the step IS a quote step). Non-quote steps (Order, Proposal,
    // Payment, etc.) will never have quoteResponse injected.
    if (mappings.dataDirection === "response") {
      const ghiData = Array.isArray(internalData)
        ? internalData[0]
        : internalData;

      if (output.quoteResponse && typeof output.quoteResponse === "object") {
        // Quote step — enrich the existing quoteResponse object
        output.quoteResponse.gInsurerId = gInsurerId;
        output.quoteResponse.gProductId =
          mappings?.gProductId || productCategory;
        output.quoteResponse.gSubProductId = gSubProductId;
        if (mappings?.variantId) {
          output.quoteResponse.variantId = mappings.variantId;
          try {
            const variantsRes: any = await this.grpc.execute(
              "motor_insurer",
              "ListInsurerSubProductVariants",
              {
                gInsurerId,
                ...(gSubProductId ? { gSubProductId } : {}),
                id: mappings.variantId,
                limit: 100,
              },
            );
            const variants = variantsRes?.items || [];
            let matched = variants.find(
              (v: any) => v.id === mappings.variantId,
            );
            if (!matched && gSubProductId) {
              const allVariantsRes: any = await this.grpc.execute(
                "motor_insurer",
                "ListInsurerSubProductVariants",
                {
                  gInsurerId,
                  id: mappings.variantId,
                  limit: 100,
                },
              );
              matched = (allVariantsRes?.items || []).find(
                (v: any) => v.id === mappings.variantId,
              );
            }
            if (matched?.variantName) {
              output.quoteResponse.variantName = matched.variantName;
            }
          } catch (e) {
            // Silently fallback without variantName
          }
        }

        const appNumber =
          ghiData?.applicationNumber ??
          mappings?.stepInputData?.applicationNumber ??
          contextData?.applicationNumber;

        if (appNumber) {
          output.quoteResponse.quoteId = String(appNumber);
        }

        if (ghiData?.productCode) {
          output.quoteResponse.productCode = ghiData.productCode;
        }

        // WHY: Ensure each member in quoteResponse carries applicableSumInsured,
        // falling back to policy-level sum insured if not present on individual member objects
        if (ghiData?.members && Array.isArray(ghiData.members)) {
          const fallbackSI =
            output.quoteResponse.sumInsured ??
            contextData?.confirmedSumInsured ??
            contextData?.sumInsuredValue ??
            null;

          output.quoteResponse.members = ghiData.members.map((m: any) => ({
            ...m,
            applicableSumInsured:
              m.applicableSumInsured != null && m.applicableSumInsured !== ""
                ? m.applicableSumInsured
                : fallbackSI,
          }));
        }

        // WHY: Clean up status message strings like "SUCCESS" that insurers return in status/error fields
        // so response.errors correctly evaluates to null when there are no errors
        if (
          output.quoteResponse.errors === "SUCCESS" ||
          output.quoteResponse.errors === "success" ||
          output.quoteResponse.errors === "Success"
        ) {
          output.quoteResponse.errors = null;
        }
      } else {
        // Non-quote step (Order, Proposal, Payment…) — attach ids at top level
        output.gInsurerId = gInsurerId;
        if (gSubProductId) output.gSubProductId = gSubProductId;
      }

      // Fallback only for insurers with NO "discounts" field mapping at all.
      // Where a mapping exists (e.g. COMPUTED_FIELD/buildAddonsArray reading
      // Data.Voluntary_Deductible_Prem etc.), its result — even an empty
      // array — is authoritative and must never be overwritten here.
      const hasDiscountsMapping = mappingResTyped.items.some(
        (m) => ((m as any).externalFieldPath ?? "") === "discounts",
      );

      if (!hasDiscountsMapping && !output.discounts) {
        output.discounts = Array.isArray(contextData?.resolvedDiscountMeta)
          ? contextData.resolvedDiscountMeta.filter(Boolean).map((d: any) => ({
              id: d.id,
              name: d.name,
              premium: null,
              isAvailable: d.isAvailable,
            }))
          : [];
      }

      // WHY: If the insurer calculates a positive discount (e.g. vintage discount, multi-year discount)
      // but no discounts array was mapped, synthesize the discount item in output.discounts for UI display
      if (
        output.quoteResponse?.premiumBreakdown?.discount > 0 &&
        (!output.discounts ||
          (Array.isArray(output.discounts) && output.discounts.length === 0))
      ) {
        output.discounts = [
          {
            id: "applied-discount",
            name:
              (output.quoteResponse?.policyTenure || "").includes("Years")
                ? "Multi-Year / Online Discount"
                : "Direct / Vintage Discount",
            premium: output.quoteResponse.premiumBreakdown.discount,
            isAvailable: true,
          },
        ];
      }
    }
    // ── Step 16: GHI final injector (response direction only) ─────────────
    if (mappings.dataDirection === "response") {
      const ghiData = Array.isArray(internalData)
        ? internalData[0]
        : internalData;

      if (ghiData?.applicationNumber) {
        if (!output.quoteResponse) output.quoteResponse = {};
        output.quoteResponse.quoteId = String(ghiData.applicationNumber);
      }

      if (ghiData?.productCode && output.quoteResponse) {
        output.quoteResponse.productCode = ghiData.productCode;
      }

      if (
        ghiData?.members &&
        Array.isArray(ghiData.members) &&
        output.quoteResponse
      ) {
        output.quoteResponse.members = ghiData.members;
      }

      // Fallback only for insurers with NO "discounts" field mapping at all.
      // Where a mapping exists (e.g. COMPUTED_FIELD/buildAddonsArray reading
      // Data.Voluntary_Deductible_Prem etc.), its result — even an empty
      // array — is authoritative and must never be overwritten here.
      const hasDiscountsMapping = mappingResTyped.items.some(
        (m) => ((m as any).externalFieldPath ?? "") === "discounts",
      );

      if (!hasDiscountsMapping && !output.discounts) {
        output.discounts = Array.isArray(contextData?.resolvedDiscountMeta)
          ? contextData.resolvedDiscountMeta.filter(Boolean).map((d: any) => ({
              id: d.id,
              name: d.name,
              premium: null,
              isAvailable: d.isAvailable,
            }))
          : [];
      }

      // WHY: If the insurer calculates a positive discount (e.g. vintage discount, multi-year discount)
      // but no discounts array was mapped, synthesize the discount item in output.discounts for UI display
      if (
        output.quoteResponse?.premiumBreakdown?.discount > 0 &&
        (!output.discounts ||
          (Array.isArray(output.discounts) && output.discounts.length === 0))
      ) {
        output.discounts = [
          {
            id: "applied-discount",
            name:
              (output.quoteResponse?.policyTenure || "").includes("Years")
                ? "Multi-Year / Online Discount"
                : "Direct / Vintage Discount",
            premium: output.quoteResponse.premiumBreakdown.discount,
            isAvailable: true,
          },
        ];
      }
    }
    // Changes made for Liberty: filter out empty placeholder subplan objects when insurer returns no addon plans
    if (Array.isArray(output.subplans)) {
      output.subplans = output.subplans.filter((sp: any) => {
        if (!sp || typeof sp !== "object") return false;
        const hasPlanName = typeof sp.planName === "string" && sp.planName.trim().length > 0;
        const hasPlanId = sp.planId != null && sp.planId !== "";
        const hasValidAddons = Array.isArray(sp.addons) && sp.addons.some((a: any) => a && (a.name || a.addonName || a.code));
        return hasPlanName || hasPlanId || hasValidAddons;
      });
    }

    // Reconcile user-selected addons across base plan and subplans for Liberty:
    // Base plan has no addons (mark unavailable unless already present), while
    // subplans mark matched selected addons isAvailable: true and missing ones isAvailable: false.
    if (isLiberty && mappings.dataDirection === "response") {
      const selectedAddons = (
        Array.isArray(contextData?.resolvedAddonMeta)
          ? contextData.resolvedAddonMeta
          : []
      ).filter(Boolean);

      if (selectedAddons.length > 0) {
        const norm = (val: unknown) =>
          String(val ?? "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");

        const matchesAddon = (addonObj: any, sel: any) => {
          if (!addonObj || !sel) return false;
          if (addonObj.id && sel.id && String(addonObj.id) === String(sel.id)) {
            return true;
          }
          const targetName = norm(addonObj.name ?? addonObj.addonName);
          if (!targetName) return false;
          return (
            (sel.name && targetName === norm(sel.name)) ||
            (sel.generalName && targetName === norm(sel.generalName)) ||
            (sel.code && targetName === norm(sel.code))
          );
        };

        const syncSelectedAddons = (addonsList: any[]) => {
          for (const sel of selectedAddons) {
            const existing = addonsList.find((a) => matchesAddon(a, sel));
            if (existing) {
              if (!existing.id && sel.id) existing.id = sel.id;
              if (existing.isAvailable === undefined) {
                existing.isAvailable = true;
              }
            } else {
              addonsList.push({
                id: sel.id,
                name: sel.name,
                premium: 0,
                isAvailable: false,
              });
            }
          }
        };

        if (!Array.isArray(output.addons)) {
          output.addons = [];
        }
        syncSelectedAddons(output.addons);

        if (Array.isArray(output.subplans)) {
          for (const subplan of output.subplans) {
            if (!Array.isArray(subplan.addons)) {
              subplan.addons = [];
            }
            for (const sel of selectedAddons) {
              const existing = subplan.addons.find((a: any) =>
                matchesAddon(a, sel),
              );
              if (existing) {
                if (!existing.id && sel.id) existing.id = sel.id;
                existing.isAvailable = true;
              } else {
                subplan.addons.push({
                  id: sel.id,
                  name: sel.name,
                  premium: 0,
                  isAvailable: false,
                });
              }
            }
          }
        }
      }
    }

    console.log(JSON.stringify(output, null, 2), "Final Outputs");

    return output;
  }
}
