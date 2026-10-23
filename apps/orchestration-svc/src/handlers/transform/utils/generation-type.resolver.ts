import { v4 as uuidv4 } from "uuid";
import axios from "axios";
import * as crypto from "crypto";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { ValidationHandler } from "../../validation-handler/validation.handler";
import { ValidationStage } from "../../validation-handler/validation.types";
import { getValue as getNestedValue } from "../utils/path-utils";
import moment from "moment";
import { randomUUID } from "crypto";

let appNumberSequence = Math.floor(Math.random() * 10000);

/* =========================
   DEEP PATH RESOLVER
   Generic, index-free recursive walker.

   Given a path like "members.memberDetails.gender" and an object
   that has members as an array, it will:
     - walk plain object keys normally
     - when it hits an array, fan-out into every element and
       continue resolving the remaining path on each one
     - return a single value if only one result, or an array of
       values if multiple (e.g. one per member)

   Never assumes or requires numeric indexes in the path.
========================== */
function resolvePath(obj: any, path: string): any {
  if (obj === null || obj === undefined || path === "" || path === undefined) {
    return undefined;
  }

  const dotIndex = path.indexOf(".");
  const rawKey = dotIndex === -1 ? path : path.slice(0, dotIndex);
  const key = rawKey.replace(/\[.*?\]/g, "");
  const rest = dotIndex === -1 ? "" : path.slice(dotIndex + 1);

  if (Array.isArray(obj)) {
    // Fan-out: resolve this same path segment across every element
    const results = obj
      .map((el: any) => resolvePath(el, path))
      .filter((v: any) => v !== undefined && v !== null && v !== "");

    if (results.length === 0) return undefined;
    if (results.length === 1) return results[0];
    return results; // array of values ΓÇö caller decides what to do with it
  }

  if (typeof obj !== "object") return undefined;

  let value = key !== "" ? obj[key] : undefined;
  const indexMatch = rawKey.match(/\[(\d+)\]/);
  if (indexMatch) {
    const idx = parseInt(indexMatch[1], 10);
    if (Array.isArray(value)) {
      value = value[idx];
    } else if (value === undefined && obj[idx] !== undefined) {
      value = obj[idx];
    } else if (value === undefined && obj[String(idx)] !== undefined) {
      value = obj[String(idx)];
    }
  }

  if (value === undefined) {
    const aliases: Record<string, string> = {
      annualIncome: "annualGrossIncome",
      annualGrossIncome: "annualIncome",
    };

    if (aliases[key]) {
      value = obj[aliases[key]];
      if (indexMatch && Array.isArray(value)) {
        const idx = parseInt(indexMatch[1], 10);
        value = value[idx];
      }
    } else if (key === "fullName" && (obj.firstName || obj.lastName)) {
      value = `${obj.firstName || ""} ${obj.lastName || ""}`.trim();
    }
  }

  if (rest === "") return value;
  return resolvePath(value, rest);
}

/* =========================
   PAYLOAD KEY HELPER
   Last segment of a dot path becomes the GRPC payload key
   when no explicit payloadKey is configured.
   "members.memberDetails.gender" ΓåÆ "gender"
========================== */
function resolveFinalKey(path: string): string {
  const parts = path.split(".").filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

/* =========================
   BASE64 DOCUMENT GUARD
   Cheap sanity check to stop short opaque tokens (e.g. GHI's docId,
   which is sometimes ~100-200 chars and NOT the actual document)
   from being mistaken for a real base64-encoded file.
========================== */
function isLikelyBase64Document(v: any): v is string {
  return typeof v === "string" && v.trim().length > 500; // real documents are always >> this
}

/* =========================
   TENURE MATCHER HELPER
   Matches policy tenure across different representations:
   e.g. "3Y", "3", "3 Years", "3 Year"
========================== */
function isTenureMatch(optTenure: any, reqTenure: any): boolean {
  if (!optTenure || !reqTenure) return false;
  const optStr = String(optTenure).trim().toLowerCase();
  const reqStr = String(reqTenure).trim().toLowerCase();
  if (optStr === reqStr) return true;

  const optNum = optStr.match(/\d+/)?.[0];
  const reqNum = reqStr.match(/\d+/)?.[0];
  if (optNum && reqNum && optNum === reqNum) return true;

  return false;
}

/* =========================
   PARAM RESOLVER HELPER
   Resolves a single param entry against contextData / inputValue.
   param shape:
     - plain string:  "members.memberDetails.gender"
     - object:        { path: "members.memberDetails.gender", key: "gender" }
========================== */
function resolveParam(
  param: string | { path: string; key: string },
  payloadKeyOverride: string | undefined,
  contextData: any,
  inputValue: any,
  isSingleParam: boolean,
): { key: string; value: any } {
  const paramPath = typeof param === "object" ? param.path : param;
  const payloadKey =
    typeof param === "object"
      ? param.key
      : payloadKeyOverride || resolveFinalKey(paramPath);

  // 1. Walk contextData with the generic recursive resolver
  let val = resolvePath(contextData, paramPath);

  // 2. Fallback: original shallow utility (preserves existing simple-path behaviour)
  if (val === undefined) {
    val = getNestedValue(contextData, paramPath);
  }

  // 3. Fallback: try inputValue when it's an object
  if (val === undefined && inputValue && typeof inputValue === "object") {
    val = resolvePath(inputValue, paramPath);
  }

  // 4. Last resort for single-param resolvers: use inputValue as-is
  if (val === undefined && isSingleParam) {
    val = inputValue;
  }

  return { key: payloadKey, value: val };
}

export async function resolveBySourceType(
  inputValue: any,
  mappingConfig: string | any,
  grpc: DynamicGrpcValidationService,
  validator: ValidationHandler,
  fieldPath?: string,
  contextData?: any,
  fileUploadService?: {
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
    expression,
    dependsOn,
    url,
    httpMethod = "GET",
    headers,
    reqBody,
    responsePath,
  } = config;

  formula = formula ?? expression;

  let resolvedValue: any = null;

  switch (sourceType) {
    /* =========================
       USER INPUT
    ========================== */
    case "USER_INPUT":
      if (config.sourcePath) {
        resolvedValue =
          resolvePath(contextData, config.sourcePath) ??
          getNestedValue(contextData, config.sourcePath);
      } else {
        resolvedValue = inputValue;
      }
      break;

    /* =========================
       CONTEXT
       Reads from workflow context using sourcePath.
       Identical resolution to USER_INPUT when sourcePath is present.
       Used for cross-cutting fields (address, proposer, confirmedPolicyStartDate, etc.)
       that are stored in contextData but not in the current array item.
    ========================== */
    case "CONTEXT":
      if (config.sourcePath) {
        // Strip [*] notation before resolving ΓÇö resolvePath handles fan-out automatically
        const cleanPath = config.sourcePath.replace(/\[\*\]/g, "");
        resolvedValue =
          resolvePath(contextData, cleanPath) ??
          getNestedValue(contextData, cleanPath) ??
          resolvePath(contextData, config.sourcePath) ??
          getNestedValue(contextData, config.sourcePath);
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
        // Shared GRPC cache across all calls in this lookup
        // -------------------------------------------------------
        const grpcCache: Record<string, any> = {};

        // -------------------------------------------------------
        // buildParamRows
        //
        // Resolves each param. If a param value is an array (because
        // resolvePath fanned out across e.g. members[]), we zip rows
        // by index ΓÇö not cross-join.
        //
        // Scalar values are broadcast to every row.
        //
        // Example:
        //   param "gender"     ΓåÆ ["uuid-m", "uuid-f"]   (2 members)
        //   param "insurerId"  ΓåÆ "INS-001"               (scalar)
        //   ΓåÆ row 0: { gender: "uuid-m", insurerId: "INS-001" }
        //   ΓåÆ row 1: { gender: "uuid-f", insurerId: "INS-001" }
        // -------------------------------------------------------
        function buildParamRows(
          params: any[],
          payloadKeys: Record<string, string> | undefined,
          payloadKeyOverride: string | undefined,
          contextData: any,
          inputValue: any,
        ): Record<string, any>[] {
          const resolved = params.map((param) => {
            const paramPath = typeof param === "object" ? param.path : param;

            const key =
              typeof param === "object"
                ? param.key
                : payloadKeys?.[paramPath] ||
                payloadKeyOverride ||
                resolveFinalKey(paramPath);

            let val =
              resolvePath(contextData, paramPath) ??
              getNestedValue(contextData, paramPath);

            if (
              val === undefined &&
              inputValue &&
              typeof inputValue === "object"
            ) {
              val = resolvePath(inputValue, paramPath);
            }

            if (val === undefined && params.length === 1) {
              val = inputValue;
            }

            return {
              key,
              values: Array.isArray(val) ? val : [val],
            };
          });

          const maxLen = Math.max(...resolved.map((r) => r.values.length), 1);

          const rows: Record<string, any>[] = [];

          for (let i = 0; i < maxLen; i++) {
            const row: Record<string, any> = {};

            for (const { key, values } of resolved) {
              row[key] = values[i] ?? values[0];
            }

            rows.push(row);
          }

          return rows;
        }

        // -------------------------------------------------------
        // cachedGrpc ΓÇö single GRPC call with dedup cache
        // -------------------------------------------------------
        async function cachedGrpc(
          service: string,
          method: string,
          params: Record<string, any>,
        ): Promise<any> {
          const cacheKey = `${service}|${method}|${JSON.stringify(params)}`;
          if (!(cacheKey in grpcCache)) {
            grpcCache[cacheKey] = await grpc.verify(
              service,
              method,
              params,
              method,
              { returnData: true },
            );
          }
          return grpcCache[cacheKey];
        }

        // -------------------------------------------------------
        // normalise ΓÇö unwrap single-element arrays
        // -------------------------------------------------------
        function normalise(results: any[]): any {
          return results.length === 1 ? results[0] : results;
        }

        // -------------------------------------------------------
        // MULTI-SOURCE: config.sources[]
        // -------------------------------------------------------
        if (Array.isArray(config.sources) && config.sources.length > 0) {
          const resolvedParts: Record<string, any> = {};

          for (const source of config.sources) {
            const rows = Array.isArray(source.resolver.params)
              ? buildParamRows(
                source.resolver.params,
                source.resolver.payloadKeys,
                source.resolver.payloadKey,
                contextData,
                inputValue,
              )
              : [{}];

            const rowResults: any[] = [];
            for (const row of rows) {
              rowResults.push(
                await cachedGrpc(
                  source.resolver.service,
                  source.resolver.method,
                  row,
                ),
              );
            }

            if (Array.isArray(source.resolver.responseKeys)) {
              for (const rk of source.resolver.responseKeys) {
                resolvedParts[rk.key] = normalise(
                  rowResults.map((r) => r?.[rk.responseKey]),
                );
              }
            } else {
              resolvedParts[source.key] = normalise(
                rowResults.map((r) =>
                  source.resolver.responseKey
                    ? r?.[source.resolver.responseKey]
                    : r,
                ),
              );
            }
          }

          // CONCAT transform ΓÇö unchanged behaviour
          const tfn = config.transformFn;
          if (tfn?.type === "concat" && Array.isArray(tfn.fields)) {
            const separators: string[] = tfn.separators ?? [];
            const defaultSep: string = tfn.separator ?? " / ";
            const prefix: Record<string, string> = tfn.prefix ?? {};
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
                const wrapped = `${prefix[f] ?? ""}${val}${suffix[f] ?? ""}`;
                return i === 0
                  ? wrapped
                  : `${separators[i - 1] ?? defaultSep}${wrapped}`;
              })
              .join("");

            transformFn = undefined;
          } else {
            resolvedValue = resolvedParts;
          }
          break;
        }

        // -------------------------------------------------------
        // SINGLE SOURCE - fan-out GRPC per row, collect results
        //
        // A resolver may declare `fallbacks`: additional resolver
        // configs tried in order when the primary lookup fails
        // (gRPC error) or resolves to an empty value. The first
        // non-empty result wins. This lets a field prefer a more
        // specific source (e.g. trim-level insurer code) while
        // still degrading to a broader one (model-level code).
        //
        // Behaviour without `fallbacks` is unchanged.
        // -------------------------------------------------------
        async function resolveVia(cfg: any): Promise<any> {
          const cfgRows = Array.isArray(cfg.params)
            ? buildParamRows(
                cfg.params,
                cfg.payloadKeys,
                cfg.payloadKey,
                contextData,
                inputValue,
              )
            : [{}];

          const cfgResults: any[] = [];
          for (const row of cfgRows) {
            const res = await cachedGrpc(cfg.service, cfg.method, row);
            cfgResults.push(
              cfg.responseKey ? res?.[cfg.responseKey] : res,
            );
          }

          return normalise(cfgResults);
        }

        const chain: any[] = [resolver];
        if (Array.isArray(resolver.fallbacks)) {
          chain.push(...resolver.fallbacks.filter(Boolean));
        }

        let resolved = false;
        let sawEmpty = false;
        let emptyValue: any = undefined;
        let lastError: any = null;

        for (const cfg of chain) {
          try {
            const value = await resolveVia(cfg);
            if (value !== null && value !== undefined && value !== "") {
              resolvedValue = value;
              resolved = true;
              break;
            }
            if (!sawEmpty) {
              emptyValue = value;
              sawEmpty = true;
            }
          } catch (err) {
            lastError = err;
          }
        }

        if (!resolved) {
          // No attempt produced a value.
          // - every attempt errored     -> surface the last error
          // - an attempt resolved empty -> keep the empty value
          //   (preserves the previous silent-null behaviour)
          if (lastError && !sawEmpty) {
            throw lastError;
          }
          if (sawEmpty) {
            resolvedValue = emptyValue;
          }
        }
      } catch (err) {
        console.error(
          "[MASTER_TABLE_LOOKUP ERROR]",
          fieldPath,
          JSON.stringify(err?.message ?? err),
        );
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
    case "CONDITIONAL": {
      const thenResult = resolveConditionalLogic(
        inputValue,
        conditions,
        validator,
        fieldPath,
        contextData,
      );
      if (thenResult === null || thenResult === undefined) {
        resolvedValue = null;
      } else if (typeof thenResult === "object" && thenResult.sourceType) {
        resolvedValue = await resolveBySourceType(
          inputValue,
          thenResult,
          grpc,
          validator,
          fieldPath,
          contextData,
          fileUploadService,
        );
      } else {
        resolvedValue = thenResult;
      }
      break;
    }

    /* =========================
       INTERNAL GENERATION
    ========================== */
    case "INTERNAL_GENERATION":
      if (generationType === "UUID_V4") {
        resolvedValue = uuidv4();
      } else if (generationType === "UUID_V4_NO_HYPHENS") {
        resolvedValue = uuidv4().replace(/-/g, "");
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
      const baseDate =
        resolvePath(contextData, config.sourcePath) ??
        getNestedValue(contextData, config.sourcePath);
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
      if (config.extract) {
        switch (config.extract) {
          case "month":
            resolvedValue = m.month() + 1; // 1-12
            break;
          case "year":
            resolvedValue = m.year();
            break;
          case "day":
            resolvedValue = m.date();
            break;
          default:
            resolvedValue = null;
        }
        break;
      }

      if (config.operation === "add") {
        m.add(config.amount, config.unit);
      } else if (config.operation === "subtract") {
        m.subtract(config.amount, config.unit);
      }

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
    case "FORMULA":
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

      if (formula === "uploadBase64Document" || formula === "uploadDocumentToS3") {

        const firstElem =
          Array.isArray(contextData) ? contextData[0] : (contextData?.[0] || contextData?.["0"]);

        let rawBase64 =
          (config.sourcePath
            ? (resolvePath(contextData, config.sourcePath) ??
              getNestedValue(contextData, config.sourcePath) ??
              resolvePath(firstElem, config.sourcePath) ??
              getNestedValue(firstElem, config.sourcePath))
            : null) ?? inputValue;

        const isUrl =
          typeof rawBase64 === "string" &&
          (rawBase64.startsWith("http://") || rawBase64.startsWith("https://"));

        if (!isUrl && !isLikelyBase64Document(rawBase64)) {
          rawBase64 =
            firstElem?.base64ByteArray ??
            resolvePath(contextData, "[0].base64ByteArray") ??
            getNestedValue(contextData, "[0].base64ByteArray") ??
            resolvePath(contextData, "base64ByteArray") ??
            getNestedValue(contextData, "base64ByteArray") ??
            firstElem?.base64Content ??
            resolvePath(contextData, "[0].base64Content") ??
            getNestedValue(contextData, "[0].base64Content") ??
            resolvePath(contextData, "base64Content") ??
            getNestedValue(contextData, "base64Content") ??
            firstElem?.docContent ??
            firstElem?.documentContent ??
            resolvePath(contextData, "[0].docContent") ??
            resolvePath(contextData, "docContent") ??
            resolvePath(contextData, "[0].documentContent") ??
            resolvePath(contextData, "documentContent") ??
            // GHI-specific: document returned as base64 token in docId field
            firstElem?.docId ??
            resolvePath(contextData, "[0].docId") ??
            getNestedValue(contextData, "[0].docId") ??
            resolvePath(contextData, "docId") ??
            getNestedValue(contextData, "docId");
        }

        const isResolvedUrl =
          typeof rawBase64 === "string" &&
          (rawBase64.startsWith("http://") || rawBase64.startsWith("https://"));

        if (!isResolvedUrl && !isLikelyBase64Document(rawBase64)) {
          // In payment step where Data is an object, return null gracefully without warning
          if (typeof rawBase64 === "object" && rawBase64 !== null) {
            resolvedValue = null;
            break;
          }
          console.warn(
            `[uploadBase64Document] No usable base64 payload found for fieldPath="${fieldPath}" ΓÇö skipping upload`,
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

/* =========================
   CONDITIONAL LOGIC HANDLER
========================== */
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
    const {
      when,
      field,
      equals,
      and,
      conditions: nestedConditions,
      then,
    } = condition;

    if (when === "DEFAULT") return then;

    let matches = false;
    if (when === "CONTAINS") {
      const compareValue = field
        ? (resolvePath(contextData, field) ??
          getNestedValue(contextData, field))
        : inputValue;

      matches =
        typeof compareValue === "string" &&
        typeof equals === "string" &&
        compareValue.includes(equals);
    }
    if (when === "EQUALS") {
      const compareValue = field
        ? (resolvePath(contextData, field) ??
          getNestedValue(contextData, field))
        : inputValue;

      const normalised =
        typeof compareValue === "string" ? Number(compareValue) : compareValue;

      matches =
        compareValue === equals ||
        normalised === equals ||
        (typeof compareValue === "string" &&
          typeof equals === "string" &&
          compareValue.trim().toLowerCase() === equals.trim().toLowerCase());
    }
    if (when === "IN_ARRAY") {
      const compareValue = field
        ? (resolvePath(contextData, field) ??
          getNestedValue(contextData, field))
        : inputValue;

      const haystack =
        resolvePath(contextData, condition.arrayField) ??
        getNestedValue(contextData, condition.arrayField) ??
        [];

      matches =
        Array.isArray(haystack) && haystack.includes(compareValue ?? equals);
    }
    if (when === "AND" && Array.isArray(nestedConditions)) {
      matches = nestedConditions.every((c: any) => {
        const val =
          resolvePath(contextData, c.field) ??
          getNestedValue(contextData, c.field);
        const norm = typeof val === "string" ? Number(val) : val;
        return val === c.equals || norm === c.equals;
      });
    }

    if (when === "EXISTS" || when === "NOT_EMPTY") {
      const val = field
        ? (resolvePath(contextData, field) ??
          getNestedValue(contextData, field))
        : inputValue;
      matches =
        typeof val === "string"
          ? val.trim() !== ""
          : val !== null && val !== undefined;
    }
    if (when === "NOT_EXISTS") {
      const val = field
        ? (resolvePath(contextData, field) ??
          getNestedValue(contextData, field))
        : inputValue;
      matches = val === null || val === undefined || val === "";
    }
    if (matches && Array.isArray(and)) {
      matches = and.every((c: any) => {
        const val =
          resolvePath(contextData, c.field) ??
          getNestedValue(contextData, c.field);
        const norm = typeof val === "string" ? Number(val) : val;
        return val === c.equals || norm === c.equals;
      });
    }

    if (matches) return then;
  }

  return null;
}

/* =========================
   EXCEL SERIAL DATE
========================== */
// function toExcelSerial(value: any): number | null | string {
//   if (!value) return "";
//   let date: Date;

//   if (value instanceof Date) {
//     date = value;
//   } else if (typeof value === "string") {
//     const parts = value.split("/");
//     if (parts.length === 3 && parts[2].length === 4) {
//       date = new Date(
//         parseInt(parts[2]),
//         parseInt(parts[1]) - 1,
//         parseInt(parts[0]),
//       );
//     } else {
//       date = new Date(value);
//     }
//   } else {
//     return null;
//   }

//   if (isNaN(date.getTime())) return null;

//   const excelEpoch = new Date(1899, 11, 30);
//   const msPerDay = 24 * 60 * 60 * 1000;
//   const serial = Math.round((date.getTime() - excelEpoch.getTime()) / msPerDay);

//   return serial;
// }
function toExcelSerial(value: any): number | null | string {
  if (!value) return "";

  let year: number, month: number, day: number;

  if (value instanceof Date) {
    year = value.getFullYear();
    month = value.getMonth();
    day = value.getDate();
  } else if (typeof value === "string") {
    const parts = value.split("/");
    if (parts.length === 3 && parts[2].length === 4) {
      // DD/MM/YYYY
      day = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      year = parseInt(parts[2], 10);
    } else {
      // Fall back to native parsing (handles ISO YYYY-MM-DD, etc.)
      const d = new Date(value);
      if (isNaN(d.getTime())) return null;
      // Date-only ISO strings parse as UTC ΓÇö read back with UTC getters
      // so we don't silently pick up a local-timezone shift.
      year = d.getUTCFullYear();
      month = d.getUTCMonth();
      day = d.getUTCDate();
    }
  } else {
    return null;
  }

  const serialDate = Date.UTC(year, month, day);
  if (isNaN(serialDate)) return null;

  const excelEpoch = Date.UTC(1899, 11, 30); // Excel's day 0
  const msPerDay = 24 * 60 * 60 * 1000;

  return Math.round((serialDate - excelEpoch) / msPerDay);
}
/* =========================
   TRANSFORM FUNCTION
========================== */
function applyTransformFn(
  value: any,
  transformFn?: {
    type: string;
    format?: string;
    factor?: number;
    round?: boolean;
    decimals?: number;
    map?: Record<string, any>;
    default?: any;
    separator?: string;
    index?: number;
    pattern?: string;
    flags?: string;
    replacement?: string;
    start?: number;
    end?: number;
    limit?: number;
    length?: number;
  },
): any {
  if (!transformFn) return value;

  if (transformFn.type === "calculateAge" || transformFn.type === "age") {
    if (value) {
      const dob = moment(value, [
        "DD/MM/YYYY",
        "YYYY-MM-DD",
        "YYYY-MM-DDTHH:mm:ss",
      ]);
      if (dob.isValid()) {
        return moment().diff(dob, "years").toString();
      }
    }
    return "";
  }

  // to_array must run even for null/undefined so it can still produce [""]
  if (transformFn.type === "to_array") {
    return [value ?? ""];
  }
  switch (transformFn.type) {
    case "to_upper":
      return typeof value === "string" ? value.toUpperCase() : value;
    case "to_lower":
      return typeof value === "string" ? value.toLowerCase() : value;
    case "trim":
      return typeof value === "string" ? value.trim() : value;
    case "slice":
    case "substring": {
      if (value === undefined || value === null) return value;
      const strVal = String(value);
      const start = transformFn.start ?? 0;
      const end =
        transformFn.end ??
        transformFn.limit ??
        transformFn.length;
      return end !== undefined ? strVal.slice(start, end) : strVal.slice(start);
    }
    case "number":
      return Number(value);
    case "string":
      return String(value);
    case "currency_to_number": {
      let num: number | null;
      if (typeof value === "string") {
        const cleaned = value.replace(/[^0-9.-]+/g, "");
        num = cleaned ? Number(cleaned) : null;
      } else {
        num = Number(value);
      }
      if (num === null || isNaN(num)) return null;
      if (transformFn.decimals !== undefined) {
        const factor = Math.pow(10, transformFn.decimals);
        return Math.round(num * factor) / factor;
      }
      return num;
    }
    case "regex_replace": {
      if (typeof value !== "string") return value;
      const pattern = new RegExp(
        transformFn.pattern ?? "",
        transformFn.flags ?? "g",
      );
      return value.replace(pattern, transformFn.replacement ?? "");
    }
    case "date_format":
      return formatDate(value, transformFn.format);
    case "excel_date":
      return toExcelSerial(value);
    case "round": {
      const n = Number(value);
      if (isNaN(n)) return value;
      const decimals = transformFn.decimals ?? 0;
      const factor = Math.pow(10, decimals);
      return Math.round(n * factor) / factor;
    }
    case "multiply": {
      const n = Number(value);
      if (isNaN(n)) return value;
      const result = n * (transformFn.factor ?? 1);
      return transformFn.round ? Math.round(result) : result;
    }
    case "to_paise": {
      const n = Number(value);
      if (isNaN(n)) return value;
      return String(Math.round(n * 100));
    }
    case "strip_percent":
      return typeof value === "string"
        ? Number(value.replace("%", "").trim())
        : Number(value);
    case "map": {
      const mapObj = transformFn.map || {};
      const key = String(value);
      return mapObj.hasOwnProperty(key)
        ? mapObj[key]
        : (transformFn.default ?? value);
    }
    case "split": {
      if (typeof value !== "string") return value;
      const separator = transformFn.separator ?? "-";
      const parts = value.split(separator);
      const index = transformFn.index ?? 0;
      return parts[index]?.trim() ?? "";
    }
    case "prefix": {
      if (value === undefined || value === null || value === "") return value;
      const valStr = String(value);
      const prefixStr = (transformFn as any).prefix ?? "";
      return valStr.startsWith(prefixStr) ? valStr : `${prefixStr}${valStr}`;
    }
    case "suffix": {
      if (value === undefined || value === null || value === "") return value;
      const valStr = String(value);
      const suffixStr = (transformFn as any).suffix ?? "";
      return valStr.endsWith(suffixStr) ? valStr : `${valStr}${suffixStr}`;
    }
    case "to_array":
      return [value];
    default:
      return value;
  }
}

/* =========================
   DATE FORMATTER
========================== */
function formatDate(value: any, format?: string): string | null {
  if (!value) return null;

  let date: Date;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string") {
    // Γ£à Try DD/MM/YYYY
    const slashParts = value.split("/");
    if (slashParts.length === 3 && slashParts[2].length === 4) {
      const day = parseInt(slashParts[0], 10);
      const month = parseInt(slashParts[1], 10) - 1;
      const year = parseInt(slashParts[2], 10);
      date = new Date(year, month, day);
    }
    // Γ£à Try DD-MM-YYYY (e.g. "30-08-1997")
    else if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
      const [d, m, y] = value.split("-");
      date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    }
    // Γ£à Try YYYY-MM-DD (ISO)
    else if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
      date = new Date(value);
    } else {
      date = new Date(value);
    }
  } else {
    return null;
  }

  if (isNaN(date.getTime())) return null;

  const pad = (n: number) => n.toString().padStart(2, "0");
  const MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  switch (format) {
    case "YYYY-MM-DD":
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    case "YYYY-MM-DD[T]00:00:00":
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T00:00:00`;
    case "DD/MM/YYYY":
      return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
    case "MM-DD-YYYY":
      return `${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${date.getFullYear()}`;
    case "DD-MM-YYYY":
      return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
    case "DD-MMM-YYYY":
      return `${pad(date.getDate())}-${MONTHS[date.getMonth()]}-${date.getFullYear()}`;
    default:
      return date.toISOString();
  }
}
