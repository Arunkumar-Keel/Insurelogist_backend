import { v4 as uuidv4 } from "uuid";
import axios from "axios";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { ValidationHandler } from "../../validation-handler/validation.handler";
import { ValidationStage } from "../../validation-handler/validation.types";
import { getValue as getNestedValue } from "../utils/path-utils";
import moment from "moment";

export async function resolveBySourceType(
  inputValue: any,
  mappingConfig: string | any,
  grpc: DynamicGrpcValidationService,
  validator: ValidationHandler,
  fieldPath?: string,
  contextData?: any, // entire internal data, used for COMPUTED_FIELD dependencies
): Promise<any> {
  let config: any;
  if (typeof mappingConfig === "string") {
    try {
      config = JSON.parse(mappingConfig);
    } catch (err) {
      validator.addSimple(
        ValidationStage.GENERATION,
        "Invalid mappingConfig JSON",
        fieldPath,
        mappingConfig,
      );
      return null;
    }
  } else {
    config = mappingConfig;
  }

  let {
    sourceType,
    transformFn,
    resolver,
    value: staticValue,
    conditions,
    generationType,
    formula,
    dependsOn,
    url,
    httpMethod = "GET",
    headers,
    reqBody,
    responsePath,
  } = config;

  let resolvedValue: any = null;

  switch (sourceType) {
    /* =========================
       USER INPUT
    ========================== */
    case "USER_INPUT":
      if (config.sourcePath) {
        resolvedValue = getNestedValue(contextData, config.sourcePath);
      } else {
        resolvedValue = inputValue;
      }
      break;

    /* =========================
       MASTER TABLE LOOKUP
    ========================== */

    case "MASTER_TABLE_LOOKUP": {
      if (!resolver && !config.sources) {
        validator.addSimple(
          ValidationStage.GENERATION,
          "Missing resolver or sources for MASTER_TABLE_LOOKUP",
          fieldPath,
          config,
        );
        return null;
      }

      try {
        // -------------------------------------------------------
        // MULTI-SOURCE: if "sources" array exists
        // supports responseKey (single) OR responseKeys (multi-field)
        // from same GRPC call via cache
        // -------------------------------------------------------

        if (Array.isArray(config.sources) && config.sources.length > 0) {
          const resolvedParts: Record<string, any> = {};
          const grpcCache: Record<string, any> = {};

          for (const source of config.sources) {
            const grpcParams: Record<string, any> = {};

            if (Array.isArray(source.resolver?.params)) {
              for (const param of source.resolver.params) {
                let val = getNestedValue(contextData, param);

                if (
                  val === undefined &&
                  inputValue &&
                  typeof inputValue === "object"
                ) {
                  val = inputValue[param];
                }
                if (val === undefined && source.resolver.params.length === 1) {
                  val = inputValue;
                }

                const payloadKey = source.resolver.payloadKey || param;
                grpcParams[payloadKey] = val;
              }
            }

            // Cache key to avoid duplicate GRPC calls for same method+params
            const cacheKey = `${source.resolver.service}|${source.resolver.method}|${JSON.stringify(grpcParams)}`;

            if (!grpcCache[cacheKey]) {
              grpcCache[cacheKey] = await grpc.verify(
                source.resolver.service,
                source.resolver.method,
                grpcParams,
                source.resolver.method,
                { returnData: true },
              );
            }

            const res = grpcCache[cacheKey];

            // responseKeys: extract multiple fields from one GRPC response
            if (Array.isArray(source.resolver.responseKeys)) {
              for (const rk of source.resolver.responseKeys) {
                resolvedParts[rk.key] = res?.[rk.responseKey];
              }
            } else {
              // responseKey: single field (existing behaviour)
              resolvedParts[source.key] = source.resolver.responseKey
                ? res?.[source.resolver.responseKey]
                : res;
            }
          }

          // -------------------------------------------------------
          // CONCAT with per-field separators + suffix support
          // e.g. "BALENO - ALTURA / PETROL / 1590 CC"
          // separators : [" - ", " / ", " / "]  (between each field)
          // suffix      : { "engineCapacity": " CC" }
          // -------------------------------------------------------
          const tfn = config.transformFn;

          if (tfn?.type === "concat" && Array.isArray(tfn.fields)) {
            const separators: string[] = tfn.separators ?? [];
            const defaultSep: string = tfn.separator ?? " / ";
            const prefix: Record<string, string> = tfn.prefix ?? {}; // ← NEW
            const suffix: Record<string, string> = tfn.suffix ?? {};

            const validFields = tfn.fields.filter(
              (f: string) =>
                resolvedParts[f] !== null &&
                resolvedParts[f] !== undefined &&
                resolvedParts[f] !== "",
            );

            resolvedValue = validFields
              .map((f: string, i: number) => {
                const val = resolvedParts[f];
                const wrapped = `${prefix[f] ?? ""}${val}${suffix[f] ?? ""}`; // ← wrap with prefix+suffix
                return i === 0
                  ? wrapped
                  : `${separators[i - 1] ?? defaultSep}${wrapped}`;
              })
              .join("");

            transformFn = undefined; // prevent applyTransformFn re-processing
          } else {
            resolvedValue = resolvedParts;
          }
          break;
        }

        // -------------------------------------------------------
        // SINGLE SOURCE: existing logic unchanged
        // -------------------------------------------------------
        const grpcParams: Record<string, any> = {};

        if (Array.isArray(resolver.params)) {
          for (const param of resolver.params) {
            let val = getNestedValue(contextData, param);

            if (
              val === undefined &&
              inputValue &&
              typeof inputValue === "object"
            ) {
              val = inputValue[param];
            }
            if (val === undefined && resolver.params.length === 1) {
              val = inputValue;
            }

            const payloadKey = resolver.payloadKey || param;
            grpcParams[payloadKey] = val;
          }
        }

        const res = await grpc.verify(
          resolver.service,
          resolver.method,
          grpcParams,
          resolver.method,
          { returnData: true },
        );

        resolvedValue = resolver.responseKey
          ? res?.[resolver.responseKey]
          : res;
      } catch (err) {
        validator.add({
          stage: ValidationStage.GENERATION,
          fieldPath,
          message: "MASTER_TABLE_LOOKUP GRPC failed",
          value: inputValue,
          meta: err,
        });
        return null;
      }

      break;
    }

    /* =========================
       STATIC VALUE
    ========================== */
    case "STATIC_VALUE":
      resolvedValue = staticValue;
      break;

    /* =========================
       CONDITIONAL LOGIC
    ========================== */

    case "CONDITIONAL_LOGIC":
      {
        const thenResult = resolveConditionalLogic(
          inputValue,
          conditions,
          validator,
          fieldPath,
          contextData, // ← pass contextData so "field" lookup works
        );
        if (thenResult === null || thenResult === undefined) {
          // condition matched with null then → field is empty
          resolvedValue = null;
        } else if (typeof thenResult === "object" && thenResult.sourceType) {
          // nested config → resolve recursively
          // e.g. { sourceType: 'USER_INPUT', transformFn: { type: 'date_format', format: 'DD-MM-YYYY' } }
          resolvedValue = await resolveBySourceType(
            inputValue,
            thenResult,
            grpc,
            validator,
            fieldPath,
            contextData,
          );
        } else {
          // primitive value (string, number, boolean)
          resolvedValue = thenResult;
        }
        break;
      }

      /* =========================
         CONDITIONAL LOGIC HANDLER
      ========================= */
     
      // function resolveConditionalLogic(
      //   inputValue: any,
      //   conditions: any[],
      //   validator: ValidationHandler,
      //   fieldPath?: string,
      //   contextData?: any
      // ): any {
      //   if (!Array.isArray(conditions)) {
      //     validator.addSimple(
      //       ValidationStage.GENERATION,
      //       'Invalid conditions format',
      //       fieldPath,
      //       conditions
      //     );
      //     return null;
      //   }

      //   for (const condition of conditions) {
      //     const { when, field, equals, and, then } = condition;

      //     // DEFAULT — fallback, always matches
      //     if (when === 'DEFAULT') return then;

      //     const compareValue = field
      //       ? getNestedValue(contextData, field)
      //       : inputValue;

      //     const normalised = typeof compareValue === 'string'
      //       ? Number(compareValue)
      //       : compareValue;

      //     let matches = when === 'EQUALS' &&
      //       (compareValue === equals || normalised === equals);

      //     // AND conditions — all must match
      //     if (matches && Array.isArray(and)) {
      //       for (const andCond of and) {
      //         const andVal = getNestedValue(contextData, andCond.field);
      //         const andNorm = typeof andVal === 'string' ? Number(andVal) : andVal;
      //         if (andCond.when === 'EQUALS' &&
      //           andVal !== andCond.equals &&
      //           andNorm !== andCond.equals) {
      //           matches = false;
      //           break;
      //         }
      //       }
      //     }

      //     if (matches) return then;
      //   }

      //   return null;
      // }

function resolveConditionalLogic(
  inputValue: any,
  conditions: any[],
  validator: ValidationHandler,
  fieldPath?: string,
  contextData?: any,
): any {
  if (!Array.isArray(conditions)) {
    validator.addSimple(
      ValidationStage.GENERATION,
      "Invalid conditions format",
      fieldPath,
      conditions,
    );
    return null;
  }

  for (const condition of conditions) {
    const { when, field, equals, and, conditions: nestedConditions, then } = condition;

    // DEFAULT — fallback, always matches
    if (when === "DEFAULT") return then;

    let matches = false;

    // Simple EQUALS check
    if (when === "EQUALS") {
      const compareValue = field
        ? getNestedValue(contextData, field)
        : inputValue;

      const normalised =
        typeof compareValue === "string" ? Number(compareValue) : compareValue;

      matches = compareValue === equals || normalised === equals;
    }

    // AND with nested conditions array (new format)
    if (when === "AND" && Array.isArray(nestedConditions)) {
      matches = nestedConditions.every((c: any) => {
        const val = getNestedValue(contextData, c.field);
        const norm = typeof val === "string" ? Number(val) : val;
        return val === c.equals || norm === c.equals;
      });
    }

    // AND with inline and array (old format)
    if (matches && Array.isArray(and)) {
      matches = and.every((c: any) => {
        const val = getNestedValue(contextData, c.field);
        const norm = typeof val === "string" ? Number(val) : val;
        return val === c.equals || norm === c.equals;
      });
    }

    if (matches) return then;
  }

  return null;
}
    /* =========================
       INTERNAL GENERATION
    ========================== */
    case "INTERNAL_GENERATION":
      if (generationType === "UUID_V4") {
        resolvedValue = uuidv4();
      } else {
        validator.addSimple(
          ValidationStage.GENERATION,
          `Unsupported INTERNAL_GENERATION type: ${generationType}`,
          fieldPath,
          config,
        );
        return null;
      }
      break;
    case "DATE_ARITHMETIC": {
      const baseDate = getNestedValue(contextData, config.sourcePath);
      if (!baseDate) {
        resolvedValue = null;
        break;
      }

      const m = moment(baseDate, [
        "DD/MM/YYYY",
        "YYYY-MM-DD",
        "YYYY-MM-DDTHH:mm:ss",
      ]);
      if (!m.isValid()) {
        resolvedValue = null;
        break;
      }

      if (config.operation === "add") {
        m.add(config.amount, config.unit);
      } else if (config.operation === "subtract") {
        m.subtract(config.amount, config.unit);
      }

      // Optional: chain second operation
      if (config.then) {
        if (config.then.operation === "add") {
          m.add(config.then.amount, config.then.unit);
        } else if (config.then.operation === "subtract") {
          m.subtract(config.then.amount, config.then.unit);
        }
      }

      resolvedValue = m.format(config.format ?? "DD/MM/YYYY");
      break;
    }
    /* =========================
       COMPUTED FIELD
    ========================== */
    case "COMPUTED_FIELD":
      if (!formula) {
        validator.addSimple(
          ValidationStage.GENERATION,
          "Missing formula for COMPUTED_FIELD",
          fieldPath,
          config,
        );
        return null;
      }

      if (formula === "minDOBFromMembers") {
        const members =
          getNestedValue(contextData, "members") ??
          getNestedValue(contextData, "quoteRequest.members") ??
          [];
        if (Array.isArray(members) && members.length > 0) {
          const dates = members
            .map((m: any) => m?.memberDetails?.dateOfBirth)
            .filter(Boolean)
            .map((d: string) => new Date(d));
          resolvedValue = dates.length
            ? new Date(Math.min(...dates.map((d) => d.getTime())))
                .toISOString()
                .split("T")[0]
            : null;
        }
        break;
      }

      if (formula === "buildDiseaseList") {
        const diseaseMap: Array<{ field: string }> = config.diseaseMap ?? [];
        const resolver = config.resolver;
        const today = moment().format("MM/YYYY");
        const list: Array<{
          DiseaseID: string;
          SufferingSince: string;
          TreatmentTaken: string;
          OtherDisease: string;
        }> = [];

        for (const entry of diseaseMap) {
          // UUID from frontend — empty means disease not selected
          const uuid = getNestedValue(contextData, entry.field);
          if (!uuid || uuid === "") continue; // ← correct check: non-empty UUID = selected

          let diseaseCode = uuid; // fallback if GRPC fails

          if (resolver && grpc) {
            try {
              const res = await grpc.verify(
                resolver.service,
                resolver.method,
                {
                  gInsurerId: getNestedValue(contextData, "gInsurerId"),
                  baseKvsId: uuid, // ← the UUID IS the baseKvsId
                },
                resolver.method,
                { returnData: true },
              );
              const code = res?.[resolver.responseKey];
              if (code) diseaseCode = code;
            } catch {
              console.warn(
                `[buildDiseaseList] GRPC failed for field="${entry.field}" uuid="${uuid}"`,
              );
            }
          }

          list.push({
            DiseaseID: diseaseCode,
            SufferingSince: today,
            TreatmentTaken: today,
            OtherDisease: "",
          });
        }

        resolvedValue = list.length > 0 ? list : "";
        break;
      }

      try {
        const values: Record<string, any> = {};
        if (Array.isArray(dependsOn)) {
          for (const dep of dependsOn) {
            values[dep] = getNestedValue(contextData, dep) ?? 0;
          }
        }
        // Unsafe eval alternative: new Function
        // formula is expected like: "field1 + field2"
        resolvedValue = new Function(
          "values",
          `with(values){ return ${formula} }`,
        )(values);
      } catch (err) {
        validator.addSimple(
          ValidationStage.GENERATION,
          `Failed to compute formula: ${err.message}`,
          fieldPath,
          config,
        );
        return null;
      }
      break;

    /* =========================
       EXTERNAL API CALL
    ========================== */
    case "EXTERNAL_API_CALL":
      if (!url) {
        validator.addSimple(
          ValidationStage.GENERATION,
          "Missing URL for EXTERNAL_API_CALL",
          fieldPath,
          config,
        );
        return null;
      }
      try {
        const response = await axios({
          url,
          method: httpMethod,
          headers: headers || {},
          data: reqBody || {},
        });

        if (responsePath) {
          resolvedValue = getNestedValue(response.data, responsePath);
        } else {
          resolvedValue = response.data;
        }
      } catch (err: any) {
        validator.add({
          stage: ValidationStage.GENERATION,
          fieldPath,
          message: "EXTERNAL_API_CALL failed",
          value: inputValue,
          meta: err.message,
        });
        return null;
      }
      break;
    case "ARRAY_FILTER":
      if (!config.arrayPath || !config.filters || !config.returnField) {
        validator.addSimple(
          ValidationStage.GENERATION,
          "Missing arrayPath, filters, or returnField for ARRAY_FILTER",
          fieldPath,
          config,
        );
        return null;
      }
      try {
        const arr = getNestedValue(contextData, config.arrayPath);
        if (Array.isArray(arr)) {
          //  Filter all matches, then pick the one with highest BOValue
          // This avoids picking discount/zero rows when multiple rows share the same Code
          const matches = arr.filter((el: any) =>
            Object.entries(config.filters).every(
              ([key, val]) => el[key] === val,
            ),
          );

          let item: any = null;
          if (matches.length === 1) {
            item = matches[0];
          } else if (matches.length > 1) {
            // Pick the row with the highest BOValue to avoid zero/discount rows
            item = matches.reduce((best: any, curr: any) =>
              (curr[config.returnField] ?? 0) > (best[config.returnField] ?? 0)
                ? curr
                : best,
            );
          }
          resolvedValue = item ? item[config.returnField] : null;
        } else {
          resolvedValue = null;
        }
      } catch (err) {
        validator.add({
          stage: ValidationStage.GENERATION,
          fieldPath,
          message: "ARRAY_FILTER failed",
          value: inputValue,
          meta: err,
        });
        return null;
      }
      break;
    /* =========================
     MULTI ARRAY FILTER SUM
  ========================== */
    case "MULTI_ARRAY_FILTER_SUM": {
      if (!Array.isArray(config.filterGroups)) {
        validator.addSimple(
          ValidationStage.GENERATION,
          "Missing filterGroups for MULTI_ARRAY_FILTER_SUM",
          fieldPath,
          config,
        );
        return null;
      }
      try {
        let total = 0;
        for (const filterConfig of config.filterGroups) {
          const arr = getNestedValue(contextData, filterConfig.arrayPath);
          if (Array.isArray(arr)) {
            const match = arr.find((el: any) =>
              Object.entries(filterConfig.filters).every(
                ([k, v]) => el[k] === v,
              ),
            );
            total += match ? Number(match[filterConfig.returnField] ?? 0) : 0;
          }
        }
        resolvedValue = total;
      } catch (err) {
        validator.add({
          stage: ValidationStage.GENERATION,
          fieldPath,
          message: "MULTI_ARRAY_FILTER_SUM failed",
          value: inputValue,
          meta: err,
        });
        return null;
      }
      break;
    }

    /* =========================
     UNKNOWN SOURCE TYPE
  ========================== */
    default:
      validator.addSimple(
        ValidationStage.GENERATION,
        `Unsupported sourceType: ${sourceType}`,
        fieldPath,
        config,
      );
      return null;
  }
  if (
    (resolvedValue === undefined ||
      resolvedValue === null ||
      resolvedValue === "") &&
    config.default !== undefined
  ) {
    resolvedValue = config.default;
  }
  /* =========================
     APPLY TRANSFORM LAST
  ========================== */
  return applyTransformFn(resolvedValue, transformFn);
}

function toExcelSerial(value: any): number | null {
  if (!value) return null;

  let date: Date;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string") {
    // Handle DD/MM/YYYY
    const parts = value.split("/");
    if (parts.length === 3 && parts[2].length === 4) {
      date = new Date(
        parseInt(parts[2]),
        parseInt(parts[1]) - 1,
        parseInt(parts[0]),
      );
    } else {
      // Handle YYYY-MM-DD or ISO strings
      date = new Date(value);
    }
  } else {
    return null;
  }

  if (isNaN(date.getTime())) return null;

  // Excel epoch: Jan 1, 1900 = serial 1
  const excelEpoch = new Date(1899, 11, 30); // Dec 30, 1899
  const msPerDay = 24 * 60 * 60 * 1000;
  const serial = Math.round((date.getTime() - excelEpoch.getTime()) / msPerDay);

  return serial;
}

/* =========================
   TRANSFORM FUNCTION
========================= */
function applyTransformFn(
  value: any,
  transformFn?: { type: string; format?: string; factor?: number; round?: boolean, map?: Record<string, any>; default?: any;separator?: string; index?: number; }
): any {
  if (value === null || value === undefined || !transformFn) return value;

  switch (transformFn.type) {
    case "to_upper":
      return typeof value === "string" ? value.toUpperCase() : value;
    case "to_lower":
      return typeof value === "string" ? value.toLowerCase() : value;
    case "trim":
      return typeof value === "string" ? value.trim() : value;
    case "number":
      return Number(value);
    case "string":
      return String(value);
    case "date_format":
      return formatDate(value, transformFn.format);
    case "excel_date":
      return toExcelSerial(value);
    case "multiply": {
      const n = Number(value);
      if (isNaN(n)) return value;
      const result = n * (transformFn.factor ?? 1);
      return transformFn.round ? Math.round(result) : result;
    }
    case "strip_percent":
      return typeof value === "string"
        ? Number(value.replace("%", "").trim())
        : Number(value);
 case 'split': {
      if (typeof value !== 'string') return value;
      const separator = transformFn.separator ?? '-';
      const parts = value.split(separator);
      const index = transformFn.index ?? 0;
      return parts[index]?.trim() ?? '';
    }
    default:
      return value;
  }
}

function formatDate(value: any, format?: string): string | null {
  if (!value) return null;

  let date: Date;

  // If value is already a Date
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string") {
    // Detect DD/MM/YYYY
    const parts = value.split("/");
    if (parts.length === 3 && parts[2].length === 4) {
      // DD/MM/YYYY
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1; // month is 0-indexed
      const year = parseInt(parts[2], 10);
      date = new Date(year, month, day);
    } else {
      // fallback for other formats
      date = new Date(value);
    }
  } else {
    return null;
  }

  if (isNaN(date.getTime())) return null;

  const pad = (n: number) => n.toString().padStart(2, "0");

  switch (format) {
    case "YYYY-MM-DD":
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    case "DD/MM/YYYY":
      return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
    case "MM-DD-YYYY":
      return `${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${date.getFullYear()}`;
    case "DD-MM-YYYY":
      return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
    default:
      return date.toISOString();
  }
}
