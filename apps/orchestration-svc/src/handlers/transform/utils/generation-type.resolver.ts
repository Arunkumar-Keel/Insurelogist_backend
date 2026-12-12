// D:\KEEL\Insurologist_Backend\apps\orchestration-svc\src\handlers\transform\utils\generation-type.resolver.ts

import { v4 as uuidv4 } from "uuid";
import axios from "axios";
import * as crypto from "crypto";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { ValidationHandler } from "../../validation-handler/validation.handler";
import { ValidationStage } from "../../validation-handler/validation.types";
import { getValue as getNestedValue } from "../utils/path-utils";
import { resolveMedicalQuestionnaireTree } from "./medical-questionnaire-tree.resolver";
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
    return results; // array of values — caller decides what to do with it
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
      // Changes made for Liberty: fallback to case-insensitive key lookup in resolvePath
    } else if (typeof obj === "object" && obj !== null && !Array.isArray(obj)) {
      const lowerKey = key.toLowerCase();
      const foundKey = Object.keys(obj).find((k) => k.toLowerCase() === lowerKey);
      if (foundKey) {
        value = obj[foundKey];
        if (indexMatch && Array.isArray(value)) {
          const idx = parseInt(indexMatch[1], 10);
          value = value[idx];
        }
      }
    }
  }

  if (rest === "") return value;
  return resolvePath(value, rest);
}

/* =========================
   PAYLOAD KEY HELPER
   Last segment of a dot path becomes the GRPC payload key
   when no explicit payloadKey is configured.
   "members.memberDetails.gender" → "gender"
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

/* =========================
   AUTO-DETECT BASE64 PAYLOAD  (opt-in: mapping config "autoDetect": true)
   Used when the insurer's key name for the document is not known: takes the
   base64-looking string (> 500 chars) from the response, preferring a PDF ("JVBER...").
   Mappings that do not set autoDetect are not affected.
========================== */
function stripDataUri(v: string): string {
  return v.includes(";base64,") ? v.split(";base64,").pop()! : v;
}

function collectBase64Candidates(node: any, out: string[], depth = 0): void {
  if (node == null || depth > 8) return;

  if (typeof node === "string") {
    const v = stripDataUri(node);

    if (v.trim().length > 500 && /^[A-Za-z0-9+/=\s]+$/.test(v.slice(0, 2000))) out.push(node);

    return;
  }

  if (Array.isArray(node)) {
    for (const item of node) collectBase64Candidates(item, out, depth + 1);

    return;
  }

  if (typeof node === "object") {
    for (const key of Object.keys(node)) collectBase64Candidates(node[key], out, depth + 1);
  }
}

function findBase64Payload(node: any): string | null {
  const candidates: string[] = [];

  collectBase64Candidates(node, candidates);

  if (!candidates.length) return null;

  const pdfs = candidates.filter((c) => stripDataUri(c).trim().startsWith("JVBER"));
  const pool = pdfs.length ? pdfs : candidates;

  return pool.sort((a, b) => b.length - a.length)[0];
}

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
      subFolder?: string,
    ): Promise<any>;
  },
): Promise<any> {
  let config: any = mappingConfig;
  while (typeof config === "string") {
    try {
      config = JSON.parse(config);
    } catch (err) {
      if (config === mappingConfig) {
        validator.addSimple(
          ValidationStage.GENERATION,
          "Invalid mappingConfig JSON",
          fieldPath,
          mappingConfig,
        );
        return null;
      }
      break;
    }
  }

  if (!config || typeof config !== "object") {
    return inputValue ?? null;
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
      // Changes made for Liberty: apply configured default fallback when USER_INPUT value is empty
      if (
        (resolvedValue === undefined ||
          resolvedValue === null ||
          resolvedValue === "") &&
        (config.defaultValue !== undefined ||
          config.default !== undefined ||
          config.value !== undefined)
      ) {
        resolvedValue =
          config.defaultValue ?? config.default ?? config.value;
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
        // Strip [*] notation before resolving — resolvePath handles fan-out automatically
        const cleanPath = config.sourcePath.replace(/\[\*\]/g, "");
        resolvedValue =
          resolvePath(contextData, cleanPath) ??
          getNestedValue(contextData, cleanPath) ??
          resolvePath(contextData, config.sourcePath) ??
          getNestedValue(contextData, config.sourcePath) ??
          config.default ??
          config.value;
      } else {
        resolvedValue = inputValue ?? config.default ?? config.value;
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
        // by index — not cross-join.
        //
        // Scalar values are broadcast to every row.
        //
        // Example:
        //   param "gender"     → ["uuid-m", "uuid-f"]   (2 members)
        //   param "insurerId"  → "INS-001"               (scalar)
        //   → row 0: { gender: "uuid-m", insurerId: "INS-001" }
        //   → row 1: { gender: "uuid-f", insurerId: "INS-001" }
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
        // cachedGrpc — single GRPC call with dedup cache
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
        // normalise — unwrap single-element arrays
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

          // CONCAT transform — unchanged behaviour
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
        // SINGLE SOURCE — fan-out GRPC per row, collect results
        // -------------------------------------------------------
        // Changes made for Liberty: support optional resolver.fallbacks chain when primary gRPC lookup fails or is empty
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
      let baseDate: any = null;
      if (
        config.sourcePath === "CURRENT_DATE" ||
        config.sourcePath === "NOW" ||
        config.sourcePath === "today"
      ) {
        baseDate = moment();
      } else if (config.sourcePath) {
        baseDate =
          resolvePath(contextData, config.sourcePath) ??
          getNestedValue(contextData, config.sourcePath);
      } else if (Array.isArray(config.sourcePaths)) {
        for (const p of config.sourcePaths) {
          const val =
            resolvePath(contextData, p) ?? getNestedValue(contextData, p);
          if (val) {
            baseDate = val;
            break;
          }
        }
      }

      if (
        !baseDate &&
        (config.fallbackToCurrentDate ||
          (!config.sourcePath && !config.sourcePaths))
      ) {
        baseDate = moment();
      }

      if (!baseDate) {
        resolvedValue = null;
        break;
      }

      const m = moment.isMoment(baseDate)
        ? baseDate.clone()
        : moment(baseDate, [
            "DD/MM/YYYY",
            "YYYY-MM-DD",
            "YYYY-MM-DDTHH:mm:ss",
            "DD-MM-YYYY",
            "YYYY-MM",
            "MM/YYYY",
            "YYYY",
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

      let amount = Number.isFinite(Number(config.amount))
        ? Number(config.amount)
        : 1;

      // Dynamically adjust tenure years for policy duration calculations (e.g., 2Y, 3Y, 4Y)
      if (
        config.unit === "years" &&
        config.operation === "add" &&
        typeof config.sourcePath === "string" &&
        (config.sourcePath.toLowerCase().includes("policystartdate") ||
          config.sourcePath.toLowerCase().includes("effectivedate"))
      ) {
        const tenureStr = String(
          resolvePath(contextData, "resolvedPolicyTenure") ??
          getNestedValue(contextData, "resolvedPolicyTenure") ??
          contextData?.policyTenure ??
          contextData?.basicDetails?.policyTenure ??
          resolvePath(contextData, "basicDetails.policyTenure") ??
          getNestedValue(contextData, "basicDetails.policyTenure") ??
          "",
        );
        const match = tenureStr.match(/\d+/);
        if (match) {
          const tenureYears = parseInt(match[0], 10);
          if (tenureYears > 0) {
            amount = tenureYears;
          }
        }
      }

      if (config.operation === "add") {
        m.add(amount, config.unit);
      } else if (config.operation === "subtract") {
        m.subtract(amount, config.unit);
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

      if (formula === "extractBase64Document") {
        const strip = (v: string) => (v.includes(";base64,") ? v.split(";base64,").pop()! : v);
        const found: string[] = [];
        const scan = (node: any, depth = 0) => {
          if (node == null || depth > 8) return;

          if (typeof node === "string") {
            const v = strip(node).trim();

            if (v.length > 500 && /^[A-Za-z0-9+/=\s]+$/.test(v.slice(0, 2000))) found.push(v);

            return;
          }

          if (typeof node === "object") {
            for (const k of Object.keys(node)) scan(node[k], depth + 1);
          }
        };

        // 1) the configured key (e.g. "pdfData")
        let doc: any = config.sourcePath
          ? (resolvePath(contextData, config.sourcePath) ?? getNestedValue(contextData, config.sourcePath))
          : null;

        if (typeof doc === "string" && strip(doc).trim().length > 500) {
          doc = strip(doc).trim();
        } else {
          // 2) key name differs: take the PDF-looking base64 string from the response
          scan(contextData);

          const pdfs = found.filter((c) => c.startsWith("JVBER"));

          doc = (pdfs.length ? pdfs : found).sort((a, b) => b.length - a.length)[0] ?? null;
        }

        resolvedValue = doc ? String(doc).replace(/\s+/g, "") : null;
        break;
      }

      if (
        formula === "uploadBase64Document" ||
        formula === "uploadDocumentToS3"
      ) {
        const firstElem = Array.isArray(contextData)
          ? contextData[0]
          : contextData?.[0] || contextData?.["0"];

        const candidateBase64 =
          (config.sourcePath
            ? (resolvePath(contextData, config.sourcePath) ??
              getNestedValue(contextData, config.sourcePath) ??
              resolvePath(firstElem, config.sourcePath) ??
              getNestedValue(firstElem, config.sourcePath))
            : null) ??
          firstElem?.policyBytePDF ??
          resolvePath(contextData, "[0].policyBytePDF") ??
          getNestedValue(contextData, "[0].policyBytePDF") ??
          resolvePath(contextData, "policyBytePDF") ??
          getNestedValue(contextData, "policyBytePDF") ??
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

        let rawBase64 = isLikelyBase64Document(candidateBase64)
          ? candidateBase64
          : (candidateBase64 ?? inputValue);

        const isUrl =
          typeof rawBase64 === "string" &&
          (rawBase64.startsWith("http://") || rawBase64.startsWith("https://"));

        if (!isUrl && !isLikelyBase64Document(rawBase64)) {
          rawBase64 = candidateBase64;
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
            `[uploadBase64Document] No usable base64 or URL payload found for fieldPath="${fieldPath}" — skipping upload`,
          );
          resolvedValue = null;
          break;
        }

        if (!fileUploadService?.uploadBuffer) {
          validator.addSimple(
            ValidationStage.GENERATION,
            "uploadBase64Document: fileUploadService.uploadBuffer not provided to resolver",
            fieldPath,
            config,
          );
          return null;
        }

        try {
          // Changes made for Liberty: preserve proposalNumber filename priority with PolicyNumber/PolicyNo fallback
          const proposalNumber =
            resolvePath(contextData, "proposalNumber") ??
            getNestedValue(contextData, "proposalNumber") ??
            resolvePath(contextData, "proposalNo") ??
            getNestedValue(contextData, "proposalNo") ??
            resolvePath(contextData, "policyNo") ??
            getNestedValue(contextData, "policyNo") ??
            resolvePath(contextData, "PolicyNo") ??
            getNestedValue(contextData, "PolicyNo") ??
            resolvePath(contextData, "policyNumber") ??
            getNestedValue(contextData, "policyNumber") ??
            resolvePath(contextData, "PolicyNumber") ??
            getNestedValue(contextData, "PolicyNumber") ??
            resolvePath(contextData, "policyId") ??
            getNestedValue(contextData, "policyId") ??
            resolvePath(contextData, "orderId") ??
            getNestedValue(contextData, "orderId") ??
            resolvePath(contextData, "transactionId") ??
            getNestedValue(contextData, "transactionId");

          const extension = config.extension || "pdf";
          const filename = proposalNumber
            ? `${proposalNumber}.${extension}`
            : config.fileName || `policy_${Date.now()}.${extension}`;
          const pathEnvKey =
            config.pathEnvKey ||
            (config.subFolder ? "UPLOAD_PATH_GENERAL_INSURER" : "UPLOAD_INS_LEADS_POL_DOC");
          const subFolder = config.subFolder;
          let mimeType = config.mimeType || "application/pdf";
          let buffer: Buffer;

          if (isResolvedUrl) {
            console.log(
              `[uploadDocumentToS3] Downloading document from URL: ${rawBase64}`,
            );
            const axios = require("axios");
            const dlResp = await axios.get(rawBase64, {
              responseType: "arraybuffer",
              timeout: 15000,
            });
            buffer = Buffer.from(dlResp.data);
            const contentType = dlResp.headers?.["content-type"];
            if (contentType && !contentType.includes("text/html")) {
              mimeType = contentType;
            }
            console.log(
              `[uploadDocumentToS3] Downloaded ${buffer.length} bytes from URL`,
            );
          } else {
            console.log(
              `[uploadBase64Document] Resolved base64 payload for fieldPath="${fieldPath}", length=${rawBase64.trim().length} chars`,
            );
            const cleanBase64 = rawBase64.includes(";base64,")
              ? rawBase64.split(";base64,").pop()!
              : rawBase64;
            buffer = Buffer.from(cleanBase64, "base64");
          }

          console.log(
            `[uploadBase64Document] Uploading "${filename}" (${buffer.length} bytes, ${mimeType}) to pathEnvKey="${pathEnvKey}"`,
          );

          const uploadResult = await fileUploadService.uploadBuffer(
            buffer,
            filename,
            mimeType,
            pathEnvKey,
            true,
            true,
            subFolder,
          );

          resolvedValue =
            uploadResult?.url || (isResolvedUrl ? rawBase64 : null);

          if (resolvedValue) {
            console.log(
              `[uploadBase64Document] Upload succeeded for "${filename}" → ${resolvedValue}`,
            );
          } else {
            console.warn(
              `[uploadBase64Document] Upload call completed but returned no URL for "${filename}"`,
            );
          }
        } catch (err: any) {
          console.error(
            `[uploadBase64Document] Failed to upload document for fieldPath="${fieldPath}":`,
            err?.message || err,
          );
          validator.addSimple(
            ValidationStage.GENERATION,
            `uploadBase64Document: failed to upload document: ${err.message}`,
            fieldPath,
            config,
          );
          resolvedValue = isResolvedUrl ? rawBase64 : null;
        }
        break;
      }

      if (formula === "deriveSalutation") {
        let gender =
          resolvePath(contextData, "gender") ??
          getNestedValue(contextData, "gender");
        if (!gender && contextData._childItem?.memberDetails) {
          gender = contextData._childItem.memberDetails.gender;
        }

        let maritalStatus =
          resolvePath(contextData, "maritalStatus") ??
          getNestedValue(contextData, "maritalStatus");
        if (!maritalStatus && contextData._childItem?.memberDetails) {
          maritalStatus = contextData._childItem.memberDetails.maritalStatus;
        }

        const isMale = gender === "1111a1a1-aaaa-4aaa-9aaa-000000000001";
        const isMarried =
          maritalStatus === "a1b2fr4566r-e5f6-4a71-b8c9-0t5e2f3a4006";

        let baseKvsId = "";
        if (isMale) {
          baseKvsId = "4444d4d4-dddd-4ddd-9ddd-000000000004"; // Mr.
        } else {
          baseKvsId = isMarried
            ? "5555e5e5-eeee-4eee-8eee-000000000005"
            : "6666f6f6-ffff-4fff-7fff-000000000006"; // Mrs. or Ms.
        }

        const gInsurerId =
          resolvePath(contextData, "gInsurerId") ??
          getNestedValue(contextData, "gInsurerId") ??
          resolvePath(contextData, "quoteRequest.gInsurerId");

        if (gInsurerId && grpc) {
          try {
            const res = await grpc.verify(
              "motor_insurer",
              "GetInsurerKeyValueByPolicy",
              { gInsurerId, baseKvsId },
              "GetInsurerKeyValueByPolicy",
              { returnData: true },
            );
            resolvedValue = res?.code ?? null;
          } catch (err) {
            console.error("[deriveSalutation GRPC failed]", err);
            resolvedValue = null;
          }
        } else {
          resolvedValue = baseKvsId;
        }
        break;
      }

      if (formula === "deriveProposalSalutation") {
        let gender: string | undefined;
        let maritalStatus: string | undefined;

        const currentItem =
          contextData._sourceItem ??
          contextData._childItem ??
          contextData._item;

        if (currentItem) {
          gender = currentItem.gender ?? currentItem.memberDetails?.gender;
          maritalStatus =
            currentItem.maritalStatus ??
            currentItem.memberDetails?.maritalStatus;
        } else {
          gender =
            resolvePath(contextData, "proposer.gender") ??
            getNestedValue(contextData, "proposer.gender") ??
            resolvePath(contextData, "gender") ??
            getNestedValue(contextData, "gender");
          maritalStatus =
            resolvePath(contextData, "proposer.maritalStatus") ??
            getNestedValue(contextData, "proposer.maritalStatus") ??
            resolvePath(contextData, "maritalStatus") ??
            getNestedValue(contextData, "maritalStatus");
        }

        const isMale =
          gender === "1111a1a1-aaaa-4aaa-9aaa-000000000001" ||
          gender === "M" ||
          gender === "Male";

        const isMarried =
          maritalStatus === "a1b2fr4566r-e5f6-4a71-b8c9-0t5e2f3a4006" ||
          maritalStatus === "MARRIED" ||
          maritalStatus === "Married";

        let baseKvsId = "";
        let fallbackCode = "";

        if (isMale) {
          baseKvsId = "4444d4d4-dddd-4ddd-9ddd-000000000004"; // Mr.
          fallbackCode = "Mr.";
        } else {
          if (isMarried) {
            baseKvsId = "5555e5e5-eeee-4eee-8eee-000000000005"; // Mrs.
            fallbackCode = "Mrs.";
          } else {
            baseKvsId = "6666f6f6-ffff-4fff-7fff-000000000006"; // Ms.
            fallbackCode = "Ms.";
          }
        }

        const gInsurerId =
          resolvePath(contextData, "gInsurerId") ??
          getNestedValue(contextData, "gInsurerId") ??
          resolvePath(contextData, "quoteRequest.gInsurerId") ??
          config.gInsurerId;

        if (gInsurerId && grpc) {
          try {
            const res = await grpc.verify(
              "motor_insurer",
              "GetInsurerKeyValueByPolicy",
              { gInsurerId, baseKvsId },
              "GetInsurerKeyValueByPolicy",
              { returnData: true },
            );
            resolvedValue = res?.code || fallbackCode;
          } catch (err) {
            resolvedValue = fallbackCode;
          }
        } else {
          resolvedValue = fallbackCode;
        }
        break;
      }

      if (formula === "calculateAge" || formula === "age") {
        const currentItem =
          contextData._sourceItem ??
          contextData._childItem ??
          contextData._item ??
          inputValue ??
          contextData;

        let dobStr =
          (config.sourcePath
            ? (resolvePath(contextData, config.sourcePath) ??
              getNestedValue(contextData, config.sourcePath))
            : undefined) ??
          currentItem?.dateOfBirth ??
          currentItem?.memberDetails?.dateOfBirth ??
          contextData?.dateOfBirth;

        if (dobStr) {
          const dob = moment(dobStr, [
            "DD/MM/YYYY",
            "YYYY-MM-DD",
            "YYYY-MM-DDTHH:mm:ss",
          ]);
          if (dob.isValid()) {
            resolvedValue = moment().diff(dob, "years").toString();
          } else {
            resolvedValue = "";
          }
        } else {
          resolvedValue = "";
        }
        break;
      }

      if (formula === "minDOBFromMembers") {
        const members =
          resolvePath(contextData, "members") ??
          getNestedValue(contextData, "members") ??
          resolvePath(contextData, "quoteRequest.members") ??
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

      if (formula === "buildMedicalQuestionnaireTree") {
        resolvedValue = await resolveMedicalQuestionnaireTree({
          config,
          contextData: contextData ?? {},
          inputValue,
          grpc,
          validator,
          fieldPath,
        });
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
          const uuid =
            resolvePath(contextData, entry.field) ??
            getNestedValue(contextData, entry.field);
          if (!uuid || uuid === "") continue;

          let diseaseCode = uuid;

          if (resolver && grpc) {
            try {
              const res = await grpc.verify(
                resolver.service,
                resolver.method,
                {
                  gInsurerId:
                    resolvePath(contextData, "gInsurerId") ??
                    getNestedValue(contextData, "gInsurerId"),
                  baseKvsId: uuid,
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

      if (formula === "getAddonValue") {
        const addonId = config.addonId;
        const gInsurerId =
          contextData?.gInsurerId ??
          contextData?.quoteRequest?.gInsurerId ??
          contextData?.workFlowInPut?.gInsurerId;
        const iPlanVariantId =
          contextData?.iPlanVariantId ??
          contextData?.quoteRequest?.iPlanVariantId ??
          contextData?.workFlowInPut?.iPlanVariantId ??
          contextData?.variantId ??
          contextData?.variantID ??
          contextData?.workFlowInPut?.variantId ??
          contextData?.workFlowInPut?.variantID ??
          contextData?.basicDetails?.variantId;

        // ── FAST PATH: inside a nested-loop iteration the current child is
        //    already injected as _childItem.  Use it directly when it matches
        //    the configured addonId — this avoids the global coversArray scan
        //    that can be stale if Promise.all has already mutated member.covers.
        const childItemCandidate = contextData?._childItem;
        let selectedCover: any =
          childItemCandidate &&
            (childItemCandidate?.addonId === addonId ||
              childItemCandidate?.gAddonId === addonId)
            ? childItemCandidate
            : null;

        if (!selectedCover) {
          // ── FALLBACK: global scan across all covers in context ──────────
          let coversArray: any[] = [];
          if (Array.isArray(contextData?.covers)) {
            coversArray = coversArray.concat(contextData.covers);
          }
          if (Array.isArray(contextData?.workFlowInPut?.covers)) {
            coversArray = coversArray.concat(contextData.workFlowInPut.covers);
          }
          if (Array.isArray(contextData?.quoteRequest?.covers)) {
            coversArray = coversArray.concat(contextData.quoteRequest.covers);
          }

          const membersLists = [
            contextData?.members,
            contextData?.workFlowInPut?.members,
            contextData?.quoteRequest?.members,
          ];
          for (const members of membersLists) {
            if (Array.isArray(members)) {
              for (const member of members) {
                if (Array.isArray(member?.covers)) {
                  coversArray = coversArray.concat(member.covers);
                }
              }
            }
          }

          selectedCover =
            coversArray.find(
              (c: any) => c?.addonId === addonId || c?.gAddonId === addonId,
            ) ?? null;
        }

        const fallbackValue = config.defaultValue ?? null;

        if (!gInsurerId || !grpc) {
          resolvedValue =
            selectedCover?.selectedValue !== undefined
              ? String(selectedCover.selectedValue)
              : fallbackValue;
          break;
        }

        try {
          const insurerAddonRes: any = await grpc
            .verify(
              "motor_insurer",
              "GetInsurerAddons",
              {
                gAddonId: addonId,
                gInsurerId,
                ...(iPlanVariantId ? { iPlanVariantId } : {}),
              },
              "GetInsurerAddons",
              { returnData: true },
            )
            .catch(() => null);

          let configObj: any = insurerAddonRes?.config;
          if (typeof configObj === "string") {
            try {
              configObj = JSON.parse(configObj);
            } catch (_) { }
          }

          if (
            selectedCover &&
            selectedCover.selectedValue !== undefined &&
            configObj?.valueMapping?.[selectedCover.selectedValue] !== undefined
          ) {
            resolvedValue = String(
              configObj.valueMapping[selectedCover.selectedValue],
            );
          } else if (
            selectedCover &&
            selectedCover.selectedValue !== undefined
          ) {
            resolvedValue = String(selectedCover.selectedValue);
          } else if (configObj?.defaultValue !== undefined) {
            // DB-configured default value for this variant/addon
            resolvedValue = String(configObj.defaultValue);
          } else if (configObj?.isMandatory || configObj?.isDefault) {
            resolvedValue = configObj?.benefitCode
              ? String(configObj.benefitCode)
              : (fallbackValue ?? "Y");
          } else if (selectedCover) {
            resolvedValue = configObj?.benefitCode
              ? String(configObj.benefitCode)
              : (fallbackValue ?? "Y");
          } else {
            resolvedValue = fallbackValue;
          }
        } catch (err) {
          console.error("[getAddonValue GRPC failed]", err);
          resolvedValue = fallbackValue;
        }
        break;
      }

      if (formula === "buildCoverAttributes") {
        const item = contextData._childItem ?? inputValue ?? contextData;
        const addonId = item?.addonId;
        const selectedValue = item?.selectedValue;
        const gInsurerId =
          contextData?.gInsurerId ?? contextData?.quoteRequest?.gInsurerId;

        if (!addonId || !gInsurerId || !grpc) {
          resolvedValue = null;
          break;
        }

        try {
          const insurerAddonRes = await grpc.verify(
            "motor_insurer",
            "GetInsurerAddons",
            { gAddonId: addonId, gInsurerId },
            "GetInsurerAddons",
            { returnData: true },
          );

          let configObj: any = insurerAddonRes?.config;
          if (typeof configObj === "string") {
            try {
              configObj = JSON.parse(configObj);
            } catch (_) { }
          }

          const mappedVal =
            selectedValue && configObj?.valueMapping?.[selectedValue]
              ? String(configObj.valueMapping[selectedValue])
              : null;

          if (mappedVal) {
            const attrName =
              configObj?.attributeName ?? item?.name ?? "Attribute";
            resolvedValue = [
              {
                name: attrName,
                value: mappedVal,
              },
            ];
          } else {
            resolvedValue = null;
          }
        } catch (err) {
          console.error("[buildCoverAttributes GRPC failed]", err);
          resolvedValue = null;
        }
        break;
      }

      if (formula === "buildSbiAlphaCoverageList") {
        const coversArray = Array.isArray(contextData?.covers)
          ? contextData.covers
          : [];
        const gInsurerId =
          contextData?.gInsurerId ?? contextData?.quoteRequest?.gInsurerId;
        const iPlanVariantId =
          contextData?.iPlanVariantId ??
          contextData?.quoteRequest?.iPlanVariantId ??
          contextData?.workFlowInPut?.iPlanVariantId ??
          contextData?.variantId ??
          contextData?.variantID ??
          contextData?.workFlowInPut?.variantId ??
          contextData?.workFlowInPut?.variantID ??
          contextData?.basicDetails?.variantId;

        if (!gInsurerId || !grpc) {
          resolvedValue = null;
          break;
        }

        try {
          // Resolve the member's base sum insured dynamically
          let memberSI = "0";
          const siUuid =
            contextData?.memberDetails?.applicableSumInsured ??
            contextData?.applicableSumInsured ??
            contextData?.sumInsured ??
            contextData?.memberDetails?.sumInsured ??
            contextData?.basicDetails?.applicableSumInsured ??
            contextData?.basicDetails?.sumInsured ??
            contextData?.confirmedSumInsured;

          if (siUuid) {
            if (typeof siUuid === "string" && siUuid.includes("-") && grpc) {
              try {
                const siRes = await grpc.verify(
                  "motor_insurer",
                  "GetInsurerKeyValueByPolicy",
                  { baseKvsId: siUuid, gInsurerId },
                  "GetInsurerKeyValueByPolicy",
                  { returnData: true },
                );
                if (siRes?.code) {
                  memberSI = String(siRes.code).replace(/,/g, "");
                }
              } catch (err) {
                console.warn(
                  "Failed to resolve applicableSumInsured for SBI",
                  err,
                );
              }
            } else if (!isNaN(Number(String(siUuid).replace(/,/g, "")))) {
              memberSI = String(siUuid).replace(/,/g, "");
            }
          }

          if (
            memberSI === "0" &&
            contextData?.confirmedSumInsured &&
            !isNaN(Number(String(contextData.confirmedSumInsured).replace(/,/g, "")))
          ) {
            memberSI = String(contextData.confirmedSumInsured).replace(/,/g, "");
          }

          const coverageMap = new Map<
            string,
            { benefits: any[]; benefitCodes: Set<string>; siField?: string }
          >();

          const addBenefitToGroup = (
            group: string,
            benefitCode: string,
            siField?: string,
          ) => {
            if (!coverageMap.has(group)) {
              coverageMap.set(group, {
                benefits: [],
                benefitCodes: new Set<string>(),
                siField,
              });
            }
            const groupData = coverageMap.get(group)!;
            if (!groupData.benefitCodes.has(benefitCode)) {
              groupData.benefitCodes.add(benefitCode);
              groupData.benefits.push({ ProductElementCode: benefitCode });
            }
            if (siField && !groupData.siField) {
              groupData.siField = siField;
            }
          };

          // 1. Fetch all insurer addons configured for this variant from DB
          let variantAddons: any[] = [];
          try {
            const listRes: any = await grpc.verify(
              "motor_insurer",
              "ListInsurerAddons",
              {
                gInsurerId,
                ...(iPlanVariantId ? { iPlanVariantId } : {}),
                limit: 100,
              },
              "ListInsurerAddons",
              { returnData: true },
            );
            if (Array.isArray(listRes?.items)) {
              variantAddons = listRes.items;
            }
          } catch (err) {
            console.warn(
              "[buildSbiAlphaCoverageList] ListInsurerAddons failed, falling back to per-cover lookup",
              err,
            );
          }

          // 2. Identify user-selected cover IDs
          const selectedAddonIds = new Set<string>();
          for (const item of coversArray) {
            if (item?.addonId) selectedAddonIds.add(String(item.addonId));
            if (item?.gAddonId) selectedAddonIds.add(String(item.gAddonId));
            if (item?.id) selectedAddonIds.add(String(item.id));
          }

          // 3. Process DB addons: automatically add any mandatory/default addon OR user-selected addon
          for (const addon of variantAddons) {
            let configObj: any = addon?.config;
            if (typeof configObj === "string") {
              try {
                configObj = JSON.parse(configObj);
              } catch (_) { }
            }

            if (!configObj?.coverageGroup || !configObj?.benefitCode) continue;

            const isSelected =
              selectedAddonIds.has(String(addon.id)) ||
              selectedAddonIds.has(String(addon.gAddonId)) ||
              selectedAddonIds.has(String(addon.code));

            const isMandatory =
              configObj.isMandatory === true || configObj.isDefault === true;

            if (isSelected || isMandatory) {
              addBenefitToGroup(
                configObj.coverageGroup,
                configObj.benefitCode,
                configObj.sumInsuredField,
              );
            }
          }

          // 4. Also process any covers in coversArray that might not have been in ListInsurerAddons
          for (const item of coversArray) {
            const addonId = item.addonId ?? item.gAddonId;
            if (!addonId) continue;

            const alreadyMapped = Array.from(coverageMap.values()).some((g) =>
              g.benefitCodes.has(item.code || item.benefitCode),
            );
            if (alreadyMapped) continue;

            try {
              const insurerAddonRes: any = await grpc.verify(
                "motor_insurer",
                "GetInsurerAddons",
                {
                  gAddonId: addonId,
                  gInsurerId,
                  ...(iPlanVariantId ? { iPlanVariantId } : {}),
                },
                "GetInsurerAddons",
                { returnData: true },
              );

              let configObj: any = insurerAddonRes?.config;
              if (typeof configObj === "string") {
                try {
                  configObj = JSON.parse(configObj);
                } catch (_) { }
              }

              if (configObj?.coverageGroup && configObj?.benefitCode) {
                addBenefitToGroup(
                  configObj.coverageGroup,
                  configObj.benefitCode,
                  configObj.sumInsuredField,
                );
              }
            } catch (err) {
              console.warn(
                `[buildSbiAlphaCoverageList] GetInsurerAddons failed for ${addonId}`,
                err,
              );
            }
          }

          // 5. Ensure core base hospitalization benefits (HOSPIZ) are always present with DIYHospizSI
          const defaultHospizBenefits = [
            "AME_BEN",
            "NHV_PRHO",
            "NHV_POHO",
            "NHV_DCT",
            "ASAN_B04",
            "NHV_DH",
            "CBONUS",
            "BA_SURGERY",
          ];
          for (const b of defaultHospizBenefits) {
            addBenefitToGroup("HOSPIZ", b, "DIYHospizSI");
          }

          // 5b. Ensure in-built essential benefits (ESSENTIAL) are always present
          const defaultEssentialBenefits = [
            "NHV_AM",
            "CAB001",
            "ORGDO",
            "MODTR",
            "RESTORE",
          ];
          for (const b of defaultEssentialBenefits) {
            addBenefitToGroup("ESSENTIAL", b);
          }

          // HHC001 (Home Health Care) is included only for Ultimate variant
          const isUltimate =
            iPlanVariantId === "sbivar-0000-4000-8000-000000000001" ||
            contextData?.variantCode === "1" ||
            contextData?.basicDetails?.variantCode === "1";

          if (isUltimate) {
            addBenefitToGroup("ESSENTIAL", "HHC001");
          } else {
            const essentialGroup = coverageMap.get("ESSENTIAL");
            if (essentialGroup) {
              essentialGroup.benefitCodes.delete("HHC001");
              essentialGroup.benefits = essentialGroup.benefits.filter(
                (b) => b.ProductElementCode !== "HHC001",
              );
            }
          }

          // 5c. Ensure in-built special benefits (SPECIAL) are present for both variants
          addBenefitToGroup("SPECIAL", "CONV01");

          // 6. Build the final coverageList structure
          const coverageList: any[] = [];
          for (const [group, data] of coverageMap.entries()) {
            const coverageObj: any = {
              ProductElementCode: group,
              PolicyBenefitList: data.benefits,
            };

            // Inject the SI field if configured (e.g., DIYHospizSI)
            if (data.siField) {
              coverageObj[data.siField] = memberSI;
            }

            coverageList.push(coverageObj);
          }

          resolvedValue = coverageList.length > 0 ? coverageList : null;
        } catch (err) {
          console.error("[buildSbiAlphaCoverageList GRPC failed]", err);
          resolvedValue = null;
        }
        break;
      }

      if (formula === "sum") {
        const paths: string[] = config.sourcePaths ?? [];
        let total = 0;
        for (const p of paths) {
          const val =
            resolvePath(contextData, p) ?? getNestedValue(contextData, p) ?? 0;
          total += Number(val) || 0;
        }
        resolvedValue = total;
        break;
      }
      // Changes made for Liberty: add unbilled TP coverages (+18% GST) to Quote net/gst/total when Quote TotalTPPremiumValue omits them
      if (formula === "libertyReconciledPremium") {
        const num = (path: string) =>
          Number(resolvePath(contextData, path) ?? getNestedValue(contextData, path) ?? 0) || 0;
        const baseVal = num(config.sourcePath);
        const totalTp = num("TotalTPPremiumValue");
        const itemizedTp =
          num("BasicTPPremium") +
          num("FuelKitValueTPpremium") +
          num("GeographicalExtensionForTPPremium") +
          num("PAToUnnmaedPassengerValue") +
          num("PatoPaidDrivervalue") +
          num("LegalliabilityToPaidDriverValue") +
          num("LegalliabilityToEmployeeValue") +
          num("LLtoNonFarePayingPassengerValue");
        const unbilledTp = totalTp > 0 ? Math.max(0, itemizedTp - totalTp) : 0;
        if (unbilledTp <= 0) {
          resolvedValue = baseVal;
        } else if (config.component === "net") {
          resolvedValue = Math.round(baseVal + unbilledTp);
        } else if (config.component === "gst") {
          resolvedValue = Number((baseVal + unbilledTp * 0.18).toFixed(2));
        } else {
          resolvedValue = Math.round(
            num(config.netPath) + unbilledTp + num(config.gstPath) + unbilledTp * 0.18,
          );
        }
        break;
      }
      if (formula === "generateApplicationNumber") {
        const ts = Date.now().toString(); // 13 digits
        appNumberSequence = (appNumberSequence + 1) % 10000;
        const seq = appNumberSequence.toString().padStart(4, "0"); // 4 digits
        resolvedValue = (ts + seq).slice(0, 17);
        break;
      }
      if (formula === "generateExternalReferenceNumber") {
        const prefix = config.prefix ?? "ERN";
        const ts = Date.now().toString(36).toUpperCase(); // base36 timestamp, ~8 chars
        const random = Math.random().toString(36).slice(2, 8).toUpperCase(); // 6 chars random
        resolvedValue = `${prefix}${ts}${random}`.slice(0, 25);
        break;
      }
      if (formula === "generateRandomReference") {
        resolvedValue = uuidv4();
        break;
      }
      if (formula === "currentDate") {
        const format = config.params?.format || "YYYY-MM-DD HH:mm:ss";
        resolvedValue = moment().utcOffset(330).format(format); // IST timezone
        break;
      }

      if (
        formula === "calculateHeightCm" ||
        formula === "convertFeetInchToCm"
      ) {
        const currentItem =
          contextData._sourceItem ??
          contextData._childItem ??
          contextData._item ??
          inputValue ??
          contextData;

        const ft = Number(
          currentItem?.heightFeet ??
          currentItem?.heightFt ??
          currentItem?.height_ft ??
          currentItem?.feet ??
          0,
        );
        const inch = Number(
          currentItem?.heightInch ??
          currentItem?.heightInches ??
          currentItem?.height_in ??
          currentItem?.inches ??
          0,
        );

        if (ft > 0 || inch > 0) {
          resolvedValue = Math.round(ft * 30.48 + inch * 2.54);
        } else if (currentItem?.heightCm || currentItem?.height) {
          resolvedValue = Number(currentItem.heightCm || currentItem.height);
        } else {
          resolvedValue = "";
        }
        break;
      }

      if (formula === "calculateBMI" || formula === "calculateBmi") {
        const currentItem =
          contextData._sourceItem ??
          contextData._childItem ??
          contextData._item ??
          inputValue ??
          contextData;

        const ft = Number(
          (config.heightFeetPath
            ? (resolvePath(contextData, config.heightFeetPath) ??
              getNestedValue(contextData, config.heightFeetPath))
            : undefined) ??
          currentItem?.heightFeet ??
          currentItem?.heightFt ??
          currentItem?.height_ft ??
          currentItem?.feet ??
          currentItem?.memberDetails?.heightFeet ??
          contextData?.heightFeet ??
          0,
        );

        const inch = Number(
          (config.heightInchPath
            ? (resolvePath(contextData, config.heightInchPath) ??
              getNestedValue(contextData, config.heightInchPath))
            : undefined) ??
          currentItem?.heightInch ??
          currentItem?.heightInches ??
          currentItem?.height_in ??
          currentItem?.inches ??
          currentItem?.memberDetails?.heightInch ??
          contextData?.heightInch ??
          0,
        );

        let heightCm = 0;
        if (ft > 0 || inch > 0) {
          heightCm = ft * 30.48 + inch * 2.54;
        } else {
          heightCm = Number(
            (config.heightCmPath
              ? (resolvePath(contextData, config.heightCmPath) ??
                getNestedValue(contextData, config.heightCmPath))
              : undefined) ??
            currentItem?.heightCm ??
            currentItem?.heightOfTheInsuredInCms ??
            currentItem?.height ??
            currentItem?.memberDetails?.heightCm ??
            currentItem?.memberDetails?.heightOfTheInsuredInCms ??
            contextData?.heightCm ??
            contextData?.height ??
            0,
          );
        }

        const weight = Number(
          (config.weightPath
            ? (resolvePath(contextData, config.weightPath) ??
              getNestedValue(contextData, config.weightPath))
            : undefined) ??
          currentItem?.weightKg ??
          currentItem?.weightInKgs ??
          currentItem?.weight ??
          currentItem?.weight_kg ??
          currentItem?.memberDetails?.weightKg ??
          currentItem?.memberDetails?.weightInKgs ??
          currentItem?.memberDetails?.weight ??
          contextData?.weightKg ??
          contextData?.weightInKgs ??
          contextData?.weight ??
          0,
        );

        if (heightCm > 0 && weight > 0) {
          const heightM = heightCm / 100;
          const bmi = weight / (heightM * heightM);
          const decimals =
            config.decimalPlaces !== undefined ? config.decimalPlaces : 1;
          resolvedValue = Number(bmi.toFixed(decimals));
        } else if (currentItem?.bmi && Number(currentItem.bmi) > 0) {
          resolvedValue = Number(currentItem.bmi);
        } else {
          resolvedValue = "";
        }
        break;
      }

      if (formula === "buildBenefitCode") {
        const item = contextData._childItem ?? inputValue ?? contextData;
        if (item?.coverCode || item?.code || item?.benefitCode) {
          resolvedValue = item.coverCode || item.code || item.benefitCode;
          break;
        }
        const addonId = item?.addonId;
        const gInsurerId =
          contextData?.gInsurerId ??
          contextData?.quoteRequest?.gInsurerId ??
          "b6e2d4f9-1a7c-4f8e-92d5-6c3a0b7e5f21";
        if (addonId && grpc) {
          try {
            const res = await grpc.verify(
              "motor_insurer",
              "GetInsurerAddons",
              { gAddonId: addonId, gInsurerId },
              "GetInsurerAddons",
              { returnData: true },
            );
            resolvedValue = res?.code || res?.addonCode || item?.name;
          } catch {
            resolvedValue = item?.name;
          }
        } else {
          resolvedValue = item?.name;
        }
        break;
      }

      if (formula === "buildCoverCode") {
        const subProduct =
          resolvePath(contextData, "subProductKeyName") ??
          getNestedValue(contextData, "subProductKeyName");

        /**
         * SELECTED ADDONS
         */
        const selectedAddons =
          resolvePath(contextData, "addonKeyNames") ??
          getNestedValue(contextData, "addonKeyNames") ??
          [];

        console.log(selectedAddons, "selectedAddons");

        /**
         * ONLY FOR PRIVATE CAR
         */
        if (subProduct !== "Private Car") {
          resolvedValue = null;
          break;
        }

        /**
         * NORMALIZE FUNCTION
         */
        const normalize = (value: any = "") =>
          value
            .toString()
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");

        /**
         * ADDON PACKAGE MAPPING
         */
        const addOnsMapping: Record<string, string[]> = {
          STRSA: ["RoadSide Assistance"],

          STZDP: [
            "Zero Depreciation",
            "RoadSide Assistance",
            "Loss of Personal Belongings",
            "Key Replacement",
          ],

          ZDCNS: [
            "Zero Depreciation",
            "RoadSide Assistance",
            "Loss of Personal Belongings",
            "Key Replacement",
            "Consumable Cover",
          ],

          ZDCNE: [
            "Zero Depreciation",
            "RoadSide Assistance",
            "Loss of Personal Belongings",
            "Key Replacement",
            "Consumable Cover",
            "Engine Protector",
          ],

          ZDCNT: [
            "Zero Depreciation",
            "RoadSide Assistance",
            "Loss of Personal Belongings",
            "Key Replacement",
            "Consumable Cover",
            "Tyre",
          ],

          ZDCET: [
            "Zero Depreciation",
            "RoadSide Assistance",
            "Loss of Personal Belongings",
            "Key Replacement",
            "Consumable Cover",
            "Engine Protector",
            "Tyre",
          ],

          ZCETR: [
            "Zero Depreciation",
            "RoadSide Assistance",
            "Loss of Personal Belongings",
            "Key Replacement",
            "Consumable Cover",
            "Engine Protector",
            "Tyre",
            "Return To Invoice",
          ],
        };

        /**
         * GET ALL VALID PACKAGE ADDONS
         * IGNORE STANDALONE ADDONS
         * LIKE DAILY CASH / NCB PROTECTOR
         */
        const allPackageAddons = new Set(
          Object.values(addOnsMapping).flat().map(normalize),
        );

        /**
         * NORMALIZED SELECTED ADDONS
         * FILTER ONLY PACKAGE RELATED ADDONS
         */
        const normalizedSelected = selectedAddons
          .map(normalize)
          .filter((addon) => allPackageAddons.has(addon));

        console.log(normalizedSelected, "normalizedSelected");

        /**
         * NO VALID PACKAGE ADDONS
         */
        if (!normalizedSelected.length) {
          resolvedValue = "";
          break;
        }

        let bestCode: string | null = null;
        let bestLength = Infinity;

        /**
         * FIND BEST MATCH
         */
        for (const [code, combo] of Object.entries(addOnsMapping)) {
          const normalizedCombo = combo.map(normalize);

          /**
           * CHECK ALL SELECTED PACKAGE ADDONS
           * EXIST INSIDE PACKAGE
           */
          const isSubset = normalizedSelected.every((addon) =>
            normalizedCombo.includes(addon),
          );

          console.log(code, isSubset, "isSubset");

          /**
           * PICK SMALLEST MATCHING PACKAGE
           */
          if (isSubset && normalizedCombo.length < bestLength) {
            bestLength = normalizedCombo.length;
            bestCode = code;
          }
        }

        /**
         * FINAL VALUE
         */
        resolvedValue = bestCode || "";

        console.log(resolvedValue, "resolvedValue");

        break;
      }
      if (formula === "todayDate") {
        const fmt = config.format ?? "YYYY-MM-DD";
        resolvedValue = moment().format(fmt);
        break;
      }

      if (formula === "todayPlusDays") {
        const fmt = config.format ?? "YYYY-MM-DD";
        const days = config.days ?? 30;
        resolvedValue = moment().add(days, "days").format(fmt);
        break;
      }

      if (formula === "generateMemberGuid") {
        const idx = typeof contextData?._arrayIndex === "number" ? contextData._arrayIndex : 0;
        resolvedValue =
          contextData?.member?.guid ??
          contextData?.memberDetails?.guid ??
          contextData?.guid ??
          `member${idx + 1}`;
        break;
      }




      /* -------------------------------------------------------
         buildCholaMotorPaymentMsg / buildNicMotorPaymentMsg

         Constructs the BillDesk pipe-delimited msg parameter for
         Chola / NIC Motor payment and appends an HMAC-SHA256 checksum.

         Expected pipe field order (22 segments before checksum, BillDesk PG v2.0):
           [0]  merchantId        e.g. CHOLABKAGR / NTLINBKAGR
           [1]  txnRef            e.g. PY000000186881
           [2]  txnDate           NA
           [3]  amount            e.g. 24640.00
           [4]  na1               NA
           [5]  na2               NA
           [6]  na3               NA
           [7]  currency          INR
           [8]  na4               NA
           [9]  returnType2       R
           [10] securityId        e.g. cholabkagr / NTLINEVGRD-NA
           [11] na5               NA
           [12] na6               NA
           [13] paymentMode       F
           [14] txtadditional1    NA (Chola) / 6723211 (NIC)
           [15] txtadditional2    EVERGUARDIBPLTD (Chola) / EVERGUARD (NIC)
           [16] txtadditional3    NA
           [17] txtadditional4    NA
           [18] txtadditional5    NA
           [19] txtadditional6    NA
           [20] txtadditional7    NA
           [21] redirectUrl       <- from CALLBACK_BASE_URL
           then  |  <HMAC-SHA256 checksum>
      ------------------------------------------------------- */
      if (
        formula === "buildCholaMotorPaymentMsg" ||
        formula === "buildNicMotorPaymentMsg"
      ) {
        const isNic = formula === "buildNicMotorPaymentMsg";
        try {
          const resolveField = (pathOrLiteral: string): string => {
            if (!pathOrLiteral || pathOrLiteral === "NA") return "NA";
            const fromCtx =
              resolvePath(contextData, pathOrLiteral) ??
              getNestedValue(contextData, pathOrLiteral);
            const val =
              fromCtx !== undefined && fromCtx !== null
                ? String(fromCtx)
                : pathOrLiteral;
            return typeof val === "string" ? val.trim() : val;
          };

          const f = config.fields ?? {};

          const resolveAmount = (pathOrLiteral: string): string => {
            const raw = resolveField(pathOrLiteral);
            if (raw && raw !== pathOrLiteral) {
              const num = parseFloat(raw);
              return !isNaN(num) ? num.toFixed(2) : raw;
            }
            const fallbackRaw =
              contextData?.total_amount ??
              contextData?.premium?.totalPremium ??
              contextData?.totalPremium;
            if (
              fallbackRaw !== undefined &&
              fallbackRaw !== null &&
              String(fallbackRaw).trim() !== ""
            ) {
              const num = parseFloat(String(fallbackRaw));
              return !isNaN(num) ? num.toFixed(2) : String(fallbackRaw).trim();
            }
            return raw === pathOrLiteral ? "" : raw;
          };

          const resolveTxnRef = (): string => {
            const key = f.txnRef ?? "payment_id";
            const fromCtx =
              resolvePath(contextData, key) ??
              getNestedValue(contextData, key);
            if (
              fromCtx !== undefined &&
              fromCtx !== null &&
              String(fromCtx).trim() !== ""
            ) {
              return String(fromCtx).trim();
            }
            if (!isNic) {
              return resolveField(key);
            }
            const fallback =
              contextData?.payment_id ??
              contextData?.paymentId ??
              contextData?.quoteNumber ??
              contextData?.proposalNumber ??
              contextData?.ProposalNo ??
              contextData?.entityId;
            return fallback !== undefined &&
              fallback !== null &&
              String(fallback).trim() !== ""
              ? String(fallback).trim()
              : "NA";
          };

          // ── Resolve MerchantID & SecurityID ───────────────────────────
          const envMerchantId = (
            isNic
              ? process.env.NIC_BILLDESK_MERCHANT_ID
              : process.env.CHOLA_BILLDESK_MERCHANT_ID
          )?.trim();
          const configuredMerchantId = f.merchantId
            ? resolveField(f.merchantId)
            : "";
          const resolvedMerchantId = isNic
            ? envMerchantId ||
            (configuredMerchantId && configuredMerchantId !== "NA"
              ? configuredMerchantId
              : "NTLINBKAGR")
            : envMerchantId ||
            (configuredMerchantId &&
              configuredMerchantId !== "NA" &&
              configuredMerchantId !== "CHMSGIUAT1"
              ? configuredMerchantId
              : envMerchantId || configuredMerchantId || "CHOLABKAGR");

          const envSecurityId = (
            isNic
              ? process.env.NIC_BILLDESK_SECURITY_ID
              : process.env.CHOLA_BILLDESK_SECURITY_ID
          )?.trim();
          const configuredSecurityId = f.securityId ?? f.merchantIdLower;
          const resolvedSecurityId = isNic
            ? envSecurityId ||
            (configuredSecurityId && configuredSecurityId !== "NA"
              ? resolveField(configuredSecurityId)
              : "NTLINEVGRD-NA")
            : envSecurityId ||
            (configuredSecurityId &&
              configuredSecurityId !== "NA" &&
              configuredSecurityId !== "chmsgiuat1"
              ? resolveField(configuredSecurityId)
              : resolvedMerchantId.toLowerCase());

          // ── Resolve Additional Info 1 & 2 ─────────────────────────────
          const configuredAdditionalInfo1 =
            f.additionalInfo1 ?? f.txtadditional1 ?? f.na7;
          const resolvedAdditionalInfo1 = isNic
            ? (configuredAdditionalInfo1 && configuredAdditionalInfo1 !== "NA"
              ? resolveField(configuredAdditionalInfo1)
              : undefined) ||
            process.env.NIC_BILLDESK_ADDITIONAL_INFO1?.trim() ||
            "6723211"
            : resolveField(configuredAdditionalInfo1 ?? "NA");

          const envSubBillerId = (
            isNic
              ? process.env.NIC_BILLDESK_ADDITIONAL_INFO2
              : process.env.CHOLA_SUB_BILLER_ID
          )?.trim();
          const configuredAdditionalInfo2 =
            f.additionalInfo2 ??
            f.txtadditional2 ??
            f.subBillerId ??
            (f.na8 && f.na8 !== "NA" ? f.na8 : undefined);
          const fromCtxSubBiller =
            contextData?.additionalInfo2 ??
            contextData?.subBillerId ??
            contextData?.txtadditional2;

          let resolvedAdditionalInfo2 = isNic ? "EVERGUARD" : "EVERGUARDIBPLTD";
          if (configuredAdditionalInfo2) {
            const resolved = resolveField(configuredAdditionalInfo2);
            if (resolved && resolved !== "NA") {
              resolvedAdditionalInfo2 = resolved;
            }
          } else if (
            fromCtxSubBiller &&
            String(fromCtxSubBiller).trim() &&
            String(fromCtxSubBiller) !== "NA"
          ) {
            resolvedAdditionalInfo2 = String(fromCtxSubBiller).trim();
          } else if (envSubBillerId) {
            resolvedAdditionalInfo2 = envSubBillerId;
          }

          const segments: string[] = [
            resolvedMerchantId,                                                 // [0] MerchantID
            resolveTxnRef(),                                                    // [1] UniqueTxnID
            resolveField(f.txnDate ?? "NA"),                                    // [2] TxnDate / NA
            resolveAmount(f.amount ?? "total_amount"),                          // [3] TxnAmount
            resolveField(f.na1 ?? "NA"),                                        // [4] NA
            resolveField(f.na2 ?? "NA"),                                        // [5] NA
            resolveField(f.na3 ?? "NA"),                                        // [6] NA
            resolveField(f.currency ?? "INR"),                                  // [7] CurrencyType (INR)
            resolveField(f.na4 ?? "NA"),                                        // [8] NA
            resolveField(f.returnType2 ?? "R"),                                 // [9] TypeField1 (R)
            resolvedSecurityId,                                                 // [10] SecurityID
            resolveField(f.na5 ?? "NA"),                                        // [11] NA
            resolveField(f.na6 ?? "NA"),                                        // [12] NA
            resolveField(f.paymentMode ?? "F"),                                 // [13] TypeField2 (F)
            resolvedAdditionalInfo1,                                            // [14] txtadditional1
            resolvedAdditionalInfo2,                                            // [15] txtadditional2
            resolveField(f.additionalInfo3 ?? f.txtadditional3 ?? f.na9 ?? "NA"),  // [16] txtadditional3
            resolveField(f.additionalInfo4 ?? f.txtadditional4 ?? f.na10 ?? "NA"), // [17] txtadditional4
            resolveField(f.additionalInfo5 ?? f.txtadditional5 ?? f.na11 ?? "NA"), // [18] txtadditional5
            resolveField(f.additionalInfo6 ?? f.txtadditional6 ?? f.na12 ?? "NA"), // [19] txtadditional6
            resolveField(f.additionalInfo7 ?? f.txtadditional7 ?? f.na13 ?? "NA"), // [20] txtadditional7
          ];

          // ── Redirect URL (constructed dynamically from CALLBACK_BASE_URL) ────────
          const callbackBase =
            process.env.CALLBACK_BASE_URL ||
            process.env.ORCHESTRATION_BASE_URL ||
            process.env.CALLBACK_URL;
          const resolvedCode = (
            contextData?.insurerCode ||
            contextData?.companyCode ||
            contextData?.insurer ||
            (isNic ? "NIC" : "CM")
          ).toUpperCase();

          if (!callbackBase) {
            throw new Error(
              `Backend payment callback URL is not configured. Please set CALLBACK_BASE_URL in environment.`,
            );
          }

          const cleanBase = callbackBase.replace(/\/$/, "");
          let redirectUrl = cleanBase.includes("/api/v1/webhook")
            ? `${cleanBase}/${resolvedCode}/payment/callback`
            : `${cleanBase}/api/v1/webhook/${resolvedCode}/payment/callback`;

          const isShareFlow = Boolean(
            contextData?.isSharedPayment === true ||
            contextData?.isSharedPayment === "true" ||
            contextData?.isShare === true ||
            contextData?.isShare === "true" ||
            contextData?.isCustomerShare === true ||
            contextData?.source === "share" ||
            contextData?.channel === "share" ||
            contextData?.channel === "customer_portal"
          );

          if (isShareFlow) {
            redirectUrl += "?source=share";
          }

          segments.push(redirectUrl);

          // ── Build raw pipe-delimited message ─────────────────────────
          const rawMessage = segments.join("|");

          // ── HMAC-SHA256 checksum ─────────────────────────────────────
          const checksumEnvName = isNic
            ? "NIC_MOTOR_PAYMENT_CHECKSUM_KEY"
            : "CHOLA_MOTOR_PAYMENT_CHECKSUM_KEY";
          const checksumKey =
            (isNic
              ? process.env.NIC_MOTOR_PAYMENT_CHECKSUM_KEY
              : process.env.CHOLA_MOTOR_PAYMENT_CHECKSUM_KEY) ??
            config.checksumKey ??
            "";

          if (!checksumKey) {
            validator.addSimple(
              ValidationStage.GENERATION,
              `${formula}: ${checksumEnvName} env var is not set`,
              fieldPath,
              config,
            );
            resolvedValue = null;
            break;
          }

          const checksum = crypto
            .createHmac("sha256", checksumKey)
            .update(rawMessage, "utf8")
            .digest("hex")
            .toUpperCase();

          // ── Final msg parameter value (message + checksum) ────────────
          const msgParam = `${rawMessage}|${checksum}`;

          // ── Build full BillDesk URL ───────────────────────────────────
          const billdeskBase =
            (isNic
              ? process.env.NIC_BILLDESK_URL
              : process.env.CHOLA_BILLDESK_URL) ??
            config.billdeskBaseUrl ??
            "https://uat1.billdesk.com/pgidsk/PGIMerchantPayment";

          const fullUrl = `${billdeskBase}?msg=${msgParam}`;

          // ── Persist full URL into contextData for downstream steps ────
          const prefix = isNic ? "nic" : "chola";
          const contextKey = config.contextKey ?? `${prefix}PaymentUrl`;
          if (contextData) {
            contextData[contextKey] = fullUrl;
            contextData[`${prefix}PaymentMsg`] = msgParam;
            contextData[`${prefix}PaymentChecksum`] = checksum;
            if (!isNic) {
              contextData["cholaSubBillerId"] = resolvedAdditionalInfo2;
            }
          }

          // ── Return value based on returnType ──────────────────────────
          const returnType = config.returnType ?? "fullUrl";
          if (returnType === "msgOnly") {
            resolvedValue = msgParam;
            break;
          }
          if (returnType === "checksumOnly") {
            resolvedValue = checksum;
            break;
          }
          resolvedValue = fullUrl; // default: "fullUrl"
          break;
        } catch (err: any) {
          validator.addSimple(
            ValidationStage.GENERATION,
            `${formula} failed: ${err.message}`,
            fieldPath,
            config,
          );
          resolvedValue = null;
          break;
        }
      }


      if (formula === "buildErrorMessage") {
        const messagesPath = config.messagesArrayPath ?? "messages";
        const structuredMessages =
          resolvePath(contextData, messagesPath) ??
          getNestedValue(contextData, messagesPath);

        if (
          Array.isArray(structuredMessages) &&
          structuredMessages.length > 0
        ) {
          const extractedMsgs = structuredMessages
            .map((m: any) => {
              const raw = typeof m === "string" ? m : m?.message ?? m?.Message;
              return typeof raw === "string" ? raw.trim() : "";
            })
            .filter((m: string) => m !== "");
          const finalMsgs =
            config.deduplicate === true
              ? Array.from(new Set(extractedMsgs))
              : extractedMsgs;
          if (finalMsgs.length > 0) {
            resolvedValue = finalMsgs.join("; ");
            break;
          }
        }

        // 2. Existing generic path: error.validationMessages (array of strings)
        const validationMessages =
          resolvePath(contextData, "error.validationMessages") ??
          getNestedValue(contextData, "error.validationMessages");

        if (
          Array.isArray(validationMessages) &&
          validationMessages.length > 0
        ) {
          resolvedValue = validationMessages
            .filter((m: any) => typeof m === "string" && m.trim() !== "")
            .join("; ");
          break;
        }

        // 3. error.message fallback
        const errorMsg =
          resolvePath(contextData, "error.message") ??
          getNestedValue(contextData, "error.message");

        if (typeof errorMsg === "string" && errorMsg.trim() !== "") {
          resolvedValue = errorMsg;
          break;
        }

        // 4. Last resort: statusMessage, then top-level generic "message"
        resolvedValue =
          resolvePath(contextData, "statusMessage") ??
          getNestedValue(contextData, "statusMessage") ??
          resolvePath(contextData, "message") ??
          getNestedValue(contextData, "message") ??
          "";
        break;
      }
      if (formula === "buildGHIPremiumOptions") {
        const requestedFrequency =
          resolvePath(contextData, "resolvedPremiumFrequency") ??
          getNestedValue(contextData, "resolvedPremiumFrequency");

        const requestedTenure =
          resolvePath(contextData, "resolvedPolicyTenure") ??
          getNestedValue(contextData, "resolvedPolicyTenure") ??
          contextData?.policyTenure ??
          contextData?.basicDetails?.policyTenure;

        const tenureOptions =
          resolvePath(
            contextData,
            "insurerResponse.quotePremiumDetails.tenureOptions",
          ) ??
          getNestedValue(
            contextData,
            "insurerResponse.quotePremiumDetails.tenureOptions",
          ) ??
          [];

        console.log("buildGHIPremiumOptions DEBUG:", {
          requestedFrequency,
          requestedTenure,
          tenureOptionsLength: tenureOptions.length,
        });

        if (!Array.isArray(tenureOptions) || tenureOptions.length === 0) {
          resolvedValue = [];
          break;
        }

        let matchedTenure = tenureOptions.find((t: any) =>
          isTenureMatch(t.policyTenure, requestedTenure),
        );

        // Robust Fallback: If no exact match (likely UUID vs standard code), use first available
        if (!matchedTenure && tenureOptions.length > 0) {
          console.log(
            "buildGHIPremiumOptions: No exact tenure match. Falling back to first available.",
          );
          matchedTenure = tenureOptions[0];
        }

        if (!matchedTenure || !Array.isArray(matchedTenure.premiumOptions)) {
          console.warn(
            "buildGHIPremiumOptions: no matched tenure for",
            requestedTenure,
            "available:",
            tenureOptions.map((t: any) => t.policyTenure),
          );
          resolvedValue = [];
          break;
        }

        const matchedPremiumOptions = matchedTenure.premiumOptions.filter(
          (opt: any) => opt.frequency === requestedFrequency,
        );

        resolvedValue = matchedPremiumOptions.map((opt: any) => {
          const memberOptions = Array.isArray(opt.lstMembers)
            ? opt.lstMembers
            : [];

          // Matched members from contextData for dynamic details
          const firstMemberProp = memberOptions[0]?.property ?? {};

          return {
            sumInsured: String(
              contextData.sumInsuredValue ??
              contextData?.basicDetails?.applicableSumInsured ??
              "",
            ),
            premiumFrequency: contextData.premiumFrequency ?? opt.frequency,
            policyTenure:
              contextData.policyTenure ?? matchedTenure.policyTenure,
            basePremium: parseFloat(opt.basePremium ?? "0"),
            discount: parseFloat(opt.discount ?? "0"),
            premiumAfterDiscount: parseFloat(opt.premiumAfterDiscount ?? "0"),
            loading: parseFloat(opt.loading ?? "0"),
            premiumAfterLoading: parseFloat(opt.premiumAfterLoading ?? "0"),
            tax: parseFloat(opt.tax ?? "0"),
            totalPremium: parseFloat(opt.premiumAfterTax ?? "0"),
            longTermDiscount: parseFloat(
              firstMemberProp.longTermDiscount ?? "0",
            ),
            familyDiscount: parseFloat(firstMemberProp.familyDiscount ?? "0"),
            employeeDiscount: parseFloat(
              firstMemberProp.employeeDiscount ?? "0",
            ),
            affiliateDiscount: parseFloat(
              firstMemberProp.affiliateDiscount ?? "0",
            ),
          };
        });

        break;
      }

      if (formula === "buildCanonicalGHIPremiumBreakdown") {
        // HACK: Delete old premiumOptions from context if it was carried over from previous retry states
        if (
          contextData?.quoteResponse &&
          contextData.quoteResponse.premiumOptions
        ) {
          delete contextData.quoteResponse.premiumOptions;
        }

        const requestedFrequency =
          resolvePath(contextData, "resolvedPremiumFrequency") ??
          getNestedValue(contextData, "resolvedPremiumFrequency");

        const requestedTenure =
          resolvePath(contextData, "resolvedPolicyTenure") ??
          getNestedValue(contextData, "resolvedPolicyTenure") ??
          contextData?.policyTenure ??
          contextData?.basicDetails?.policyTenure;

        const tenureOptions =
          resolvePath(
            contextData,
            "insurerResponse.quotePremiumDetails.tenureOptions",
          ) ??
          getNestedValue(
            contextData,
            "insurerResponse.quotePremiumDetails.tenureOptions",
          ) ??
          [];
        console.log(
          "tenureOptionstenureOptionstenureOptionstenureOptions",
          tenureOptions,
        );

        console.log("contextData:", JSON.stringify(contextData, null, 2));

        if (!Array.isArray(tenureOptions) || tenureOptions.length === 0) {
          const ghiErrorMsg =
            contextData?.results?.[0]?.errorDesc ??
            contextData?.insurerResponse?.results?.[0]?.errorDesc ??
            contextData?.statusDescription ??
            contextData?.insurerResponse?.statusDescription ??
            contextData?.message ??
            contextData?.error ??
            "No tenureOptions found";
          resolvedValue = { error: ghiErrorMsg };
          break;
        }

        let matchedTenure = tenureOptions.find((t: any) =>
          isTenureMatch(t.policyTenure, requestedTenure),
        );

        if (!matchedTenure && tenureOptions.length > 0) {
          matchedTenure = tenureOptions[0];
        }

        if (!matchedTenure || !Array.isArray(matchedTenure.premiumOptions)) {
          resolvedValue = {
            error: "No premiumOptions found in matched tenure",
          };
          break;
        }

        const matchedPremiumOptions = matchedTenure.premiumOptions.filter(
          (opt: any) => opt.frequency === requestedFrequency,
        );

        const opt = matchedPremiumOptions[0] || matchedTenure.premiumOptions[0];
        if (!opt) {
          resolvedValue = { error: "No matching premium option found" };
          break;
        }

        const memberOptions = Array.isArray(opt.lstMembers)
          ? opt.lstMembers
          : [];
        const firstMemberProp = memberOptions[0]?.property ?? {};

        resolvedValue = {
          basePremium: parseFloat(opt.basePremium ?? "0"),
          tax: parseFloat(opt.tax ?? "0"),
          loading: parseFloat(opt.loading ?? "0"),
          discount: parseFloat(opt.discount ?? "0"),
          familyDiscount: parseFloat(firstMemberProp.familyDiscount ?? "0"),
          employeeDiscount: parseFloat(firstMemberProp.employeeDiscount ?? "0"),
          longTermDiscount: parseFloat(firstMemberProp.longTermDiscount ?? "0"),
          affiliateDiscount: parseFloat(
            firstMemberProp.affiliateDiscount ?? "0",
          ),
          premiumAfterLoading: parseFloat(opt.premiumAfterLoading ?? "0"),
          premiumAfterDiscount: parseFloat(opt.premiumAfterDiscount ?? "0"),
          totalPremium: parseFloat(opt.premiumAfterTax ?? "0"),
          premiumFrequency: contextData.premiumFrequency ?? opt.frequency,
        };

        break;
      }

      if (formula === "buildCanonicalGHIPremium") {
        const requestedFrequency =
          resolvePath(contextData, "resolvedPremiumFrequency") ??
          getNestedValue(contextData, "resolvedPremiumFrequency");

        const requestedTenure =
          resolvePath(contextData, "resolvedPolicyTenure") ??
          getNestedValue(contextData, "resolvedPolicyTenure") ??
          contextData?.policyTenure ??
          contextData?.basicDetails?.policyTenure;

        const tenureOptions =
          resolvePath(
            contextData,
            "insurerResponse.quotePremiumDetails.tenureOptions",
          ) ??
          getNestedValue(
            contextData,
            "insurerResponse.quotePremiumDetails.tenureOptions",
          ) ??
          [];

        if (!Array.isArray(tenureOptions) || tenureOptions.length === 0) {
          resolvedValue = 0;
          break;
        }

        let matchedTenure = tenureOptions.find((t: any) =>
          isTenureMatch(t.policyTenure, requestedTenure),
        );

        if (!matchedTenure && tenureOptions.length > 0) {
          matchedTenure = tenureOptions[0];
        }

        if (!matchedTenure || !Array.isArray(matchedTenure.premiumOptions)) {
          resolvedValue = 0;
          break;
        }

        const matchedPremiumOptions = matchedTenure.premiumOptions.filter(
          (opt: any) => opt.frequency === requestedFrequency,
        );

        const opt = matchedPremiumOptions[0] || matchedTenure.premiumOptions[0];
        if (!opt) {
          resolvedValue = 0;
          break;
        }

        resolvedValue = parseFloat(opt.premiumAfterTax ?? "0");
        break;
      }

      // ─────────────────────────────────────────────────────────────────────────────
      // WHY: buildCanonicalGHICovers
      // Purpose: Unifies divergent insurer cover/addon response structures (Care, Chola,
      // Reliance, Galaxy, SBI, etc.) into a normalized canonical array of health covers:
      // [{ addonId, name, coverCode, coverName, selectedValue }].
      // - Resolves insurer addon master definitions dynamically via gRPC (ListInsurerAddons)
      //   to avoid hardcoding insurer addon IDs/codes in application code.
      // - Harvests plan addons directly from live Product Sourcing responses, allowing newly
      //   introduced insurer addons to be supported immediately without seeder changes.
      // - Parses numeric addon codes from insurer's selectedAddonBreakdown (e.g. Care's "1501": 1355)
      //   to confirm active addons and their individual premiums.
      // ─────────────────────────────────────────────────────────────────────────────
      if (formula === "buildCanonicalGHICovers") {
        const coversMap = new Map<string, any>();

        // 1. Build dynamic insurer addon lookup dictionaries via gRPC & Product Sourcing
        const addonByCode = new Map<string, any>();
        const addonById = new Map<string, any>();
        const addonByName = new Map<string, any>();

        const gInsurerId = String(
          contextData?.gInsurerId ??
          contextData?.insurerId ??
          contextData?.basicDetails?.gInsurerId ??
          ""
        ).trim();

        if (gInsurerId && grpc) {
          try {
            const listRes: any = await grpc.verify(
              "motor_insurer",
              "ListInsurerAddons",
              { gInsurerId, limit: 100, isActive: true },
              "ListInsurerAddons",
              { returnData: true }
            );
            if (Array.isArray(listRes?.items)) {
              for (const item of listRes.items) {
                const code = String(item.code ?? item.addonCode ?? "").trim();
                const gAddonId = String(item.gAddonId ?? "").trim();
                const name = String(item.name ?? item.gAddonName ?? item.addonName ?? "").trim();
                let cfg = item.config;
                if (typeof cfg === "string") {
                  try {
                    cfg = JSON.parse(cfg);
                  } catch (_) {}
                }
                const record = { gAddonId, code, name, config: cfg };
                if (code) addonByCode.set(code, record);
                if (gAddonId) addonById.set(gAddonId, record);
                if (name) {
                  const clean = name.toLowerCase().replace(/[^a-z0-9]/g, "");
                  if (clean) addonByName.set(clean, record);
                }

                if (cfg?.valueMapping && typeof cfg.valueMapping === "object") {
                  for (const [kvsId, mappedVal] of Object.entries(cfg.valueMapping)) {
                    const mappedStr = String(mappedVal).trim();
                    if (mappedStr) {
                      addonByCode.set(mappedStr, {
                        gAddonId,
                        code: mappedStr,
                        baseCode: code,
                        name: cfg.attributeName ?? name,
                        selectedValue: kvsId,
                        config: cfg,
                      });
                    }
                  }
                }
              }
            }
          } catch {
            // graceful fallback if grpc call is skipped
          }
        }

        // Also harvest plan addons from Product Sourcing response if available
        const plans: any[] =
          (Array.isArray(contextData?.plans) && contextData.plans.length > 0 ? contextData.plans : null) ??
          contextData?.productSourcingResponse?.rawResponseBody?.response?.plans ??
          contextData?.productSourcingResponse?.response?.plans ??
          contextData?.productSourcingResponse?.plans ??
          [];

        const mandatoryCodeSet = new Set<string>();
        const mandatoryIdSet = new Set<string>();
        const selectionTypeByCode = new Map<string, string>();

        if (plans.length > 0) {
          for (const plan of plans) {
            if (Array.isArray(plan?.addons)) {
              for (const a of plan.addons) {
                const code = String(a.addonCode ?? a.shortCode ?? a.code ?? "").trim();
                const id = String(a.addonId ?? a.gAddonId ?? a.id ?? "").trim();
                const name = String(a.addonName ?? a.name ?? "").trim();
                const isMand =
                  a.mandatory === true ||
                  a.isMandatory === true ||
                  String(a.selectionType || "").toUpperCase() === "MANDATORY" ||
                  String(a.selectionType || "").toUpperCase() === "INCLUDED";

                if (isMand) {
                  if (code) mandatoryCodeSet.add(code);
                  if (id) mandatoryIdSet.add(id);
                }
                const selType = isMand ? "MANDATORY" : (a.selectionType || "OPTIONAL");
                if (code) selectionTypeByCode.set(code, selType);
                if (id) selectionTypeByCode.set(id, selType);

                if (code && !addonByCode.has(code)) {
                  addonByCode.set(code, { code, name, isMandatory: isMand, selectionType: selType });
                }
                if (name) {
                  const clean = name.toLowerCase().replace(/[^a-z0-9]/g, "");
                  if (clean && !addonByName.has(clean)) {
                    addonByName.set(clean, { code, name, isMandatory: isMand, selectionType: selType });
                  }
                }
              }
            }
          }
        }

        const addCoverCandidate = (c: any, defaultSelected = true) => {
          if (!c) return;
          let code = "";
          let id = "";
          let name = "";
          let selectedValue = c?.selectedValue;

          if (typeof c === "string" || typeof c === "number") {
            code = String(c).trim();
          } else if (typeof c === "object") {
            code = String(c.coverCode ?? c.addonCode ?? c.code ?? "").trim();
            id = String(c.addonId ?? c.gAddonId ?? c.id ?? "").trim();
            name = String(c.coverName ?? c.name ?? c.addonName ?? "").trim();
          }

          if (!code && id && addonById.has(id)) {
            const match = addonById.get(id);
            code = match.code;
            if (!name) name = match.name;
          }
          if (!code && name) {
            const clean = name.toLowerCase().replace(/[^a-z0-9]/g, "");
            if (addonByName.has(clean)) {
              const match = addonByName.get(clean);
              code = match.code;
              if (!id && match.gAddonId) id = match.gAddonId;
            }
          }

          if (code && addonByCode.has(code)) {
            const match = addonByCode.get(code);
            if (!id && match.gAddonId) id = match.gAddonId;
            if (!name && match.name) name = match.name;
            if (!selectedValue && match.selectedValue) selectedValue = match.selectedValue;
          }

          const finalCode = code || id;
          if (!finalCode) return;

          const isMandatory =
            mandatoryCodeSet.has(code) ||
            mandatoryIdSet.has(id) ||
            c?.isMandatory === true ||
            c?.mandatory === true ||
            String(c?.selectionType || "").toUpperCase() === "MANDATORY" ||
            String(c?.selectionType || "").toUpperCase() === "INCLUDED";

          const isExplicitlyDeselected =
            c?.isSelected === false || c?.selected === false || c?.active === false;

          const isSelected = isMandatory
            ? true
            : isExplicitlyDeselected
              ? false
              : (c?.isSelected ?? c?.selected ?? defaultSelected);

          const selectionType = isMandatory
            ? "MANDATORY"
            : (selectionTypeByCode.get(code) || selectionTypeByCode.get(id) || c?.selectionType || "OPTIONAL");

          const key = (id || code).toLowerCase();
          if (!coversMap.has(key)) {
            coversMap.set(key, {
              addonId: id || code,
              name: name || code,
              ...(selectedValue ? { selectedValue } : {}),
              coverCode: code || id,
              coverName: name || code,
              isMandatory,
              isSelected,
              selectionType,
            });
          } else {
            const existing = coversMap.get(key);
            if (isMandatory) {
              existing.isMandatory = true;
              existing.selectionType = "MANDATORY";
              existing.isSelected = true;
            } else if (isSelected) {
              existing.isSelected = true;
            }
            if (selectedValue && !existing.selectedValue) {
              existing.selectedValue = selectedValue;
            }
          }
        };

        // 2. Process policy-level covers
        const wfInput = contextData?.workFlowInPut ?? contextData?.workFlowInput;
        const policyCovers =
          contextData?.covers ??
          contextData?.selectedAddons ??
          wfInput?.covers ??
          wfInput?.selectedAddons ??
          contextData?.coverageDetails?.covers ??
          contextData?.basicDetails?.covers;

        if (Array.isArray(policyCovers)) {
          policyCovers.forEach((c) => addCoverCandidate(c));
        }

        // 3. Process member-level covers
        const findMembers = (obj: any, depth = 0): any[] | null => {
          if (depth > 5 || !obj || typeof obj !== "object") return null;
          if (
            Array.isArray(obj) &&
            obj.length > 0 &&
            (obj[0].memberDetails || obj[0].covers || obj[0].relationship || obj[0].relation || obj[0].age)
          )
            return obj;
          for (const key of Object.keys(obj)) {
            const res = findMembers(obj[key], depth + 1);
            if (res) return res;
          }
          return null;
        };
        const rawMembers =
          (Array.isArray(contextData?.members) && contextData.members.length > 0 ? contextData.members : null) ||
          (Array.isArray(wfInput?.members) && wfInput.members.length > 0 ? wfInput.members : null) ||
          findMembers(contextData) || [];

        if (Array.isArray(rawMembers)) {
          rawMembers.forEach((member: any) => {
            const mCovers =
              member?.covers ??
              member?.selectedAddons ??
              member?.memberDetails?.covers ??
              member?.memberDetails?.selectedAddons;
            if (Array.isArray(mCovers)) mCovers.forEach((c) => addCoverCandidate(c));
          });
        }

        // 4. Process selected addons passed in request
        const reqSelectedAddons =
          contextData?.memberComposition?.memberDetails?.[0]?.selectedAddons ??
          contextData?.selectedAddons ??
          wfInput?.selectedAddons ??
          contextData?.memberDetails?.[0]?.selectedAddons;
        if (Array.isArray(reqSelectedAddons)) {
          reqSelectedAddons.forEach((sa: any) => {
            const code = sa?.addonCode ?? sa?.code ?? sa;
            addCoverCandidate(code);
          });
        }

        // 5. Process selected addons returned from insurer response breakdown
        const breakdownObjs = [
          contextData?.selectedAddonBreakdown,
          contextData?.tenure3?.selectedAddonBreakdown,
          contextData?.tenure2?.selectedAddonBreakdown,
          contextData?.tenure1?.selectedAddonBreakdown,
          contextData?.response?.tenure3?.selectedAddonBreakdown,
          contextData?.response?.tenure1?.selectedAddonBreakdown,
        ];

        for (const bd of breakdownObjs) {
          if (bd && typeof bd === "object") {
            for (const key of Object.keys(bd)) {
              if (addonByCode.has(key) || /^\d{4,5}$/.test(key)) {
                addCoverCandidate(key, true);
              }
            }
          }
        }

        // Option A: Return ONLY selected & mandatory covers included in the quote
        resolvedValue = Array.from(coversMap.values()).filter(
          (c: any) => c.isSelected === true || c.isMandatory === true
        );
        break;
      }

      // ─────────────────────────────────────────────────────────────────────────────
      // WHY: buildHealthAddonsArray
      // Purpose: Centralized Health Insurance add-on resolution for Frontend presentation.
      // Unifies dynamic plan add-ons from Product Sourcing (mandatory vs optional) with
      // calculate-premium responses (selectedAddonBreakdown vs unselectedAddonPotential).
      // Output schema per add-on:
      // {
      //   id: string (Master KVS / gAddonId UUID or numeric code),
      //   addonCode: string (numeric insurer code, e.g. "1511"),
      //   name: string (canonical add-on name),
      //   description: string (add-on description),
      //   isMandatory: boolean (true if required by insurer plan rules),
      //   isSelected: boolean (true if mandatory or selected by user),
      //   isAvailable: boolean (true if active & eligible for plan/SI),
      //   premium: number (actual premium if selected, or potential extra premium if unselected),
      //   addonSi: any (sum insured options if applicable),
      //   addonTenure: any (tenure options if applicable)
      // }
      // - Allows frontend to show mandatory add-ons as checked & locked/disabled,
      //   and unselected optional add-ons as unchecked with clear "+ ₹{premium}" pricing.
      // - Works centrally across Care, Galaxy, Reliance, Chola, SBI, etc.
      // ─────────────────────────────────────────────────────────────────────────────
      if (formula === "buildHealthAddonsArray") {
        const gInsurerId = String(
          contextData?.gInsurerId ??
          contextData?.insurerId ??
          contextData?.basicDetails?.gInsurerId ??
          ""
        ).trim();

        const addonByCode = new Map<string, any>();
        const addonById = new Map<string, any>();
        const addonByName = new Map<string, any>();

        if (gInsurerId && grpc) {
          try {
            const listRes: any = await grpc.verify(
              "motor_insurer",
              "ListInsurerAddons",
              { gInsurerId, limit: 100, isActive: true },
              "ListInsurerAddons",
              { returnData: true }
            );
            if (Array.isArray(listRes?.items)) {
              for (const item of listRes.items) {
                const code = String(item.code ?? item.addonCode ?? "").trim();
                const gAddonId = String(item.gAddonId ?? "").trim();
                const name = String(item.name ?? item.gAddonName ?? item.addonName ?? "").trim();
                let cfg = item.config;
                if (typeof cfg === "string") {
                  try { cfg = JSON.parse(cfg); } catch (_) {}
                }
                const record = { gAddonId, code, name, config: cfg, description: item.description ?? "" };
                if (code) addonByCode.set(code, record);
                if (gAddonId) addonById.set(gAddonId, record);
                if (name) {
                  const clean = name.toLowerCase().replace(/[^a-z0-9]/g, "");
                  if (clean) addonByName.set(clean, record);
                }

                if (cfg?.valueMapping && typeof cfg.valueMapping === "object") {
                  for (const [kvsId, mappedVal] of Object.entries(cfg.valueMapping)) {
                    const mappedStr = String(mappedVal).trim();
                    if (mappedStr) {
                      addonByCode.set(mappedStr, {
                        gAddonId,
                        code: mappedStr,
                        baseCode: code,
                        name: cfg.attributeName ?? name,
                        selectedValue: kvsId,
                        config: cfg,
                        description: item.description ?? "",
                      });
                    }
                  }
                }
              }
            }
          } catch {
            // graceful fallback if gRPC call is skipped
          }
        }

        const plans: any[] =
          (Array.isArray(contextData?.plans) && contextData.plans.length > 0 ? contextData.plans : null) ??
          contextData?.productSourcingResponse?.rawResponseBody?.response?.plans ??
          contextData?.productSourcingResponse?.response?.plans ??
          contextData?.productSourcingResponse?.plans ??
          [];

        let matchedPlan: any = null;
        if (plans.length > 0) {
          const targetPlanCode = String(
            contextData?.planCode ??
            contextData?.resolvedPlanCode ??
            contextData?.basicDetails?.planCode ??
            contextData?.requestPayload?.planCode ??
            ""
          ).trim();

          const targetSi = String(
            contextData?.confirmedSumInsured ??
            contextData?.sumInsured ??
            contextData?.basicDetails?.applicableSumInsured ??
            ""
          ).trim();

          const targetCoverType = String(
            contextData?.coverType ??
            contextData?.basicDetails?.planType ??
            ""
          ).toLowerCase().trim();

          if (targetPlanCode) {
            matchedPlan = plans.find(
              (p: any) => String(p.planCode).trim() === targetPlanCode
            );
          }
          if (!matchedPlan && targetSi) {
            matchedPlan = plans.find((p: any) => {
              const pSi = String(p.siAmount ?? p.sumInsured ?? "").trim();
              const pCover = String(p.coverType ?? "").toLowerCase().trim();
              const siMatch = pSi === targetSi || Number(pSi) === Number(targetSi);
              const coverMatch = !targetCoverType || !pCover || pCover === targetCoverType;
              return siMatch && coverMatch;
            });
          }
          if (!matchedPlan) {
            matchedPlan = plans[0];
          }
        }

        const userSelectedCodes = new Set<string>();
        const checkSelectionCandidate = (val: any) => {
          if (!val) return;
          if (Array.isArray(val)) {
            val.forEach(checkSelectionCandidate);
            return;
          }
          if (typeof val === "string" || typeof val === "number") {
            const s = String(val).trim();
            if (/^\d{3,5}$/.test(s)) userSelectedCodes.add(s);
            else if (addonById.has(s)) userSelectedCodes.add(addonById.get(s).code);
            return;
          }
          if (typeof val === "object") {
            if (val.isSelected === false || val.selected === false || val.active === false) return;
            const code = String(
              val.addonCode ?? val.shortCode ?? val.coverCode ?? val.code ?? val.addon ?? val.id ?? ""
            ).trim();
            if (/^\d{3,5}$/.test(code)) userSelectedCodes.add(code);
            else if (addonById.has(code)) userSelectedCodes.add(addonById.get(code).code);
          }
        };

        const wfInputCandidate = contextData?.workFlowInPut ?? contextData?.workFlowInput;
        checkSelectionCandidate(contextData?.selectedAddons ?? wfInputCandidate?.selectedAddons);
        checkSelectionCandidate(contextData?.userSelectedAddons ?? wfInputCandidate?.userSelectedAddons);
        checkSelectionCandidate(contextData?.covers ?? wfInputCandidate?.covers);
        checkSelectionCandidate(contextData?.basicDetails?.selectedAddons);
        checkSelectionCandidate(contextData?.memberComposition?.memberDetails);
        checkSelectionCandidate(contextData?.members ?? wfInputCandidate?.members);

        const selectedBreakdownMap = new Map<string, number>();
        const unselectedBreakdownMap = new Map<string, number>();

        const extractBreakdown = (obj: any, targetMap: Map<string, number>) => {
          if (!obj || typeof obj !== "object") return;
          for (const [k, v] of Object.entries(obj)) {
            const num = typeof v === "number" ? v : Number(String(v).replace(/[^0-9.-]+/g, ""));
            if (!isNaN(num)) {
              targetMap.set(String(k).trim(), num);
            }
          }
        };

        const breakdownSources = [
          contextData?.insurerResponse?.tenure1,
          contextData?.insurerResponse?.tenure2,
          contextData?.insurerResponse?.tenure3,
          contextData?.response?.tenure1,
          contextData?.response?.tenure2,
          contextData?.response?.tenure3,
          contextData?.tenure1,
          contextData?.tenure2,
          contextData?.tenure3,
          contextData?.decryptedResponseBody?.tenure1,
          contextData?.decryptedResponseBody,
          contextData?.rawResponseBody?.response?.tenure1,
          contextData?.rawResponseBody?.response,
          contextData?.response,
          contextData,
        ];

        for (const src of breakdownSources) {
          if (src?.selectedAddonBreakdown) extractBreakdown(src.selectedAddonBreakdown, selectedBreakdownMap);
          if (src?.unselectedAddonPotential) extractBreakdown(src.unselectedAddonPotential, unselectedBreakdownMap);
        }

        const finalAddonsMap = new Map<string, any>();

        const planAddons: any[] = Array.isArray(matchedPlan?.addons)
          ? matchedPlan.addons
          : plans.flatMap((p: any) => (Array.isArray(p?.addons) ? p.addons : []));

        for (const pa of planAddons) {
          const code = String(pa.addonCode ?? pa.shortCode ?? pa.code ?? "").trim();
          if (!code) continue;

          const isMandatory =
            pa.mandatory === true ||
            pa.isMandatory === true ||
            String(pa.selectionType || "").toUpperCase() === "MANDATORY" ||
            String(pa.selectionType || "").toUpperCase() === "INCLUDED";
          const isSelected =
            isMandatory ||
            userSelectedCodes.has(code) ||
            selectedBreakdownMap.has(code);

          let premium = 0;
          if (selectedBreakdownMap.has(code)) {
            premium = selectedBreakdownMap.get(code)!;
          } else if (unselectedBreakdownMap.has(code)) {
            premium = unselectedBreakdownMap.get(code)!;
          }

          const masterRecord = addonByCode.get(code);
          const addonId = masterRecord?.gAddonId || pa.addonId || pa.id || code;
          const name = masterRecord?.name || pa.addonName || pa.name || `Addon ${code}`;
          const description = pa.addonDesc || masterRecord?.description || "";
          const isAvailable = pa.visible !== false;

          finalAddonsMap.set(code, {
            id: addonId,
            addonCode: code,
            name,
            description,
            isMandatory,
            mandatory: isMandatory,
            selectionType: isMandatory ? "MANDATORY" : (pa.selectionType || "OPTIONAL"),
            isSelected,
            selected: isSelected,
            isAvailable,
            premium,
            addonSi: pa.addonSi ?? null,
            addonTenure: pa.addonTenure ?? null,
            additionalInfo: pa.additionalInfo ?? null,
          });
        }

        const allBreakdownKeys = new Set([
          ...selectedBreakdownMap.keys(),
          ...unselectedBreakdownMap.keys(),
        ]);

        for (const key of allBreakdownKeys) {
          if (finalAddonsMap.has(key)) continue;
          if (!/^\d{3,5}$/.test(key)) continue;

          const isSelected = selectedBreakdownMap.has(key);
          const premium = isSelected
            ? selectedBreakdownMap.get(key)!
            : unselectedBreakdownMap.get(key)!;

          const masterRecord = addonByCode.get(key);
          const addonId = masterRecord?.gAddonId || key;
          const name = masterRecord?.name || `Addon ${key}`;
          const isMandatory = selectedBreakdownMap.has(key) && (
            plans.some((p: any) =>
              (p.addons || []).some((a: any) =>
                String(a.addonCode || a.code || "").trim() === key &&
                (a.mandatory === true || a.isMandatory === true || String(a.selectionType || "").toUpperCase() === "MANDATORY" || String(a.selectionType || "").toUpperCase() === "INCLUDED")
              )
            )
          );

          finalAddonsMap.set(key, {
            id: addonId,
            addonCode: key,
            name,
            description: masterRecord?.description || "",
            isMandatory,
            mandatory: isMandatory,
            selectionType: isMandatory ? "MANDATORY" : "OPTIONAL",
            isSelected,
            selected: isSelected,
            isAvailable: true,
            premium,
            addonSi: null,
            addonTenure: null,
          });
        }

        const resultList = Array.from(finalAddonsMap.values()).sort((a, b) => {
          if (a.isMandatory && !b.isMandatory) return -1;
          if (!a.isMandatory && b.isMandatory) return 1;
          if (a.isSelected && !b.isSelected) return -1;
          if (!a.isSelected && b.isSelected) return 1;
          return a.name.localeCompare(b.name);
        });

        resolvedValue = resultList;
        break;
      }

      // ─────────────────────────────────────────────────────────────────────────────
      // WHY: buildCareSelectedAddons
      // Purpose: Prepares the mandatory and optional addon payload required by Care Health
      // Insurance (Care Ultimate / Care Advantage) calculate-premium API:
      // [{ addonCode: "1501" }, { addonCode: "1511" }, ...].
      // - Dynamic Plan Matching: Care's Rule Engine defines different sets of mandatory
      //   addons depending on the plan (e.g. Plan 225 for Individual has 7 mandatory addons
      //   including 1524 & 1525, whereas Plan 226 for Floater has 5 mandatory addons).
      //   This logic matches the active plan from Product Sourcing response by planCode
      //   or sumInsured + coverType.
      // - Mandatory Addon Enforcement: Automatically injects all mandatory addons required by
      //   Care for the selected plan so calculate-premium does not fail validation.
      // - Dynamic Addon Resolution: Queries motor_insurer gRPC ListInsurerAddons to map
      //   frontend/KVS UUIDs or selected option values (e.g. Room Rent, Multiplier) into
      //   Care's numeric addon codes via config.valueMapping without hardcoding.
      // ─────────────────────────────────────────────────────────────────────────────
      if (formula === "buildCareSelectedAddons") {
        // 1. Locate plans array from Product Sourcing response in contextData
        const plans: any[] =
          (Array.isArray(contextData?.plans) && contextData.plans.length > 0 ? contextData.plans : null) ??
          contextData?.productSourcingResponse?.rawResponseBody?.response?.plans ??
          contextData?.productSourcingResponse?.response?.plans ??
          contextData?.productSourcingResponse?.plans ??
          [];

        // 2. Identify active plan matching planCode or sumInsured + coverType
        let matchedPlan: any = null;
        if (plans.length > 0) {
          const targetPlanCode = String(
            contextData?.planCode ??
            contextData?.resolvedPlanCode ??
            contextData?.basicDetails?.planCode ??
            ""
          ).trim();

          const targetSi = String(
            contextData?.confirmedSumInsured ??
            contextData?.sumInsured ??
            contextData?.basicDetails?.applicableSumInsured ??
            ""
          ).trim();

          const targetCoverType = String(
            contextData?.coverType ??
            contextData?.basicDetails?.planType ??
            ""
          ).toLowerCase().trim();

          if (targetPlanCode) {
            matchedPlan = plans.find(
              (p: any) => String(p.planCode).trim() === targetPlanCode
            );
          }

          if (!matchedPlan && targetSi) {
            matchedPlan = plans.find((p: any) => {
              const siMatches =
                String(p.siAmount).trim() === targetSi ||
                String(p.siAmount).replace(/[^0-9]/g, "") === targetSi.replace(/[^0-9]/g, "");
              const coverMatches =
                !targetCoverType ||
                String(p.coverType).toLowerCase().trim() === targetCoverType;
              return siMatches && coverMatches;
            });
          }

          if (!matchedPlan) {
            matchedPlan = plans[0];
          }
        }

        // 3. Dynamically extract all addons where mandatory is true from the matched plan
        const mandatoryAddons: string[] = Array.isArray(matchedPlan?.addons)
          ? matchedPlan.addons
              .filter(
                (a: any) =>
                  a.mandatory === true ||
                  a.isMandatory === true ||
                  String(a.mandatory).toLowerCase() === "true"
              )
              .map((a: any) => String(a.addonCode ?? a.shortCode ?? a.code).trim())
              .filter(Boolean)
          : [];

        // 4. Dynamically load insurer addon mappings from database via gRPC (Zero Hardcoding)
        const dynamicAddonIdMap = new Map<string, string>();
        const dynamicAddonNameMap = new Map<string, string>();
        const dynamicAddonConfigMap = new Map<string, any>();
        const codeToSiblingOptionsMap = new Map<string, Set<string>>();

        const gInsurerId = String(
          contextData?.gInsurerId ??
          contextData?.insurerId ??
          contextData?.basicDetails?.gInsurerId ??
          "82faad16-a2b0-44db-8838-78d388b5a6a5"
        ).trim();

        try {
          const listRes: any = await grpc.verify(
            "motor_insurer",
            "ListInsurerAddons",
            { gInsurerId, limit: 100, isActive: true },
            "ListInsurerAddons",
            { returnData: true }
          );

          if (Array.isArray(listRes?.items)) {
            for (const item of listRes.items) {
              const code = String(item.code ?? item.addonCode ?? "").trim();
              const gAddonId = String(item.gAddonId ?? "").trim();
              const itemId = String(item.id ?? "").trim();
              const itemName = String(item.name ?? item.gAddonName ?? item.addonName ?? "").trim();
              let cfg = item.config;
              if (typeof cfg === "string") {
                try { cfg = JSON.parse(cfg); } catch (_) {}
              }

              if (code) {
                if (gAddonId) dynamicAddonIdMap.set(gAddonId, code);
                if (itemId) dynamicAddonIdMap.set(itemId, code);
                if (itemName) {
                  const clean = itemName.toLowerCase().replace(/[^a-z0-9]/g, "");
                  if (clean) dynamicAddonNameMap.set(clean, code);
                }
              }

              if (cfg && typeof cfg === "object") {
                if (gAddonId) dynamicAddonConfigMap.set(gAddonId, cfg);
                if (itemId) dynamicAddonConfigMap.set(itemId, cfg);
                if (code) dynamicAddonConfigMap.set(code, cfg);
                if (itemName) {
                  const clean = itemName.toLowerCase().replace(/[^a-z0-9]/g, "");
                  if (clean) dynamicAddonConfigMap.set(clean, cfg);
                }
                if (cfg.valueMapping && typeof cfg.valueMapping === "object") {
                  for (const [k, v] of Object.entries(cfg.valueMapping)) {
                    if (v) {
                      const strV = String(v).trim();
                      if (gAddonId) dynamicAddonIdMap.set(`${gAddonId}:${k}`, strV);
                    }
                  }
                  const mappedVals = Object.values(cfg.valueMapping)
                    .map((v) => String(v).trim())
                    .filter((v) => /^\d{3,5}$/.test(v));
                  if (mappedVals.length > 1) {
                    const valSet = new Set(mappedVals);
                    for (const val of mappedVals) {
                      codeToSiblingOptionsMap.set(val, valSet);
                    }
                  }
                }
              }
            }
          }
        } catch {
          // If gRPC service is unavailable, resolution seamlessly continues via Product Sourcing plan addons
        }

        const allPlanAddons: any[] = Array.isArray(matchedPlan?.addons)
          ? matchedPlan.addons
          : plans.flatMap((p: any) => (Array.isArray(p?.addons) ? p.addons : []));

        // Dynamically index plan addons from Product Sourcing response
        for (const pa of allPlanAddons) {
          const pCode = String(pa.addonCode ?? pa.shortCode ?? pa.code ?? "").trim();
          const pId = String(pa.addonId ?? pa.gAddonId ?? pa.id ?? "").trim();
          const pName = String(pa.addonName ?? pa.name ?? "").trim();
          if (pCode) {
            if (pId) dynamicAddonIdMap.set(pId, pCode);
            if (pName) {
              const clean = pName.toLowerCase().replace(/[^a-z0-9]/g, "");
              if (clean) dynamicAddonNameMap.set(clean, pCode);
            }
          }
        }

        const rawCandidates: any[] = [];
        const addCandidate = (val: any) => {
          if (val === undefined || val === null || val === "") return;
          if (Array.isArray(val)) {
            val.forEach((item) => addCandidate(item));
          } else if (typeof val === "string" && val.includes(",")) {
            val.split(",").forEach((s) => addCandidate(s.trim()));
          } else {
            rawCandidates.push(val);
          }
        };

        // ─── Direct Resolution via Mapped sourcePath ─────────────────────────
        // Supports declarative comma-separated fallback sourcePaths configured in Field Mapping
        // (e.g. "coverageDetails.covers,addons,selectedAddons,covers") as well as direct member inputs.
        const rawSourceKeys = config?.sourcePath
          ? String(config.sourcePath).split(",").map((s) => s.trim()).filter(Boolean)
          : [];
        const sourceKeys =
          rawSourceKeys.length > 0
            ? rawSourceKeys
            : ["coverageDetails.covers", "addons", "selectedAddons", "covers"];

        const wfIn = contextData?.workFlowInPut ?? contextData?.workFlowInput;
        addCandidate(inputValue);

        for (const sk of sourceKeys) {
          addCandidate(resolvePath(contextData, sk) ?? contextData?.[sk]);
          addCandidate(resolvePath(wfIn, sk) ?? wfIn?.[sk]);
        }

        /*
        // [HIDDEN FALLBACK FOR TESTING - Relying strictly on Field Mapping sourceKeys]
        addCandidate(contextData?.selectedAddons ?? wfIn?.selectedAddons);
        addCandidate(contextData?.quoteRequest?.selectedAddons);
        addCandidate(contextData?.basicDetails?.selectedAddons);
        addCandidate(contextData?.covers ?? wfIn?.covers);
        addCandidate(contextData?.coverageDetails?.covers ?? wfIn?.coverageDetails?.covers);
        addCandidate(contextData?.coverageDetails ?? wfIn?.coverageDetails);
        addCandidate(contextData?.addons ?? wfIn?.addons);
        addCandidate(contextData?.quoteResponse?.coverageDetails?.covers);
        addCandidate(contextData?.quoteResponse?.addons);
        */

        const srcItem = contextData?._sourceItem ?? contextData?.sourceItem;
        if (srcItem) {
          for (const sk of sourceKeys) {
            addCandidate(resolvePath(srcItem, sk) ?? srcItem?.[sk]);
          }
          /*
          // [HIDDEN FALLBACK FOR TESTING]
          addCandidate(srcItem?.covers);
          addCandidate(srcItem?.selectedAddons);
          addCandidate(srcItem?.addons);
          addCandidate(srcItem?.coverageDetails?.covers);
          addCandidate(srcItem?.memberDetails?.covers);
          addCandidate(srcItem?.memberDetails?.selectedAddons);
          */
        }

        const memberIdx = contextData?._arrayIndex;
        if (memberIdx !== undefined) {
          const m = contextData?.members?.[memberIdx] ?? wfIn?.members?.[memberIdx];
          if (m) {
            for (const sk of sourceKeys) {
              addCandidate(resolvePath(m, sk) ?? m?.[sk]);
            }
            /*
            // [HIDDEN FALLBACK FOR TESTING]
            addCandidate(m?.covers);
            addCandidate(m?.selectedAddons);
            addCandidate(m?.addons);
            addCandidate(m?.coverageDetails?.covers);
            addCandidate(m?.memberDetails?.covers);
            addCandidate(m?.memberDetails?.selectedAddons);
            */
          }
        }

        const addonMap = new Map<string, { addonCode: string; addonSiAmount?: string }>();
        const userSelectedAddonCodes = new Set<string>();

        const addResolvedAddon = (code: string, si?: string) => {
          const trimC = code.trim();
          if (trimC && /^\d{3,5}$/.test(trimC)) {
            addonMap.set(trimC, {
              addonCode: trimC,
              ...(si ? { addonSiAmount: si } : {}),
            });
            userSelectedAddonCodes.add(trimC);
          }
        };

        // Pre-populate with mandatory addons
        for (const code of mandatoryAddons) {
          addonMap.set(String(code), { addonCode: String(code) });
        }

        for (const candidate of rawCandidates) {
          if (!candidate) continue;

          // String or numeric candidate
          if (typeof candidate === "string" || typeof candidate === "number") {
            let strVal = String(candidate).trim();
            let effectiveSi: string | undefined = undefined;
            // WHY: Frontends or KVS payloads may pass combined addonCode-sumInsured as "1525-5000".
            // Care API strictly requires addonCode to be a numeric string ("1525") and sum insured
            // in addonSiAmount ("5000"). Splitting here prevents Care "addonCode must be a number" validation errors.
            if (strVal.includes("-")) {
              const [cPart, siPart] = strVal.split("-");
              if (/^\d{3,5}$/.test(cPart.trim())) {
                strVal = cPart.trim();
                if (siPart && /^\d+$/.test(siPart.trim())) effectiveSi = siPart.trim();
              }
            }
            if (/^\d{3,5}$/.test(strVal)) {
              addResolvedAddon(strVal, effectiveSi);
              continue;
            }
            if (dynamicAddonIdMap.has(strVal)) {
              addResolvedAddon(dynamicAddonIdMap.get(strVal)!);
              continue;
            }
            const cleanCandidate = strVal.toLowerCase().replace(/[^a-z0-9]/g, "");
            if (dynamicAddonNameMap.has(cleanCandidate)) {
              addResolvedAddon(dynamicAddonNameMap.get(cleanCandidate)!);
              continue;
            }
            const foundAddon = allPlanAddons.find((a: any) => {
              const cleanAddon = String(a.addonName ?? a.name ?? a.coverName ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
              return cleanAddon && (cleanAddon === cleanCandidate || cleanAddon.includes(cleanCandidate) || cleanCandidate.includes(cleanAddon));
            });
            if (foundAddon) {
              const code = String(foundAddon.addonCode ?? foundAddon.shortCode ?? foundAddon.code).trim();
              if (code) {
                addResolvedAddon(code);
              }
              continue;
            }
          }

          // Object candidate: { addonCode, shortCode, coverCode, code, addonId, name, addonSiAmount, ... }
          if (typeof candidate === "object") {
            // Respect explicit deselection
            if (
              candidate.isSelected === false ||
              candidate.selected === false ||
              candidate.active === false
            ) {
              continue;
            }

            let matchedCode = "";
            let matchedSi: string | undefined = undefined;

            const addonId = String(
              candidate.addonId ??
              candidate.gAddonId ??
              candidate.coverId ??
              candidate.id ??
              ""
            ).trim();

            const candidateName = String(
              candidate.name ??
              candidate.addonName ??
              candidate.coverName ??
              candidate.title ??
              ""
            ).trim();

            const selValue = String(
              candidate.selectedVariantId ??
              candidate.variantId ??
              candidate.selectedValue ??
              candidate.value ??
              candidate.selectedOptionId ??
              candidate.selectedOption ??
              ""
            ).trim();

            // 1. Check direct numeric code properties
            const directCode = String(
              candidate.addonCode ??
              candidate.shortCode ??
              candidate.coverCode ??
              candidate.code ??
              candidate.addon ??
              candidate.cover ??
              candidate.addon_code ??
              candidate.cover_code ??
              ""
            ).trim();

            if (/^\d{3,5}$/.test(directCode)) {
              matchedCode = directCode;
            }

            // 2. Check if addonId itself is a numeric code
            if (!matchedCode && /^\d{3,5}$/.test(addonId)) {
              matchedCode = addonId;
            }

            // 3. Check if selValue itself is a numeric code
            if (!matchedCode && /^\d{3,5}$/.test(selValue)) {
              matchedCode = selValue;
            }

            // 4. Check valueMapping in config for addonId or name
            const cfg =
              (addonId ? dynamicAddonConfigMap.get(addonId) : null) ??
              (candidateName ? dynamicAddonConfigMap.get(candidateName.toLowerCase().replace(/[^a-z0-9]/g, "")) : null);

            if (!matchedCode && cfg?.valueMapping && typeof cfg.valueMapping === "object") {
              if (selValue && cfg.valueMapping[selValue] !== undefined) {
                matchedCode = String(cfg.valueMapping[selValue]).trim();
              } else if (selValue) {
                const cleanSel = selValue.toLowerCase().replace(/[^a-z0-9]/g, "");
                for (const [k, v] of Object.entries(cfg.valueMapping)) {
                  const cleanK = k.toLowerCase().replace(/[^a-z0-9]/g, "");
                  const strV = String(v).trim();
                  if (cleanK === cleanSel || strV.toLowerCase() === selValue.toLowerCase()) {
                    matchedCode = strV;
                    break;
                  }
                }
              }

              // Also check coverAttribute (e.g. Galaxy format: [{ name: "...", value: "..." }])
              if (!matchedCode && Array.isArray(candidate.coverAttribute)) {
                for (const attr of candidate.coverAttribute) {
                  const attrVal = String(attr?.value ?? "").trim();
                  if (attrVal && cfg.valueMapping[attrVal] !== undefined) {
                    matchedCode = String(cfg.valueMapping[attrVal]).trim();
                    break;
                  }
                  for (const [k, v] of Object.entries(cfg.valueMapping)) {
                    if (String(k).trim() === attrVal || String(v).trim() === attrVal) {
                      matchedCode = String(v).trim();
                      break;
                    }
                  }
                }
              }
            }

            // 5. Check dynamicAddonIdMap
            if (!matchedCode && addonId && dynamicAddonIdMap.has(addonId)) {
              matchedCode = dynamicAddonIdMap.get(addonId)!;
            }

            // 6. Fallback directly to GetInsurerAddons if addonId was not in ListInsurerAddons
            if (!matchedCode && addonId && grpc && !/^\d+$/.test(addonId)) {
              try {
                const singleRes: any = await grpc.verify(
                  "motor_insurer",
                  "GetInsurerAddons",
                  { gAddonId: addonId, gInsurerId },
                  "GetInsurerAddons",
                  { returnData: true }
                );
                const code = String(
                  singleRes?.addon?.code ??
                  singleRes?.code ??
                  singleRes?.addonCode ??
                  ""
                ).trim();
                if (code) {
                  matchedCode = code;
                  dynamicAddonIdMap.set(addonId, code);
                  let singleCfg = singleRes?.addon?.config ?? singleRes?.config;
                  if (typeof singleCfg === "string") {
                    try { singleCfg = JSON.parse(singleCfg); } catch (_) {}
                  }
                  if (singleCfg?.valueMapping && selValue && singleCfg.valueMapping[selValue]) {
                    matchedCode = String(singleCfg.valueMapping[selValue]).trim();
                  }
                }
              } catch (_) {}
            }

            // Fallback: Resolve master generalAddon name via gRPC and match dynamically against plan addons
            if (!matchedCode && addonId && grpc && !/^\d+$/.test(addonId)) {
              try {
                const gRes: any = await grpc.verify(
                  "masters",
                  "GetGeneralAddons",
                  { id: addonId },
                  "general addon",
                  { returnData: true }
                );
                const gName = String(gRes?.addon?.name ?? gRes?.name ?? "").trim();
                if (gName) {
                  const cleanGName = gName.toLowerCase().replace(/[^a-z0-9]/g, "");
                  if (dynamicAddonNameMap.has(cleanGName)) {
                    matchedCode = dynamicAddonNameMap.get(cleanGName)!;
                  } else {
                    const foundAddon = allPlanAddons.find((a: any) => {
                      const cleanAddon = String(a.addonName ?? a.name ?? a.coverName ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
                      return cleanAddon && (cleanAddon === cleanGName || cleanAddon.includes(cleanGName) || cleanGName.includes(cleanAddon));
                    });
                    if (foundAddon) {
                      matchedCode = String(foundAddon.addonCode ?? foundAddon.shortCode ?? foundAddon.code).trim();
                    }
                  }
                  if (matchedCode) {
                    dynamicAddonIdMap.set(addonId, matchedCode);
                  }
                }
              } catch (_) {}
            }

            // 7. Check by name
            if (!matchedCode && candidateName) {
              const cleanCandidate = candidateName.toLowerCase().replace(/[^a-z0-9]/g, "");
              if (dynamicAddonNameMap.has(cleanCandidate)) {
                matchedCode = dynamicAddonNameMap.get(cleanCandidate)!;
              } else {
                const foundAddon = allPlanAddons.find((a: any) => {
                  const cleanAddon = String(a.addonName ?? a.name ?? a.coverName ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
                  return cleanAddon && (cleanAddon === cleanCandidate || cleanAddon.includes(cleanCandidate) || cleanCandidate.includes(cleanAddon));
                });
                if (foundAddon) {
                  matchedCode = String(foundAddon.addonCode ?? foundAddon.shortCode ?? foundAddon.code).trim();
                }
              }
            }

            const si =
              candidate.addonSiAmount ??
              candidate.siAmount ??
              candidate.sumInsured ??
              candidate.addonSi ??
              candidate.si;
            if (si !== undefined && si !== null && String(si).trim() !== "") {
              matchedSi = String(si).trim();
            }

            if (matchedCode) {
              const codesToAdd = matchedCode.includes(",") ? matchedCode.split(",") : [matchedCode];
              for (const c of codesToAdd) {
                let trimC = c.trim();
                let effectiveSi = matchedSi;
                // WHY: Split hyphenated codes (e.g. "1525-5000") into numeric code ("1525") and sum insured ("5000") to avoid Care API validation failure.
                if (trimC.includes("-")) {
                  const [codePart, siPart] = trimC.split("-");
                  if (/^\d{3,5}$/.test(codePart.trim())) {
                    trimC = codePart.trim();
                    if (!effectiveSi && siPart && /^\d+$/.test(siPart.trim())) {
                      effectiveSi = siPart.trim();
                    }
                  }
                }
                if (trimC && /^\d{3,5}$/.test(trimC)) {
                  addResolvedAddon(trimC, effectiveSi);
                }
              }
            }
          }
        }

        // 5. Dynamically enforce Product Sourcing rules (ExclusiveCodes, GroupCodes, inclusiveAddon)
        // and InsurerAddon valueMapping option exclusivity (e.g. Grace Period / PED options)
        if (userSelectedAddonCodes.size > 0) {
          // Index all plan addons by their numeric code
          const planAddonRuleByCode = new Map<string, any>();
          for (const pa of allPlanAddons) {
            const pCode = String(pa.addonCode ?? pa.shortCode ?? pa.code ?? "").trim();
            if (pCode && pa.additionalInfo?.addon_rule) {
              planAddonRuleByCode.set(pCode, pa.additionalInfo.addon_rule);
            }
          }

          // Sort candidates: process comprehensive group/package covers first so they take precedence over standalone consultations
          const sortedSelectedCodes = Array.from(userSelectedAddonCodes).sort((a, b) => {
            const ruleA = planAddonRuleByCode.get(a);
            const ruleB = planAddonRuleByCode.get(b);
            const hasGrpA = (ruleA?.AddonGroup || ruleA?.addonGroup) ? 1 : 0;
            const hasGrpB = (ruleB?.AddonGroup || ruleB?.addonGroup) ? 1 : 0;
            return hasGrpB - hasGrpA;
          });

          for (const selCode of sortedSelectedCodes) {
            if (!addonMap.has(selCode)) continue;

            const rule = planAddonRuleByCode.get(selCode);
            if (rule && typeof rule === "object") {
              // 5a. ExclusiveCodes: Remove mutually exclusive codes defined by Care Product Sourcing
              const exclusiveCodes = rule.ExclusiveCodes ?? rule.exclusiveCodes;
              if (Array.isArray(exclusiveCodes)) {
                for (const exCode of exclusiveCodes) {
                  const strEx = String(exCode).trim();
                  if (strEx && strEx !== selCode) {
                    addonMap.delete(strEx);
                  }
                }
              }

              // 5b. GroupCodes: Retain only the chosen tier in the same addon group
              const groupCodes = rule.GroupCodes ?? rule.groupCodes;
              if (Array.isArray(groupCodes)) {
                for (const grpCode of groupCodes) {
                  const strGrp = String(grpCode).trim();
                  if (strGrp && strGrp !== selCode) {
                    addonMap.delete(strGrp);
                  }
                }
              }

              // 5c. inclusiveAddon: Auto-bundle required companion addons
              const inclusiveAddons = rule.inclusiveAddon ?? rule.inclusiveAddons;
              if (Array.isArray(inclusiveAddons)) {
                for (const incCode of inclusiveAddons) {
                  const strInc = String(incCode).trim();
                  if (strInc && !addonMap.has(strInc)) {
                    addonMap.set(strInc, { addonCode: strInc });
                  }
                }
              }
            }

            // 5d. ValueMapping exclusivity (e.g. tenure / option tiers where only one option can be chosen)
            if (codeToSiblingOptionsMap.has(selCode)) {
              const siblings = codeToSiblingOptionsMap.get(selCode)!;
              for (const sib of siblings) {
                if (sib !== selCode) {
                  addonMap.delete(sib);
                }
              }
            }
          }
        }
console.log("[DEBUG 2 - buildCareSelectedAddons OUTPUT]", {
  stepCode: contextData?.stepCode,
  memberIdx: contextData?._arrayIndex,
  mandatoryAddons,
  userSelectedAddonCodes: Array.from(userSelectedAddonCodes),
  finalResolvedAddons: Array.from(addonMap.values()),
});
        // 5e. Field Mapping Config Rules (optional declarative override from fieldMapping CSV config)
        const configExclusiveGroups = config?.config?.exclusiveGroups ?? config?.exclusiveGroups;
        if (Array.isArray(configExclusiveGroups)) {
          for (const group of configExclusiveGroups) {
            if (group?.selected && group?.drops && addonMap.has(String(group.selected))) {
              for (const dropCode of group.drops) {
                addonMap.delete(String(dropCode));
              }
            }
          }
        }

        // 6. Return array of objects matching Care API schema: [{ addonCode: "..." }, ...]
        resolvedValue = Array.from(addonMap.values());
        break;
      }

      // ─────────────────────────────────────────────────────────────────────────────
      // WHY: buildCanonicalGHIMembers
      // Purpose: Normalizes diverse member structures across different health insurance
      // input formats (nested memberDetails[0] arrays vs flat member objects).
      // - Sum Insured Fallback: In many health quote requests, individual members may not
      //   have an explicit applicableSumInsured specified on the member object itself.
      //   This logic falls back to policy-level sum insured (confirmedSumInsured or basicDetails.applicableSumInsured)
      //   to prevent members from receiving 0 sum insured in insurer quote payloads.
      // - Standard Defaults: Safely defaults riskClass to "1" and deductible options to "NA"
      //   as required by health insurer validation rules when not explicitly provided.
      // ─────────────────────────────────────────────────────────────────────────────
      if (formula === "buildCanonicalGHIMembers") {
        const rawSi =
          contextData?.confirmedSumInsured ??
          contextData?.sumInsuredValue ??
          contextData?.basicDetails?.applicableSumInsured ??
          contextData?.basicDetails?.sumInsured ??
          contextData?.policyDetails?.sumInsured ??
          contextData?.sumInsured;

        let policySumInsured: number | null = null;
        if (rawSi != null && rawSi !== "") {
          const numSi = Number(String(rawSi).replace(/[^0-9.]/g, ""));
          policySumInsured = numSi > 0 && numSi <= 100 ? numSi * 100000 : (numSi > 0 ? numSi : null);
        }

        const findMembers = (obj: any, depth = 0): any[] | null => {
          if (depth > 5 || !obj || typeof obj !== "object") return null;
          if (
            Array.isArray(obj) &&
            obj.length > 0 &&
            (obj[0].memberDetails || obj[0].covers || obj[0].relationship || obj[0].relation || obj[0].age)
          )
            return obj;
          for (const key of Object.keys(obj)) {
            const res = findMembers(obj[key], depth + 1);
            if (res) return res;
          }
          return null;
        };
        const rawMembers =
          (Array.isArray(contextData?.members) && contextData.members.length > 0 ? contextData.members : null) ||
          findMembers(contextData) || [];

        if (!Array.isArray(rawMembers) || rawMembers.length === 0) {
          resolvedValue = [];
          break;
        }

        resolvedValue = rawMembers.map((member: any, index: number) => {
          const details = Array.isArray(member.memberDetails)
            ? member.memberDetails[0]
            : (member.memberDetails ?? member);

          if (!details) return { memberId: String(index), applicableSumInsured: policySumInsured };

          const rawMemberSi =
            details.applicableSumInsured != null && details.applicableSumInsured !== ""
              ? details.applicableSumInsured
              : member.applicableSumInsured != null && member.applicableSumInsured !== ""
                ? member.applicableSumInsured
                : null;

          let memberSI: number | null = null;
          if (rawMemberSi != null) {
            const num = Number(String(rawMemberSi).replace(/[^0-9.]/g, ""));
            memberSI = num > 0 && num <= 100 ? num * 100000 : (num > 0 ? num : null);
          }
          if (memberSI == null) {
            memberSI = policySumInsured;
          }

          return {
            memberId: String(details.memberId ?? member.memberId ?? index),
            relationship: details.relationship ?? member.relationship ?? "",
            age: details.age ? Number(details.age) : (member.age ? Number(member.age) : 0),
            gender: details.gender ?? member.gender ?? "",
            dateOfBirth: details.dateOfBirth ?? member.dateOfBirth ?? "",
            riskClass: details.riskClass ?? member.riskClass ?? "1",
            deductibleOptions: details.deductibleOptions ?? member.deductibleOptions ?? "NA",
            deductiblePerClaim: details.deductiblePerClaim ?? member.deductiblePerClaim ?? "NA",
            applicableSumInsured: memberSI,
          };
        });

        // HACK: The orchestrator performs a deep merge which retains the old `covers` and `memberDetails` objects
        // from the request context. To ensure the final output strictly matches the canonical schema,
        // we mutate the original array reference in memory to completely replace its contents.
        while (rawMembers.length > 0) rawMembers.pop();
        resolvedValue.forEach((item: any) => rawMembers.push(item));

        break;
      }

      if (formula === "buildGHISumInsured") {
        let rawSum =
          contextData.sumInsuredValue ??
          contextData?.basicDetails?.applicableSumInsured ??
          resolvePath(contextData, "basicDetails.applicableSumInsured");

        // If it's a UUID or missing, try to find the real number from rawMembers
        if (!rawSum || (typeof rawSum === "string" && rawSum.includes("-"))) {
          const findMembers = (obj: any, depth = 0): any[] | null => {
            if (depth > 5 || !obj || typeof obj !== "object") return null;
            if (
              Array.isArray(obj) &&
              obj.length > 0 &&
              (obj[0].memberDetails || obj[0].covers)
            )
              return obj;
            for (const key of Object.keys(obj)) {
              const res = findMembers(obj[key], depth + 1);
              if (res) return res;
            }
            return null;
          };
          const rawMembers = findMembers(contextData) || [];
          if (rawMembers.length > 0) {
            const details = Array.isArray(rawMembers[0].memberDetails)
              ? rawMembers[0].memberDetails[0]
              : rawMembers[0].memberDetails;
            if (details && details.applicableSumInsured) {
              rawSum = details.applicableSumInsured;
            }
          }
        }

        resolvedValue = Number(rawSum) || 0;
        break;
      }

      if (formula === "buildGHIPolicyTenure") {
        const rawTenure = String(
          resolvePath(contextData, "resolvedPolicyTenure") ??
          getNestedValue(contextData, "resolvedPolicyTenure") ??
          contextData?.policyTenure ??
          contextData?.basicDetails?.policyTenure ??
          resolvePath(contextData, "basicDetails.policyTenure") ??
          getNestedValue(contextData, "basicDetails.policyTenure") ??
          "1",
        );
        const match = rawTenure.match(/\d+/);
        const years = match ? parseInt(match[0], 10) : 1;
        resolvedValue = years > 1 ? `${years} Years` : "1 Year";
        break;
      }

      if (formula === "resolvePolicyStartDate") {
        const fmt = config.format ?? "DD/MM/YYYY";
        console.log(contextData, "contexttt");
        const businessKeyName =
          resolvePath(contextData, "businessKeyName") ??
          getNestedValue(contextData, "businessKeyName");

        if (businessKeyName === "New Business") {
          const reg =
            resolvePath(contextData, "registrationDate") ??
            getNestedValue(contextData, "registrationDate");
          const m =
            reg &&
            moment(reg, ["DD/MM/YYYY", "YYYY-MM-DD", "YYYY-MM-DDTHH:mm:ss"]);
          resolvedValue = m && m.isValid() ? m.format(fmt) : null;
          break;
        }

        const paymentDate =
          resolvePath(contextData, "paymentDate") ??
          getNestedValue(contextData, "paymentDate") ??
          resolvePath(contextData, "paymentDetails.paymentDate") ??
          getNestedValue(contextData, "paymentDetails.paymentDate");
        if (paymentDate) {
          const pMoment = moment(paymentDate, [
            "DD/MM/YYYY",
            "YYYY-MM-DD",
            "YYYY-MM-DDTHH:mm:ss",
            "DD-MM-YYYY",
          ]);
          if (pMoment.isValid()) {
            resolvedValue = pMoment.add(1, "days").format(fmt);
            break;
          }
        }

        const candidatePaths: string[] = config.sourcePaths ?? [
          "odExpiryDate",
          "tpExpiryDate",
        ];
        let expiryRaw: any = null;
        for (const p of candidatePaths) {
          const v =
            resolvePath(contextData, p) ?? getNestedValue(contextData, p);
          if (v) {
            expiryRaw = v;
            break;
          }
        }

        const isBreakIn =
          (resolvePath(contextData, "isBreakinInsurance") ??
            getNestedValue(contextData, "isBreakinInsurance") ??
            resolvePath(contextData, "vehicleDetails.isBreakinInsurance") ??
            getNestedValue(contextData, "vehicleDetails.isBreakinInsurance")) === "Yes";

        if (!expiryRaw) {
          resolvedValue = isBreakIn
            ? moment().format(fmt)
            : moment().add(1, "days").format(fmt);
          break;
        }

        const expiryMoment = moment(expiryRaw, [
          "DD/MM/YYYY",
          "YYYY-MM-DD",
          "YYYY-MM-DDTHH:mm:ss",
        ]);
        if (!expiryMoment.isValid()) {
          resolvedValue = null;
          break;
        }

        const isPast = expiryMoment
          .clone()
          .startOf("day")
          .isBefore(moment().startOf("day"));
        resolvedValue = isPast
          ? (isBreakIn
            ? moment().format(fmt)
            : moment().add(1, "days").format(fmt))
          : expiryMoment.add(1, "days").format(fmt);
        break;
      }

      if (formula === "resolvePolicyEndDate") {
        const fmt = config.format ?? "DD/MM/YYYY";
        const businessKeyName =
          resolvePath(contextData, "businessKeyName") ??
          getNestedValue(contextData, "businessKeyName");
        const vehicleTypeCode =
          resolvePath(contextData, "vehicleTypeCode") ??
          getNestedValue(contextData, "vehicleTypeCode");
        const coverCode =
          resolvePath(contextData, "coverCode") ??
          resolvePath(contextData, "cover") ??
          getNestedValue(contextData, "coverCode") ??
          getNestedValue(contextData, "cover");

        if (businessKeyName === "New Business") {
          const reg =
            resolvePath(contextData, "registrationDate") ??
            getNestedValue(contextData, "registrationDate");
          const m =
            reg &&
            moment(reg, ["DD/MM/YYYY", "YYYY-MM-DD", "YYYY-MM-DDTHH:mm:ss"]);
          if (!m || !m.isValid()) {
            resolvedValue = null;
            break;
          }
          const years = vehicleTypeCode === "T" ? 5 : 3;
          resolvedValue = m.add(years, "years").subtract(1, "days").format(fmt);
          break;
        }

        const policyType =
          resolvePath(contextData, "policyType") ??
          getNestedValue(contextData, "policyType") ??
          resolvePath(contextData, "policyTypeKeyName") ??
          getNestedValue(contextData, "policyTypeKeyName");

        const isSAOD =
          coverCode === "SAOD" ||
          policyType === "SAOD" ||
          policyType === "StandAloneOD" ||
          policyType === "Standalone Own Damage";

        let sourcePath;
        if (isSAOD) {
          sourcePath = "odExpiryDate";
        } else {
          sourcePath = "tpExpiryDate";
        }

        const expiryRaw =
          resolvePath(contextData, sourcePath) ??
          getNestedValue(contextData, sourcePath);

        if (!expiryRaw) {
          resolvedValue = moment()
            .add(1, "years")
            .subtract(1, "days")
            .format(fmt);
          break;
        }

        const expiryMoment = moment(expiryRaw, [
          "DD/MM/YYYY",
          "YYYY-MM-DD",
          "YYYY-MM-DDTHH:mm:ss",
        ]);
        if (!expiryMoment.isValid()) {
          resolvedValue = null;
          break;
        }

        const isPast = expiryMoment
          .clone()
          .startOf("day")
          .isBefore(moment().startOf("day"));
        console.log({
          expiryRaw,
          isPast,
          todayFormatted: moment().format(fmt),
        });
        if (isPast) {
          // Expiry genuinely in the past: current date + 1 year - 1 day
          resolvedValue = moment()
            .add(1, "years")
            .subtract(1, "days")
            .format(fmt);
        } else {
          // Expiry is today or in the future: expiry date + 1 year
          resolvedValue = expiryMoment.add(1, "years").format(fmt);
        }
        break;
      }

      if (formula === "buildAddonsArray") {
        // ── 1. Merge all fields (addon + coverage) ──
        const toSafeArray = (val: any): any[] =>
          Array.isArray(val) ? val : [];

        const fields = [
          ...(config.addonFields ?? []),
          ...(config.coverageFields ?? []),
          ...(config.discountFields ?? []),
        ];

        const userSelectedRaw = [
          ...toSafeArray(
            resolvePath(contextData, "addons") ??
            getNestedValue(contextData, "addons"),
          ),
          ...toSafeArray(
            resolvePath(contextData, "coverages") ??
            getNestedValue(contextData, "coverages"),
          ),
          ...toSafeArray(
            resolvePath(contextData, "discounts") ??
            getNestedValue(contextData, "discounts"),
          ),
        ];

        const userSelectedIds = new Set(
          userSelectedRaw
            .map((i: any) => i?.id)
            .filter(Boolean),
        );
        const userSelectedMap = new Map<string, any>(
          userSelectedRaw
            .filter((i: any) => i?.id)
            .map((i: any) => [String(i.id), i]),
        );

        // ── 3. Meta maps ──
        const gInsurerId =
          resolvePath(contextData, "gInsurerId") ??
          getNestedValue(contextData, "gInsurerId");

        const getMetaMap = (byInsurerKey: string, fallbackKey: string) => {
          const byInsurer =
            resolvePath(contextData, byInsurerKey) ??
            getNestedValue(contextData, byInsurerKey) ??
            {};
          const list =
            (gInsurerId && byInsurer[gInsurerId]) ||
            resolvePath(contextData, fallbackKey) ||
            getNestedValue(contextData, fallbackKey) ||
            [];
          return new Map(list.map((x: any) => [x.id, x.isAvailable]));
        };

        const coverageMetaMap = getMetaMap(
          "coverageMetaByInsurer",
          "resolvedCoverageMeta",
        );
        const addonMetaMap = getMetaMap(
          "addonMetaByInsurer",
          "resolvedAddonMeta",
        );
        const discountMetaMap = getMetaMap(
          "discountMetaByInsurer",
          "resolvedDiscountMeta",
        );

        const getAvailability = (id: string) => {
          if (coverageMetaMap.has(id)) return coverageMetaMap.get(id)!;
          if (addonMetaMap.has(id)) return addonMetaMap.get(id)!;
          if (discountMetaMap.has(id)) return discountMetaMap.get(id)!;
          return true;
        };

        // ── 4. Premium extractor ──
        const getPremium = async (entry: any) => {
          try {
            let raw: any = null;
            if (entry.resolver) {
              raw = await resolveBySourceType(
                null,
                entry.resolver,
                grpc,
                validator,
                `${fieldPath}.${entry.name}`,
                contextData,
                fileUploadService,
              );
            } else {
              raw =
                resolvePath(
                  contextData,
                  entry.premiumField || entry.sourcePath,
                ) ??
                getNestedValue(
                  contextData,
                  entry.premiumField || entry.sourcePath,
                );
            }
            if (!raw && raw !== 0) return null;
            const num =
              typeof raw === "string"
                ? Number(raw.replace(/[^0-9.-]+/g, ""))
                : Number(raw);
            return isNaN(num) ? null : num;
          } catch {
            return null;
          }
        };

        // ── 5. Map fields and resolve ──
        const results = await Promise.all(
          fields.map(async (entry: any) => {
            // ── HANDLE CONDITIONAL_LOGIC ──
            if (entry.sourceType === "CONDITIONAL_LOGIC" && entry.conditions) {
              let result: any = null;

              for (const condition of entry.conditions) {
                let conditionMet = false;

                if (condition.when === "EQUALS") {
                  // Try multiple ways to resolve the field value
                  let fieldValue = resolvePath(contextData, condition.field);
                  if (fieldValue === undefined) {
                    fieldValue = getNestedValue(contextData, condition.field);
                  }
                  // Try without "contract." prefix
                  if (fieldValue === undefined) {
                    const altPath = condition.field.replace(/^contract\./, "");
                    fieldValue =
                      resolvePath(contextData, altPath) ??
                      getNestedValue(contextData, altPath);
                  }
                  // Try with "insurerResponse." prefix
                  if (fieldValue === undefined) {
                    const altPath = `insurerResponse.${condition.field}`;
                    fieldValue =
                      resolvePath(contextData, altPath) ??
                      getNestedValue(contextData, altPath);
                  }

                  // Compare values
                  if (
                    typeof fieldValue === "boolean" &&
                    typeof condition.equals === "boolean"
                  ) {
                    conditionMet = fieldValue === condition.equals;
                  } else if (
                    typeof fieldValue === "string" &&
                    typeof condition.equals === "string"
                  ) {
                    conditionMet =
                      fieldValue.trim() === condition.equals.trim();
                  } else {
                    conditionMet = fieldValue === condition.equals;
                  }
                } else if (condition.when === "DEFAULT") {
                  conditionMet = true;
                }

                if (conditionMet && condition.then) {
                  const thenConfig = condition.then;

                  if (thenConfig.sourcePath) {
                    // Get premium from sourcePath
                    const premium = await getPremium({
                      sourcePath: thenConfig.sourcePath,
                    });
                    let isAvailable =
                      thenConfig.isAvailable !== undefined
                        ? thenConfig.isAvailable
                        : true;

                    if (premium === null || premium === 0) {
                      isAvailable = false;
                    }

                    // Always include the result, even if premium is 0 or isAvailable is false
                    result = {
                      ...(entry.id && { id: entry.id }),
                      name: entry.name,
                      premium: premium !== null ? premium : 0,
                      isAvailable: isAvailable,
                    };
                  } else if (thenConfig.value !== undefined) {
                    // Direct value provided
                    let isAvailable =
                      thenConfig.isAvailable !== undefined
                        ? thenConfig.isAvailable
                        : false;
                    const premium = thenConfig.value;
                    if (premium === null || premium === 0) {
                      isAvailable = false;
                    }
                    result = {
                      ...(entry.id && { id: entry.id }),
                      name: entry.name,
                      premium: premium !== null ? premium : 0,
                      isAvailable: isAvailable,
                    };
                  }
                  break;
                }
              }

              // Return the result (even if premium is 0 or isAvailable is false)
              // This ensures the addon shows up in the array with its status
              if (result) {
                return result;
              }
              return null;
            }

            // ── HANDLE REGULAR ENTRIES ──
            const hasId = entry.id !== undefined && entry.id !== null;

            // Skip if has ID and not selected by user
            if (hasId && !userSelectedIds.has(entry.id) && config.includeUnselected !== true) return null;

            let isAvailable = hasId ? getAvailability(entry.id) : true;

            const premium = isAvailable ? await getPremium(entry) : null;
            if (premium === null || premium === 0) {
              isAvailable = false;
            }

            // Always include the entry, even if isAvailable is false or premium is 0
            // But only if it has an ID or is a conditional logic entry
            if (!hasId) {
              // For entries without ID, only include if they are available
              if (isAvailable === false) return null;
              if (premium === null || premium === 0) return null;
            }

            // Changes made for Liberty: carry selected coverage value through buildAddonsArray output
            const userEntry = hasId ? userSelectedMap.get(String(entry.id)) : null;
            const entryVal =
              userEntry?.value ??
              userEntry?.selectedValue ??
              entry.value ??
              entry.selectedValue;

            return {
              ...(hasId && { id: entry.id }),
              name: entry.name,
              premium: premium !== null ? premium : 0,
              isAvailable: isAvailable,
              ...(entryVal !== undefined && { value: entryVal }),
              ...(entry.status !== undefined && { status: entry.status }),
            };
          }),
        );

        // Filter out null/undefined, but keep entries with isAvailable: false
        // Only filter out entries that are null or undefined
        resolvedValue = results.filter(
          (item): item is any => item !== null && item !== undefined,
        );
        break;
      }

      if (formula === "buildGroupedCoverages") {
        const coveragesResult: any[] = [];

        const policyType =
          resolvePath(contextData, "policyTypeKeyName") ??
          getNestedValue(contextData, "policyTypeKeyName");

        const businessType =
          resolvePath(contextData, "businessKeyName") ??
          getNestedValue(contextData, "businessKeyName");

        // Get customer type
        const customerType =
          resolvePath(contextData, "customerType") ??
          resolvePath(contextData, "CustomerType") ??
          resolvePath(contextData, "PolicyCustomerList.0.CustomerType") ??
          resolvePath(contextData, "policyCustomerList.0.customerType") ??
          getNestedValue(contextData, "CustomerType");

        const isCorporateCustomer =
          customerType === "Corporate" || customerType === "OrgCustomer";
        const seatingCapacityRaw =
          resolvePath(contextData, "vaahanData.seatingCapacity") ??
          resolvePath(contextData, "seatingCapacity") ??
          resolvePath(contextData, "riskDetails.seatingCapacity") ??
          5;
        const seatingCapacityCount = Number(seatingCapacityRaw) || 5;

        const incomingCoverages = Array.isArray(contextData.coverages)
          ? contextData.coverages
          : [];

        const selectedCovMap = new Map();

        for (const cov of incomingCoverages) {
          if (cov && cov.id) selectedCovMap.set(cov.id, cov);
        }

        if (config.groups) {
          for (const [parentCode, groupConfig] of Object.entries(
            config.groups,
          )) {
            const groupConfigObj = groupConfig as any;
            const benefits: any[] = [];
            let applies = false;

            if (
              groupConfigObj.condition ===
              "Comprehensive OR Standalone Own Damage"
            ) {
              applies =
                policyType === "Comprehensive" ||
                policyType === "Standalone Own Damage" ||
                businessType === "New Business";
            } else if (
              groupConfigObj.condition ===
              "Comprehensive OR Third Party Liability"
            ) {
              applies =
                policyType === "Comprehensive" ||
                policyType === "Third Party Liability" ||
                businessType === "New Business";
            } else {
              if (
                parentCode === "C0003008" &&
                policyType === "Standalone Own Damage"
              ) {
                applies = false;
              } else {
                applies = true;
              }
            }

            if (!applies) continue;

            if (parentCode === "C0003008") {
              if (isCorporateCustomer) {
                continue;
              }
              const cpaCover =
                resolvePath(contextData, "cpaCover") ??
                resolvePath(contextData, "isCpaCover") ??
                resolvePath(contextData, "CPACover");

              if (cpaCover === false || cpaCover === "false") {
                continue;
              }
            }

            if (Array.isArray(groupConfigObj.baseCodes)) {
              for (const baseCode of groupConfigObj.baseCodes) {
                const baseBenefit: any = {
                  ProductElementCode: baseCode,
                };

                if (baseCode === "B00811") {
                  const cpaYear =
                    resolvePath(contextData, "cpaYear") ?? 1;

                  baseBenefit.NumberOfYears = String(cpaYear);

                  // Inject Nominee details directly into the PA benefit
                  const nomineeName =
                    resolvePath(contextData, "nomineeFirstName") ??
                    resolvePath(contextData, "nomineeName");

                  const nomineeAge = resolvePath(
                    contextData,
                    "nomineeAge",
                  );

                  const nomineeRel = resolvePath(
                    contextData,
                    "nomineeRelationship",
                  );

                  baseBenefit.NomineeName = nomineeName || "Nominee";
                  baseBenefit.NomineeAge = nomineeAge
                    ? String(nomineeAge)
                    : "30";

                  baseBenefit.NomineeRelToProposer = "60"; // Hardcoded for NIC
                }

                benefits.push(baseBenefit);
              }
            }

            if (groupConfigObj.benefitsMap) {
              for (const [uuid, mappedCode] of Object.entries(
                groupConfigObj.benefitsMap,
              )) {
                if (selectedCovMap.has(uuid)) {
                  const cov = selectedCovMap.get(uuid);
                  const mappedCodeStr = mappedCode as string;

                  const benefitPayload: any = {
                    ProductElementCode: mappedCodeStr,
                  };

                  if (
                    ["B00813", "B00814", "B00815", "B00816", "B00800"].includes(
                      mappedCodeStr,
                    )
                  ) {
                    benefitPayload.ManufactureYear =
                      resolvePath(contextData, "registrationDate") ||
                      undefined;

                    benefitPayload.ManufacturerSellingPrice = cov.value
                      ? Number(cov.value)
                      : undefined;
                  }

                  if (
                    ["B00817", "B00818", "B00821", "B00822"].includes(
                      mappedCodeStr,
                    )
                  ) {
                    benefitPayload.CountCCC =
                      mappedCodeStr === "B00817" ? seatingCapacityCount : 1;
                  }

                  if (
                    ["B00820", "B00821", "B00822"].includes(mappedCodeStr)
                  ) {
                    benefitPayload.SumInsured = cov.value
                      ? Number(cov.value)
                      : undefined;
                  }

                  if (mappedCodeStr === "B00820") {
                    const nomineeName =
                      resolvePath(contextData, "nomineeFirstName") ??
                      resolvePath(contextData, "nomineeName");

                    const nomineeAge = resolvePath(
                      contextData,
                      "nomineeAge",
                    );

                    benefitPayload.NomineeName =
                      nomineeName || "Nominee";

                    benefitPayload.NomineeAge = nomineeAge
                      ? String(nomineeAge)
                      : "30";

                    benefitPayload.NomineeRelToProposer = "60";

                    // Optional PA Named also needs Name and Age of the named person
                    benefitPayload.Name =
                      resolvePath(contextData, "firstName") ?? "Insured";

                    benefitPayload.Age =
                      resolvePath(contextData, "age") ?? 30;
                  }

                  benefits.push(benefitPayload);
                }
              }
            }

            // Corporate customer - compulsory Legal Liability to Employees
            // Add B00817 (with CountCCC = seatingCapacity) under Third Party coverage (C0003007)
            if (parentCode === "C0003007" && isCorporateCustomer) {
              const isAlreadyAdded = benefits.some(
                (benefit) => benefit.ProductElementCode === "B00817",
              );

              if (!isAlreadyAdded) {
                benefits.push({
                  ProductElementCode: "B00817",
                  CountCCC: seatingCapacityCount,
                });
              }
            }

            if (parentCode === "C0003007") {
              const llEmployee = benefits.find(
                (b) => b.ProductElementCode === "B00817",
              );
              const llPaidDriver = benefits.find(
                (b) => b.ProductElementCode === "B00818",
              );
              if (llEmployee && llPaidDriver) {
                const driverCount = Number(llPaidDriver.CountCCC) || 1;
                llEmployee.CountCCC = Math.max(
                  0,
                  seatingCapacityCount - driverCount,
                );
              }
            }

            if (benefits.length > 0) {
              coveragesResult.push({
                ProductElementCode: parentCode,
                PolicyBenefitList: benefits,
              });
            }
          }

          if (config.standaloneMap) {
            for (const [uuid, mappedCode] of Object.entries(
              config.standaloneMap,
            )) {
              if (selectedCovMap.has(uuid)) {
                const cov = selectedCovMap.get(uuid);

                coveragesResult.push({
                  ProductElementCode: mappedCode,
                  SumInsured: cov.value
                    ? Number(cov.value)
                    : undefined,
                });
              }
            }
          }
        }

        resolvedValue = coveragesResult;
        break;
      }

      if (formula === "resolveSBIPolicyType") {
        const businessType =
          resolvePath(contextData, "businessKeyName") ??
          getNestedValue(contextData, "businessKeyName");

        if (businessType === "New Business") {
          resolvedValue = "6"; // Bundled Product
          break;
        }

        const policyType =
          resolvePath(contextData, "policyTypeKeyName") ??
          getNestedValue(contextData, "policyTypeKeyName");
        const coverCode =
          resolvePath(contextData, "coverCode") ??
          resolvePath(contextData, "cover") ??
          getNestedValue(contextData, "coverCode") ??
          getNestedValue(contextData, "cover");

        if (policyType === "Standalone Own Damage" || coverCode === "SAOD") {
          resolvedValue = "9"; // Stand-alone OD
        } else if (policyType === "Third Party Liability") {
          resolvedValue = "2"; // Liability Only
        } else {
          resolvedValue = "1"; // Comprehensive renewal → Package
        }
        break;
      }

      if (formula === "buildKotakPayuForm") {
        // PayU hosted-checkout form. returnType: html | txnid | amount | hash
        const f = config.fields ?? {};
        // "path or literal": use the context value when the path exists, otherwise treat it as a literal
        const val = (p: string): string => {
          if (!p) return "";
          const v = resolvePath(contextData, p) ?? getNestedValue(contextData, p);
          return v !== undefined && v !== null ? String(v) : p;
        };
        // path ONLY (no literal fallback): "" when the context has no such value. Used for customer data and amounts, so a
        // missing value is reported instead of the field name being posted to PayU (e.g. firstname = "firstName").
        const pv = (p: string): string => {
          if (!p) return "";
          const v = resolvePath(contextData, p) ?? getNestedValue(contextData, p);
          return v !== undefined && v !== null ? String(v) : "";
        };
        // PayU silently strips special characters, so clean BEFORE hashing (what we post == what we hash)
        const clean = (s: string, max: number) =>
          String(s ?? "").replace(/[^A-Za-z0-9@\-_\/ .]/g, "").trim().slice(0, max);

        // txnid: use the mapped value (Kotak proposal extQuoteId) when present; otherwise generate one.
        // PayU rule: letters/digits only, max 25 chars. Same value is shared by every mapping row (same contextData).
        if (!contextData.__kotakPayuTxnid) {
          const given = pv(f.txnid).replace(/[^A-Za-z0-9]/g, "").slice(0, 25);
          if (given) {
            contextData.__kotakPayuTxnid = given;
          } else {
            const ts = Date.now().toString(36).toUpperCase();
            const rnd = Math.random().toString(36).slice(2, 8).toUpperCase();
            contextData.__kotakPayuTxnid = `${config.txnPrefix ?? "KTK"}${ts}${rnd}`.slice(0, 25);
          }
        }
        const txnid: string = contextData.__kotakPayuTxnid;
        const amountNum = parseFloat(pv(f.amount));
        const amount = !isNaN(amountNum) ? amountNum.toFixed(2) : "";

        const returnType = config.returnType ?? "html";
        if (returnType === "txnid") { resolvedValue = txnid; break; }
        if (returnType === "amount") { resolvedValue = amount; break; }

        const key = config.key ?? process.env.KOTAK_PAYU_KEY ?? "";
        const salt = config.salt ?? process.env.KOTAK_PAYU_SALT ?? "";
        if (!key || !salt || !amount) {
          validator.addSimple(
            ValidationStage.GENERATION,
            `buildKotakPayuForm: key/salt/amount missing (key:${!!key} salt:${!!salt} amount:'${amount}')`,
            fieldPath,
            config,
          );
          resolvedValue = null;
          break;
        }

        // customer name: firstname = first word, lastname = last word (when the name has 2+ words)
        const nameWords = clean(pv(f.firstname), 100).split(/\s+/).filter(Boolean);
        const firstname = (nameWords[0] ?? "").slice(0, 60);
        const lastname =
          nameWords.length > 1
            ? nameWords[nameWords.length - 1].slice(0, 60)
            : clean(pv(f.lastname), 60);
        const email = pv(f.email).trim().slice(0, 50);
        const phone = pv(f.phone).replace(/\D/g, "").slice(-10);
        const missing = [
          !firstname && "firstname",
          !email && "email",
          phone.length !== 10 && "phone",
        ].filter(Boolean);
        if (missing.length) {
          validator.addSimple(
            ValidationStage.GENERATION,
            `buildKotakPayuForm: customer ${missing.join(", ")} missing in the payment context (firstname path:'${f.firstname}', email path:'${f.email}', phone path:'${f.phone}')`,
            fieldPath,
            config,
          );
          resolvedValue = null;
          break;
        }

        const fields: Record<string, string> = {
          key,
          txnid,
          amount,
          productinfo: clean(val(f.productinfo) || "Motor Insurance", 100),
          firstname,
          ...(lastname ? { lastname } : {}), // not part of the hash
          email,
          phone,
          surl: config.callbackUrl,
          furl: config.callbackUrl,
          curl: config.callbackUrl,
          // udf1/udf2 carry the frontend success / failure page URLs (from the seed config). PayU returns them in the
          // callback and they are part of PayU's response hash, so the webhook can trust them after verifying the hash.
          udf1: String(config.successUrl ?? "").slice(0, 255),
          udf2: String(config.failureUrl ?? "").slice(0, 255),
          udf3: "",
          udf4: "",
          udf5: "",
        };
        // sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
        const hash = crypto
          .createHash("sha512")
          .update(
            [
              fields.key, fields.txnid, fields.amount, fields.productinfo,
              fields.firstname, fields.email,
              fields.udf1, fields.udf2, fields.udf3, fields.udf4, fields.udf5,
              "", "", "", "", "", salt,
            ].join("|"),
            "utf8",
          )
          .digest("hex");
        fields.hash = hash;

        if (returnType === "hash") { resolvedValue = hash; break; }

        const esc = (v: string) =>
          String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
        const action = config.paymentUrl ?? "https://test.payu.in/_payment";
        resolvedValue =
          `<form name="payu_form" method="post" action="${esc(action)}">` +
          Object.entries(fields)
            .map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}"/>`)
            .join("") +
          `</form>`;
        break;
      }

      if (formula === "buildSBIGroupedCoverages") {
        const getCtx = (p: string) =>
          resolvePath(contextData, p) ?? getNestedValue(contextData, p);

        const isBundled = getCtx("businessKeyName") === "New Business";
        const policyType = getCtx("policyTypeKeyName");
        const coverCode = getCtx("coverCode") ?? getCtx("cover");
        const isSAOD =
          policyType === "Standalone Own Damage" || coverCode === "SAOD";
        const isSATP = policyType === "Third Party Liability" && !isBundled;

        // ── Dates ──
        let effectiveMoment: moment.Moment;
        const FORMATS = ["DD/MM/YYYY", "YYYY-MM-DD", "YYYY-MM-DDTHH:mm:ss"];
        if (isBundled) {
          effectiveMoment = moment(getCtx("registrationDate"), FORMATS);
          if (!effectiveMoment.isValid())
            effectiveMoment = moment().startOf("day");
        } else {
          const expiryRaw = getCtx(isSATP ? "tpExpiryDate" : "odExpiryDate");
          const expiryMoment = expiryRaw ? moment(expiryRaw, FORMATS) : null;
          if (expiryMoment && expiryMoment.isValid()) {
            const isPast = expiryMoment
              .clone()
              .startOf("day")
              .isBefore(moment().startOf("day"));
            effectiveMoment = isPast
              ? moment().startOf("day")
              : expiryMoment.clone().add(1, "days").startOf("day");
          } else {
            effectiveMoment = moment().add(1, "days").startOf("day");
          }
        }
        const effectiveDateStr = effectiveMoment.format("YYYY-MM-DDTHH:mm:ss");
        const odExpiryDateStr = effectiveMoment
          .clone()
          .add(1, "years")
          .subtract(1, "days")
          .format("YYYY-MM-DDT23:59:59");
        const tpExpiryDateStr = effectiveMoment
          .clone()
          .add(isBundled ? 3 : 1, "years")
          .subtract(1, "days")
          .format("YYYY-MM-DDT23:59:59");

        // ── Nominee / CPA ──
        const nomineeName =
          resolvePath(contextData, "nomineeFirstName") ??
          resolvePath(contextData, "nomineeName") ??
          "";
        const nomineeAge = resolvePath(contextData, "nomineeAge") ?? "";
        const nomineeDOB = resolvePath(contextData, "nomineeDOB") ?? "";
        const nomineeRel =
          resolvePath(contextData, "nomineeRelationship") ?? "";
        const cpaRaw =
          getCtx("CPACover") ?? getCtx("cpaCover") ?? getCtx("isCpaCover");
        const cpaOptedOut = cpaRaw === false || cpaRaw === "false";

        // ── Selected coverages ──
        const rawCovs = getCtx("coverages");
        const covById = new Map<string, any>();
        for (const c of Array.isArray(rawCovs) ? rawCovs : []) {
          const id = c?.id ?? c?.coverageId;
          if (id) covById.set(id, c);
        }
        const findCov = (ids: string[]) =>
          ids.map((i) => covById.get(i)).find(Boolean);
        const covValue = (c: any, fallback?: number) => {
          const n = Number(c?.value ?? c?.selectedValue);
          return Number.isFinite(n) && n > 0 ? n : fallback;
        };

        const LL_DRIVER = findCov([
          "ca8ec081-1699-42c7-9f80-8840631f152e",
          "f841cf1e-9eca-49a7-8e45-30181253d5c5",
        ]);
        const LL_EMPLOYEE = findCov([
          "471b545e-2d42-4325-bb8c-9a00f4db661a",
          "8a5f5f42-fe47-4ccc-8697-1319fcc201f1",
        ]);
        const UNNAMED_PA = findCov([
          "61986aea-99f9-4ce0-903c-38a11de0c108",
          "2a07aec6-258f-4a54-b713-45a0a2ac0199",
        ]);
        const PA_PAID_DRIVER = findCov([
          "7028e1e0-60c3-46c2-8d7e-4f3b300b332d",
          "294e1b67-12f1-4332-80bb-a4d4446af458",
        ]);
        const NON_ELEC = findCov([
          "248c8b71-9d4a-4bc8-9187-4c52d15e4994",
          "541a98ea-1773-4509-a09e-108bdd39fd1e",
        ]);
        const ELEC = findCov([
          "5e4b7f34-3660-4d37-a94d-011c3a47b819",
          "926a9ade-0f17-41dc-91c0-991de9564daa",
        ]);
        const CNG = findCov([
          "0dd736fb-2de2-46a5-8c23-9984b6ff56f6",
          "6e0979b5-1532-415b-baf3-f1aa36ed9aed",
        ]);
        const LPG = findCov([
          "f79d4926-80eb-47ab-b9ff-1c9069e60155",
          "8fed613a-4c15-4e22-b96a-d43d42694613",
        ]);
        const kit = CNG ?? LPG;

        const coveragesResult: any[] = [];

        // 1) Own Damage (+ accessories, CNG/LPG kit)
        if (!isSATP) {
          const odBenefits: any[] = [{ ProductElementCode: "B00002" }];
          if (NON_ELEC)
            odBenefits.push({
              ProductElementCode: "B00003",
              SumInsured: covValue(NON_ELEC),
              Description:
                NON_ELEC.description ??
                NON_ELEC.name ??
                "Non Electrical Accessories",
            });
          if (ELEC)
            odBenefits.push({
              ProductElementCode: "B00004",
              SumInsured: covValue(ELEC),
              Description:
                ELEC.description ?? ELEC.name ?? "Electrical Accessories",
            });
          if (kit)
            odBenefits.push({
              ProductElementCode: "B00005",
              SumInsured: covValue(kit),
            });

          coveragesResult.push({
            ProductElementCode: "C101064",
            EffectiveDate: effectiveDateStr,
            ExpiryDate: odExpiryDateStr,
            PolicyBenefitList: odBenefits,
          });
        }

        // 1b) Add-ons
        if (!isSATP) {
          const ADDON_ID_TO_COVER: Record<string, string> =
            config.addonCoverMap ?? {
              "7c2088a4-899a-4632-b0ce-7a4bab1ba1c9": "C101069", // RSA
              "4a770ae2-ac63-49cf-ac98-40187ed28c9d": "C101069",
              "c0bea10a-341a-4d5f-8cc0-c7da52947d4d": "C101069", // Towing
              "f08b3fe3-102c-4e42-ad4b-0c95b85f45ea": "C101069",
              "fbbb186b-60d5-4348-a744-1abb5af3e076": "C101072", // Zero Dep
              "21532902-4047-4c6c-aee0-4650566ab822": "C101072",
              "d3c324cc-909a-40cc-b41c-c9b1d25c31f6": "C101067", // Return To Invoice
              "403195af-6929-482c-8ee5-cd874bf99c1b": "C101067",
              "9da02772-55cd-4ca9-8dd2-c0cb63db8b00": "C101073", // Key Replacement
              "2061ed22-e4a3-44a2-b79b-0cc33e72c354": "C101073",
              "14167dd3-748a-4473-89f7-437e91e05388": "C101075", // Loss of Belongings
              "744ede6a-ecc2-4770-a707-58fb32fd8ad5": "C101075",
              "67ab28e6-97c5-42c2-912c-23eb7a349388": "C101108", // Engine Protector
              "495d17ad-17fc-4fbe-8280-e6997bdb49e0": "C101108",
              "7db0a527-7e6a-4a05-87c6-b36383169ec7": "C101111", // Consumable
              "4100418c-03fb-48b3-922c-50f67a71d9b5": "C101111",
              "aeae1ec1-1351-4e5e-bc2c-b5b1dced5ee6": "C101098", // Tyre / Rim
              "7f29b2ef-6143-41b8-a6df-94f1848fa091": "C101098",
              "a4d470f9-bb28-4a28-a6e6-2656fb5305e7": "C101098",
              "8d8c41ba-5429-491f-802c-7f3ffde76784": "C101098",
              "01180ba3-01da-4c23-813b-d18112b49303": "C101074", // Inconvenience Allowance
              "b703419c-4d74-429c-9a14-a847b7d2820d": "C101074",
              "a8a2b9a9-ded6-4bbf-829c-7d74a4098df7": "C101097", // Battery Guard
              "b43bdd74-1dd9-4be7-9250-835a3588f3e3": "C101097",
              "b4521f84-8ee1-4c36-9f2f-8bcc07c9de09": "C101068", // NCB Protector
              "379c988e-bba0-45e1-aa39-d4b2ac7e1376": "C101068",
            };
          const ADDON_SUM_INSURED: Record<string, number> =
            config.addonSumInsured ?? {
              C101067: 99999999999,
              C101072: 1000,
              C101074: 1000,
              C101075: 12500,
            };
          const RSA_IDS = [
            "7c2088a4-899a-4632-b0ce-7a4bab1ba1c9",
            "4a770ae2-ac63-49cf-ac98-40187ed28c9d",
          ];
          const TOWING_IDS = [
            "c0bea10a-341a-4d5f-8cc0-c7da52947d4d",
            "f08b3fe3-102c-4e42-ad4b-0c95b85f45ea",
          ];

          const rawAddons = getCtx("addons");
          const selectedById = new Map<string, any>();
          for (const a of Array.isArray(rawAddons) ? rawAddons : []) {
            const id = a?.id ?? a?.addonId;
            if (id) selectedById.set(id, a);
          }

          const metaList = getCtx("resolvedAddonMeta");
          const unavailable = new Set(
            (Array.isArray(metaList) ? metaList : [])
              .filter((m: any) => m?.isAvailable === false)
              .map((m: any) => m.id),
          );

          // Selected AND available ids only
          const activeIds = [...selectedById.keys()].filter(
            (id) => !unavailable.has(id),
          );

          const tyreDetails = getCtx("tyreDetails");
          const tyreDetailsKey: string = config.tyreDetailsKey ?? "TyreDetails";

          const wantedCodes = new Set<string>();
          for (const id of activeIds) {
            const code = ADDON_ID_TO_COVER[id];
            if (code) wantedCodes.add(code);
          }

          const saodAllowed: string[] | undefined =
            config.saodAllowedAddonCodes;
          if (isSAOD && Array.isArray(saodAllowed)) {
            for (const code of [...wantedCodes]) {
              if (!saodAllowed.includes(code)) {
                console.warn(`[SBI] ${code} not allowed for SAOD, dropped`);
                wantedCodes.delete(code);
              }
            }
          }

          for (const code of wantedCodes) {
            // RSA cover: B00025 for RSA, B00026 for additional towing
            if (code === "C101069") {
              const rsa = activeIds.some((id) => RSA_IDS.includes(id));
              const towingId = activeIds.find((id) => TOWING_IDS.includes(id));
              const towing = towingId ? selectedById.get(towingId) : null;
              const benefits: any[] = [];
              if (rsa) benefits.push({ ProductElementCode: "B00025" });
              if (towing) {
                benefits.push({
                  ProductElementCode: "B00026",
                  AdditionalTowingCharges: String(
                    towing.value ??
                    towing.selectedValue ??
                    config.defaultTowingCharge ??
                    "500",
                  ),
                });
              }
              if (!benefits.length) continue;
              coveragesResult.push({
                ProductElementCode: code,
                EffectiveDate: effectiveDateStr,
                ExpiryDate: odExpiryDateStr,
                PolicyBenefitList: benefits,
              });
              continue;
            }

            if (code === "C101098") {
              const cover: any = {
                ProductElementCode: code,
                EffectiveDate: effectiveDateStr,
                ExpiryDate: odExpiryDateStr,
              };
              if (tyreDetails) cover[tyreDetailsKey] = tyreDetails;
              coveragesResult.push(cover);
              continue;
            }

            const cover: any = { ProductElementCode: code };
            if (ADDON_SUM_INSURED[code] !== undefined) {
              const src = activeIds
                .filter((id) => ADDON_ID_TO_COVER[id] === code)
                .map((id) => selectedById.get(id))[0];
              cover.SumInsured = covValue(src, ADDON_SUM_INSURED[code]);
            }
            coveragesResult.push(cover);
          }
        }

        // 2) Third Party (never for SAOD)
        if (!isSAOD) {
          const tpBenefits: any[] = [
            { ProductElementCode: "B00009", SumInsured: 750000 },
            { ProductElementCode: "B00008", SumInsured: 9999999 },
          ];
          if (LL_EMPLOYEE) tpBenefits.push({ ProductElementCode: "B00012" });
          if (LL_DRIVER) tpBenefits.push({ ProductElementCode: "B00013" });
          if (kit)
            tpBenefits.push({
              ProductElementCode: "B00010",
              SumInsured: covValue(kit),
            });

          coveragesResult.push({
            ProductElementCode: "C101065",
            EffectiveDate: effectiveDateStr,
            ExpiryDate: tpExpiryDateStr,
            PolicyBenefitList: tpBenefits,
          });
        }

        // 3) PA cover (never for SAOD)
        if (!isSAOD) {
          const paBenefits: any[] = [];
          if (!cpaOptedOut) {
            paBenefits.push({
              ProductElementCode: "B00015",
              SumInsured: 1500000,
              NomineeName: nomineeName,
              NomineeRelToProposer: String(nomineeRel),
              NomineeDOB: nomineeDOB,
              NomineeAge: Number(nomineeAge),
            });
          }
          if (UNNAMED_PA)
            paBenefits.push({
              ProductElementCode: "B00016",
              SumInsuredPerUnit: covValue(UNNAMED_PA, 10000),
            });
          if (PA_PAID_DRIVER)
            paBenefits.push({
              ProductElementCode: "B00027",
              SumInsuredPerUnit: covValue(PA_PAID_DRIVER, 200000),
            });

          if (paBenefits.length > 0) {
            const paCover: any = {
              ProductElementCode: "C101066",
              EffectiveDate: effectiveDateStr,
              ExpiryDate: tpExpiryDateStr,
              PolicyBenefitList: paBenefits,
            };
            if (cpaOptedOut) {
              paCover.OwnerHavingValidPACover =
                config.ownerHavingValidPACover ?? "1";
              paCover.OwnerHavingValidDrivingLicence =
                config.ownerHavingValidDrivingLicence ?? "1";
            }
            coveragesResult.push(paCover);
          }
        }

        resolvedValue = coveragesResult;
        break;
      }
      if (formula === "injectNomineeInCoverages") {
        let coverages =
          resolvePath(contextData, "PolicyCoverageList") ??
          getNestedValue(contextData, "PolicyCoverageList");

        // If not found at root, try to find it nested in PolicyObject
        if (!coverages) {
          const policyRiskList = getNestedValue(
            contextData,
            "PolicyObject.PolicyLobList[0].PolicyRiskList",
          );
          if (Array.isArray(policyRiskList) && policyRiskList.length > 0) {
            coverages = policyRiskList[0].PolicyCoverageList;
          }
        }

        if (!Array.isArray(coverages)) {
          resolvedValue = coverages;
          break;
        }

        const nomineeName =
          resolvePath(contextData, "nomineeFirstName") ??
          resolvePath(contextData, "nomineeName");
        const nomineeAge = resolvePath(contextData, "nomineeAge");
        const nomineeRel = resolvePath(contextData, "nomineeRelationship");

        const updatedCoverages = coverages.map((cov) => {
          if (!cov.PolicyBenefitList || !Array.isArray(cov.PolicyBenefitList))
            return cov;

          const newBenefits = cov.PolicyBenefitList.map((benefit) => {
            if (
              benefit.ProductElementCode === "B00811" ||
              benefit.ProductElementCode === "B00820"
            ) {
              const updatedBenefit = { ...benefit };
              updatedBenefit.NomineeName = nomineeName || "Nominee"; // Fallback
              updatedBenefit.NomineeAge = nomineeAge
                ? String(nomineeAge)
                : "30"; // Fallback
              updatedBenefit.NomineeRelToProposer = "60"; // Hardcoded as requested

              if (benefit.ProductElementCode === "B00820") {
                const name = resolvePath(contextData, "firstName") ?? "Insured";
                const age = resolvePath(contextData, "age") ?? 30;
                updatedBenefit.Name = name;
                updatedBenefit.Age = age;
              }
              return updatedBenefit;
            }
            return benefit;
          });

          return {
            ...cov,
            PolicyBenefitList: newBenefits,
          };
        });

        resolvedValue = updatedCoverages;
        break;
      }
      try {
        const values: Record<string, any> = {};
        if (Array.isArray(dependsOn)) {
          for (const dep of dependsOn) {
            values[dep] =
              resolvePath(contextData, dep) ??
              getNestedValue(contextData, dep) ??
              0;
          }
        }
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
          resolvedValue =
            resolvePath(response.data, responsePath) ??
            getNestedValue(response.data, responsePath);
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

    case "URL_TEMPLATE": {
      const template: string = config.template ?? "";
      const params: Record<string, string> = config.params ?? {};
      const envKey: string | undefined = config.envKey;

      const isShareFlow = Boolean(
        contextData?.isSharedPayment === true ||
        contextData?.isSharedPayment === "true" ||
        contextData?.isShare === true ||
        contextData?.isShare === "true" ||
        contextData?.isCustomerShare === true ||
        contextData?.source === "share" ||
        contextData?.channel === "share" ||
        contextData?.channel === "customer_portal"
      );

      let effectiveEnvKey = envKey;
      if (isShareFlow) {
        if (envKey === "PAYMENT_RETURN_URL") {
          effectiveEnvKey = "CUSTOMER_PAYMENT_RETURN_URL";
        } else if (envKey === "PAYMENT_RETURN_FAILED_URL") {
          effectiveEnvKey = "CUSTOMER_PAYMENT_RETURN_FAILED_URL";
        }
      }

      const baseUrl = effectiveEnvKey
        ? ((process.env[effectiveEnvKey] || (envKey ? process.env[envKey] : "")) ?? "").replace(/\/$/, "") // strip trailing slash
        : "";

      const resolvedTemplate = baseUrl ? `${baseUrl}${template}` : template;

      resolvedValue = resolvedTemplate.replace(/\{(\w+)\}/g, (_, key) => {
        const sourcePath = params[key] ?? key;
        let val =
          resolvePath(contextData, sourcePath) ??
          getNestedValue(contextData, sourcePath);

        if (val === undefined || val === null || val === "") {
          if (process.env[sourcePath] !== undefined && process.env[sourcePath] !== "") {
            val = process.env[sourcePath];
          } else if (process.env[key] !== undefined && process.env[key] !== "") {
            val = process.env[key];
          } else if (key.toLowerCase().includes("policy")) {
            val =
              resolvePath(contextData, "policyNo") ??
              getNestedValue(contextData, "policyNo") ??
              resolvePath(contextData, "policyNumber") ??
              getNestedValue(contextData, "policyNumber") ??
              resolvePath(contextData, "PolicyNumber") ??
              getNestedValue(contextData, "PolicyNumber");
          }
        }
        return val !== undefined && val !== null ? String(val) : "";
      });

      // Automatically attach unique tracking query parameters (orderId, entityId, isShare)
      // for payment webhook callbacks if not already specified in the template.
      // This ensures 100% deterministic matching when payment gateways return callbacks.
      if (
        typeof resolvedValue === "string" &&
        resolvedValue.includes("/payment/callback") &&
        !resolvedValue.includes("orderId=")
      ) {
        const orderId =
          contextData?.orderId ||
          contextData?.quoteProposalId ||
          contextData?.proposalId ||
          contextData?.quoteId ||
          contextData?.["quote/proposalId"] ||
          contextData?.Transaction_ID ||
          contextData?.transactionId;

        const entityId =
          contextData?.entityId ||
          contextData?.journeyId ||
          contextData?.leadId;

        const queryParts: string[] = [];
        if (orderId) queryParts.push(`orderId=${encodeURIComponent(String(orderId))}`);
        if (entityId) queryParts.push(`entityId=${encodeURIComponent(String(entityId))}`);
        if (isShareFlow) queryParts.push("isShare=true");

        if (queryParts.length > 0) {
          const separator = resolvedValue.includes("?") ? "&" : "?";
          resolvedValue = `${resolvedValue}${separator}${queryParts.join("&")}`;
        }
      }
      break;
    }

    // case "ARRAY_FILTER": {
    //   if (!config.arrayPath || !config.filters || !config.returnField) {
    //     validator.addSimple(
    //       ValidationStage.GENERATION,
    //       "Missing arrayPath, filters, or returnField for ARRAY_FILTER",
    //       fieldPath,
    //       config,
    //     );
    //     return null;
    //   }

    //   try {
    //     let arr =
    //       resolvePath(contextData, config.arrayPath) ??
    //       getNestedValue(contextData, config.arrayPath);

    //     // if (!Array.isArray(arr)) {
    //     //   const altPath = config.arrayPath.replace("GetQuoteResult.", "insurerResponse.");
    //     //   arr = resolvePath(contextData, altPath) ?? getNestedValue(contextData, altPath);
    //     // }
    //     if (!Array.isArray(arr)) {
    //       const candidatePrefixes = [
    //         "insurerResponse.",
    //         "quoteResponse.",
    //         "GetQuoteResult.",
    //         "",
    //       ];
    //       for (const prefix of candidatePrefixes) {
    //         const altPath = `${prefix}${config.arrayPath}`;
    //         arr =
    //           resolvePath(contextData, altPath) ??
    //           getNestedValue(contextData, altPath);
    //         if (Array.isArray(arr)) break;
    //       }
    //     }
    //     if (!Array.isArray(arr)) {
    //       console.warn(`[ARRAY_FILTER] No array found at ${config.arrayPath}`);
    //       resolvedValue = null;
    //       break;
    //     }

    //     const matches = arr.filter((el: any) => {
    //       return Object.entries(config.filters).every(([key, val]) => {
    //         if (Array.isArray(val)) {
    //           return val.map(String).includes(String(el?.[key]));
    //         }
    //         return String(el?.[key]) === String(val);
    //       });
    //     });

    //     console.log(
    //       `[ARRAY_FILTER] Filter ${JSON.stringify(config.filters)} found ${matches.length} matches`,
    //     );

    //     let item: any = null;
    //     if (matches.length === 1) {
    //       item = matches[0];
    //     } else if (matches.length > 1) {
    //       item = matches.reduce((best: any, curr: any) =>
    //         Number(curr?.[config.returnField] ?? 0) >
    //         Number(best?.[config.returnField] ?? 0)
    //           ? curr
    //           : best,
    //       );
    //     }

    //     resolvedValue = item ? item?.[config.returnField] : null;
    //   } catch (err) {
    //     validator.add({
    //       stage: ValidationStage.GENERATION,
    //       fieldPath,
    //       message: "ARRAY_FILTER failed",
    //       value: inputValue,
    //       meta: err,
    //     });
    //     return null;
    //   }
    //   break;
    // }
    case "ARRAY_FILTER": {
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
        let arr =
          resolvePath(contextData, config.arrayPath) ??
          getNestedValue(contextData, config.arrayPath);

        if (!Array.isArray(arr)) {
          const candidatePrefixes = [
            "insurerResponse.",
            "quoteResponse.",
            "GetQuoteResult.",
            "",
          ];
          for (const prefix of candidatePrefixes) {
            const altPath = `${prefix}${config.arrayPath}`;
            arr =
              resolvePath(contextData, altPath) ??
              getNestedValue(contextData, altPath);
            if (Array.isArray(arr)) break;
          }
        }

        if (!Array.isArray(arr)) {
          console.warn(`[ARRAY_FILTER] No array found at ${config.arrayPath}`);
          resolvedValue = config.valueMap ? (config.valueMapDefault ?? null) : null;
          break;
        }

        // ── FLATTEN FIX ──────────────────────────────────────────────
        // resolvePath fans out across intermediate arrays (e.g. when the
        // path crosses PolicyCoverageList[3 items].PolicyBenefitList),
        // producing an array-of-arrays instead of a flat list of items.
        // ARRAY_FILTER always expects a flat array of filterable objects,
        // so flatten fully and drop any empty/undefined slots left behind.
        if (arr.some((el: any) => Array.isArray(el))) {
          arr = arr
            .flat(Infinity)
            .filter((el: any) => el !== undefined && el !== null);
        }
        // ─────────────────────────────────────────────────────────────

        const matches = arr.filter((el: any) => {
          return Object.entries(config.filters).every(([key, val]) => {
            if (Array.isArray(val)) {
              if (val.map(String).includes(String(el?.[key]))) return true;
              if (key === "id") {
                if (el?.name && val.some((v) => String(v).toLowerCase() === String(el.name).toLowerCase())) return true;
                if (el?.code && val.some((v) => String(v).toLowerCase() === String(el.code).toLowerCase())) return true;
              }
              return false;
            }
            if (String(el?.[key]) === String(val)) return true;
            if (key === "id") {
              if (el?.name && String(val).toLowerCase() === String(el.name).toLowerCase()) return true;
              if (el?.code && String(val).toLowerCase() === String(el.code).toLowerCase()) return true;
            }
            return false;
          });
        });

        console.log(
          `[ARRAY_FILTER] Filter ${JSON.stringify(config.filters)} found ${matches.length} matches`,
        );

        let item: any = null;
        if (matches.length === 1) {
          item = matches[0];
        } else if (matches.length > 1) {
          item = matches.reduce((best: any, curr: any) =>
            Number(curr?.[config.returnField] ?? 0) >
              Number(best?.[config.returnField] ?? 0)
              ? curr
              : best,
          );
        }

        let extractedValue = item ? item?.[config.returnField] : null;

        if (
          (extractedValue === undefined ||
            extractedValue === null ||
            extractedValue === "" ||
            extractedValue === 0) &&
          matches.length > 0
        ) {
          if (config.returnField === "value") {
            extractedValue =
              item?.selectedValue ??
              item?.sumInsured;
          }
          if (
            extractedValue === undefined ||
            extractedValue === null ||
            extractedValue === "" ||
            extractedValue === 0
          ) {
            extractedValue =
              (fieldPath
                ? (resolvePath(contextData, fieldPath) ??
                  getNestedValue(contextData, fieldPath) ??
                  resolvePath(contextData, `workFlowInPut.${fieldPath}`) ??
                  getNestedValue(contextData, `workFlowInPut.${fieldPath}`))
                : null) ??
              (config.fallbackPath
                ? (resolvePath(contextData, config.fallbackPath) ??
                  getNestedValue(contextData, config.fallbackPath))
                : null);
          }
        }

        resolvedValue =
          extractedValue !== undefined &&
            extractedValue !== null &&
            extractedValue !== ""
            ? extractedValue
            : null;

        if (config.valueMap && typeof config.valueMap === "object") {
          const mapped = resolvedValue !== null ? config.valueMap[String(resolvedValue)] : undefined;
          resolvedValue = mapped !== undefined ? mapped : (config.valueMapDefault ?? null);
        }

        if (
          resolvedValue !== null &&
          typeof config.default === "number" &&
          !isNaN(Number(resolvedValue))
        ) {
          resolvedValue = Number(resolvedValue);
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
    }


    case "MULTI_ARRAY_FILTER_SUM": {
      let total = 0;

      for (const filterConfig of config.filterGroups) {
        let arr =
          resolvePath(contextData, filterConfig.arrayPath) ??
          getNestedValue(contextData, filterConfig.arrayPath);

        if (!Array.isArray(arr)) {
          console.warn(
            `[MULTI_ARRAY_FILTER_SUM] No array at ${filterConfig.arrayPath}`,
          );
          continue;
        }

        // ── FLATTEN FIX (same as ARRAY_FILTER) ──────────────────────
        // resolvePath fans out across intermediate arrays (e.g. the path
        // crosses PolicyCoverageList[3 items].PolicyBenefitList), producing
        // an array-of-arrays instead of a flat list of filterable objects.
        if (arr.some((el: any) => Array.isArray(el))) {
          arr = arr
            .flat(Infinity)
            .filter((el: any) => el !== undefined && el !== null);
        }
        // ─────────────────────────────────────────────────────────────

        const matches = arr.filter((el: any) => {
          return Object.entries(filterConfig.filters || {}).every(
            ([key, val]) => {
              if (filterConfig.matchType === "EQUALS") return el?.[key] === val;
              if (filterConfig.matchType === "CONTAINS") {
                return (
                  typeof el?.[key] === "string" &&
                  typeof val === "string" &&
                  el[key].includes(val)
                );
              }
              if (typeof el?.[key] === "string" && typeof val === "string") {
                return new RegExp(val).test(el[key]);
              }
              return false;
            },
          );
        });

        for (const match of matches) {
          let val = Number(match?.[filterConfig.returnField] ?? 0);
          if (isNaN(val)) continue;
          if (filterConfig.applyType === true && match.Type === "Less")
            val = -val;
          if (filterConfig.transformFn?.type === "multiply")
            val = val * (filterConfig.transformFn.factor ?? 1);
          total += val;
        }
      }

      resolvedValue = total;
      break;
    }
    /* =========================
       FILE_TO_BASE64
       Reads file from storage (local/S3) using storageKey
       and returns the binary content as a base64 string.
       Use for insurer APIs that require base64-encoded documents.
    ========================== */
    case "FILE_TO_BASE64": {
      const storageKey =
        (config.sourcePath
          ? (resolvePath(contextData, config.sourcePath) ??
            getNestedValue(contextData, config.sourcePath))
          : null) ?? inputValue;

      if (!storageKey || typeof storageKey !== "string") {
        validator.addSimple(
          ValidationStage.GENERATION,
          "FILE_TO_BASE64: storageKey is missing or invalid",
          fieldPath,
          config,
        );
        return null;
      }

      if (!fileUploadService?.readFileAsBuffer) {
        validator.addSimple(
          ValidationStage.GENERATION,
          "FILE_TO_BASE64: fileUploadService not provided to resolver",
          fieldPath,
          storageKey,
        );
        return null;
      }

      try {
        const buffer = await fileUploadService.readFileAsBuffer(storageKey);
        resolvedValue = buffer.toString("base64");
      } catch (err) {
        validator.addSimple(
          ValidationStage.GENERATION,
          `FILE_TO_BASE64: failed to read file "${storageKey}": ${err.message}`,
          fieldPath,
          storageKey,
        );
        return null;
      }
      break;
    }

    // Changes made for Liberty: generate prefixed UUID request ID for Liberty KYC verification
    case "GENERATE_UNIQUE_REQUEST_ID": {
      const prefix = config.prefix ?? "";
      return `${prefix} ${randomUUID()}`;
    }

    case "MEDICAL_QUESTIONNAIRE_TREE": {
      resolvedValue = await resolveMedicalQuestionnaireTree({
        config,
        contextData: contextData ?? {},
        inputValue,
        grpc,
        validator,
        fieldPath,
      });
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
  return applyTransformFn(resolvedValue, transformFn, contextData);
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

      if (typeof compareValue === "string" && typeof equals === "string") {
        matches = compareValue.toLowerCase().includes(equals.toLowerCase());
      } else if (Array.isArray(compareValue) && typeof equals === "string") {
        matches = compareValue.some(
          (c: any) => typeof c === "string" && c.toLowerCase().includes(equals.toLowerCase())
        );
      }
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
      // Changes made for Liberty: prefer explicit equals over stale inputValue when field is omitted, with case-insensitive IN_ARRAY matching
      const needle = field
        ? (resolvePath(contextData, field) ??
          getNestedValue(contextData, field) ??
          equals)
        : (equals !== undefined ? equals : inputValue);

      let haystack =
        resolvePath(contextData, condition.arrayField) ??
        getNestedValue(contextData, condition.arrayField) ??
        [];

      if (!Array.isArray(haystack)) {
        haystack =
          haystack !== undefined && haystack !== null && haystack !== ""
            ? [haystack]
            : [];
      }

      matches = haystack.some((item: any) => {
        if (item === needle) return true;
        if (typeof item === "string" && typeof needle === "string") {
          return item.trim().toLowerCase() === needle.trim().toLowerCase();
        }
        return false;
      });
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
      // Date-only ISO strings parse as UTC — read back with UTC getters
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

// Changes made for Liberty: dynamic field-level AES encryption transform (e.g. KYC PAN/Aadhaar/DOB)
function encryptAesDynamic(
  rawVal: any,
  options: {
    key?: string;
    keyPath?: string;
    keyEnv?: string;
    iv?: string;
    ivPath?: string;
    ivEnv?: string;
    useKeyAsIv?: boolean;
    algorithm?: string;
    keyLength?: number;
    ivLength?: number;
    padKeyWithZeroes?: boolean;
    outputEncoding?: "base64" | "hex";
    inputEncoding?: BufferEncoding;
    autoPadding?: boolean;
  },
  contextData?: any,
): string | null {
  if (rawVal === undefined || rawVal === null || rawVal === "") {
    return "";
  }
  const text = String(rawVal);
  const keyStr =
    options?.key ||
    (options?.keyPath && contextData
      ? (resolvePath(contextData, options.keyPath) ??
        getNestedValue(contextData, options.keyPath))
      : undefined) ||
    (options?.keyEnv ? process.env[options.keyEnv] : undefined);

  if (!keyStr || typeof keyStr !== "string") {
    return null;
  }

  const algorithm = (options?.algorithm || "aes-256-cbc").toLowerCase();
  const keyLength =
    options?.keyLength ||
    (algorithm.includes("256") ? 32 : algorithm.includes("192") ? 24 : 16);
  const ivLength = options?.ivLength || 16;
  const inputEncoding: BufferEncoding = (options?.inputEncoding as BufferEncoding) || "utf8";

  const keyBuf = Buffer.alloc(keyLength, 0);
  const srcKey = Buffer.from(keyStr, inputEncoding);
  srcKey.copy(keyBuf, 0, 0, Math.min(srcKey.length, keyLength));

  let ivBuf: Buffer;
  const ivStr =
    options?.iv ||
    (options?.useKeyAsIv ? keyStr : undefined) ||
    (options?.ivPath && contextData
      ? (resolvePath(contextData, options.ivPath) ??
        getNestedValue(contextData, options.ivPath))
      : undefined) ||
    (options?.ivEnv ? process.env[options.ivEnv] : undefined);

  if (algorithm.includes("ecb")) {
    ivBuf = Buffer.alloc(0);
  } else if (ivStr) {
    ivBuf = Buffer.alloc(ivLength, 0);
    const srcIv = Buffer.from(String(ivStr), inputEncoding);
    srcIv.copy(ivBuf, 0, 0, Math.min(srcIv.length, ivLength));
  } else {
    ivBuf = Buffer.alloc(ivLength, 0);
  }

  try {
    const cipher = crypto.createCipheriv(
      algorithm,
      keyBuf,
      algorithm.includes("ecb") ? null : ivBuf,
    );
    if (options?.autoPadding !== undefined) {
      cipher.setAutoPadding(options.autoPadding);
    }
    const outEnc = options?.outputEncoding || "base64";
    let enc = cipher.update(text, inputEncoding, outEnc);
    enc += cipher.final(outEnc);
    return enc;
  } catch (err) {
    console.error("[encryptAesDynamic ERROR]", err);
    return null;
  }
}

/* =========================
   ISO DATETIME FORMATTER
   Output: "2018-01-09T00:00:00"
   Accepts: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, YYYY-MM-DDTHH:mm:ss,
            "YYYY-MM-DD HH:mm:ss", "DD/MM/YYYY HH:mm:ss", Date, moment
   Uses moment parsing, so there is no UTC/local timezone shift.
========================== */
function formatIsoDateTime(
  value: any,
  options?: { keepTime?: boolean; format?: string },
): string | null {
  if (!value) return null;

  const outFormat = options?.format ?? "YYYY-MM-DD[T]HH:mm:ss";

  const m = moment.isMoment(value)
    ? value.clone()
    : value instanceof Date
      ? moment(value)
      : moment(
        String(value).trim(),
        [
          "DD/MM/YYYY",
          "DD-MM-YYYY",
          "YYYY-MM-DD",
          "YYYY-MM-DDTHH:mm:ss",
          "YYYY-MM-DD HH:mm:ss",
          "DD/MM/YYYY HH:mm:ss",
        ],
        true, // strict: bad input returns invalid instead of being guessed
      );

  if (!m.isValid()) return null;

  // Default: force midnight -> 2018-01-09T00:00:00
  if (!options?.keepTime) m.startOf("day");

  return m.format(outFormat);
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
    keepTime?: boolean;
    key?: string;
    keyPath?: string;
    keyEnv?: string;
    iv?: string;
    ivPath?: string;
    ivEnv?: string;
    useKeyAsIv?: boolean;
    algorithm?: string;
    keyLength?: number;
    ivLength?: number;
    outputEncoding?: "base64" | "hex";
  },
  contextData?: any,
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
      const end = transformFn.end ?? transformFn.limit ?? transformFn.length;
      return end !== undefined ? strVal.slice(start, end) : strVal.slice(start);
    }
    // Changes made for Liberty: preserve complete words when truncating long corporate names for Liberty payment form
    case "liberty_word_slice": {
      if (value === undefined || value === null) return value;
      const strVal = String(value);
      const start = transformFn.start ?? 0;
      const end = transformFn.end ?? transformFn.limit ?? transformFn.length ?? 30;
      const sliced = strVal.slice(start, end);
      if (strVal.length > end) {
        const nextChar = strVal[end];
        if (nextChar && !/\s/.test(nextChar)) {
          const lastSpace = sliced.lastIndexOf(" ");
          if (lastSpace > 0) return sliced.slice(0, lastSpace).trim();
        }
        return sliced.trim();
      }
      return sliced;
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
    // NEW: "2018-01-09T00:00:00" style output
    case "date_iso_datetime":
      return formatIsoDateTime(value, {
        keepTime: transformFn.keepTime,
        format: transformFn.format,
      });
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
    case "encrypt_aes":
    case "encrypt_aes_256_cbc":
    case "aes_encrypt":
    case "encrypt": {
      if (value === undefined || value === null || value === "") return value;
      const enc = encryptAesDynamic(value, transformFn as any, contextData);
      return enc !== null ? enc : value;
    }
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
    // ✅ Try DD/MM/YYYY (with or without time)
    const matchSlash = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    const matchDash = value.match(/^(\d{1,2})-(\d{1,2})-(\d{4})/);
    if (matchSlash) {
      const day = parseInt(matchSlash[1], 10);
      const month = parseInt(matchSlash[2], 10) - 1;
      const year = parseInt(matchSlash[3], 10);
      date = new Date(year, month, day);
    }
    // ✅ Try DD-MM-YYYY (with or without time)
    else if (matchDash) {
      const day = parseInt(matchDash[1], 10);
      const month = parseInt(matchDash[2], 10) - 1;
      const year = parseInt(matchDash[3], 10);
      date = new Date(year, month, day);
    }
    // ✅ Try YYYY-MM-DD (ISO)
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
