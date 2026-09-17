import { v4 as uuidv4 } from "uuid";
import axios from "axios";
import * as crypto from "crypto";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { ValidationHandler } from "../../validation-handler/validation.handler";
import { ValidationStage } from "../../validation-handler/validation.types";
import { getValue as getNestedValue } from "../utils/path-utils";
import moment from "moment";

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
        // Strip [*] notation before resolving — resolvePath handles fan-out automatically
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
        const rows = Array.isArray(resolver.params)
          ? buildParamRows(
            resolver.params,
            resolver.payloadKeys,
            resolver.payloadKey,
            contextData,
            inputValue,
          )
          : [{}];

        const rowResults: any[] = [];
        for (const row of rows) {
          const res = await cachedGrpc(resolver.service, resolver.method, row);
          rowResults.push(
            resolver.responseKey ? res?.[resolver.responseKey] : res,
          );
        }

        resolvedValue = normalise(rowResults);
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

        if (!isLikelyBase64Document(rawBase64)) {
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

        if (!isLikelyBase64Document(rawBase64)) {
          console.warn(
            `[uploadBase64Document] No usable base64 payload found for fieldPath="${fieldPath}" — skipping upload`,
          );
          resolvedValue = null;
          break;
        }

        console.log(
          `[uploadBase64Document] Resolved base64 payload for fieldPath="${fieldPath}", length=${rawBase64.trim().length} chars`,
        );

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
          const proposalNumber =
            resolvePath(contextData, "proposalNumber") ??
            getNestedValue(contextData, "proposalNumber") ??
            resolvePath(contextData, "proposalNo") ??
            getNestedValue(contextData, "proposalNo") ??
            resolvePath(contextData, "policyNumber") ??
            getNestedValue(contextData, "policyNumber") ??
            resolvePath(contextData, "orderId") ??
            getNestedValue(contextData, "orderId") ??
            resolvePath(contextData, "transactionId") ??
            getNestedValue(contextData, "transactionId");

          const extension = config.extension || "pdf";
          const filename = proposalNumber
            ? `${proposalNumber}.${extension}`
            : config.fileName || `policy_${Date.now()}.${extension}`;
          const pathEnvKey = config.pathEnvKey || "UPLOAD_INS_LEADS_POL_DOC";
          const mimeType = config.mimeType || "application/pdf";

          const cleanBase64 = rawBase64.includes(";base64,")
            ? rawBase64.split(";base64,").pop()!
            : rawBase64;
          const buffer = Buffer.from(cleanBase64, "base64");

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
          );

          resolvedValue = uploadResult?.url || null;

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
          validator.addSimple(
            ValidationStage.GENERATION,
            `uploadBase64Document: failed to upload document: ${err.message}`,
            fieldPath,
            config,
          );
          resolvedValue = null;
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

          selectedCover = coversArray.find(
            (c: any) => c?.addonId === addonId || c?.gAddonId === addonId,
          ) ?? null;
        }

        const fallbackValue = config.defaultValue ?? null;

        if (!selectedCover) {
          resolvedValue = fallbackValue;
          break;
        }

        if (!gInsurerId || !grpc) {
          resolvedValue =
            selectedCover.selectedValue !== undefined
              ? String(selectedCover.selectedValue)
              : fallbackValue;
          break;
        }

        try {
          const insurerAddonRes: any = await grpc
            .verify(
              "motor_insurer",
              "GetInsurerAddons",
              { gAddonId: addonId, gInsurerId },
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
            selectedCover.selectedValue !== undefined &&
            configObj?.valueMapping?.[selectedCover.selectedValue] !== undefined
          ) {
            resolvedValue = String(
              configObj.valueMapping[selectedCover.selectedValue],
            );
          } else if (selectedCover.selectedValue !== undefined) {
            resolvedValue = String(selectedCover.selectedValue);
          } else if (configObj?.benefitCode) {
            resolvedValue = String(configObj.benefitCode);
          } else if (configObj?.defaultValue !== undefined) {
            resolvedValue = String(configObj.defaultValue);
          } else {
            resolvedValue = fallbackValue ?? "Y";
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

        if (!gInsurerId || !grpc) {
          resolvedValue = null;
          break;
        }

        try {
          // Resolve the member's base sum insured dynamically
          let memberSI = "0";
          const siUuid = contextData?.memberDetails?.applicableSumInsured;
          if (siUuid && grpc) {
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
          }

          const coverageMap = new Map<
            string,
            { benefits: any[]; siField?: string }
          >();

          for (const item of coversArray) {
            const addonId = item.addonId;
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

            if (configObj?.coverageGroup && configObj?.benefitCode) {
              const group = configObj.coverageGroup;
              const benefit = configObj.benefitCode;
              const siField = configObj.sumInsuredField; // Configurable SI field (e.g., DIYHospizSI)

              if (!coverageMap.has(group)) {
                coverageMap.set(group, { benefits: [], siField });
              }
              coverageMap
                .get(group)!
                .benefits.push({ ProductElementCode: benefit });
            }
          }

          // Ensure default HOSPIZ benefits are always present
          if (!coverageMap.has("HOSPIZ")) {
            coverageMap.set("HOSPIZ", {
              benefits: [
                { ProductElementCode: "AME_BEN" },
                { ProductElementCode: "NHV_PRHO" },
                { ProductElementCode: "NHV_POHO" },
                { ProductElementCode: "NHV_DCT" },
                { ProductElementCode: "ASAN_B04" },
                { ProductElementCode: "NHV_DH" },
                { ProductElementCode: "CBONUS" },
                { ProductElementCode: "BA_SURGERY" },
              ],
              siField: "DIYHospizSI",
            });
          }

          const coverageList: any[] = [];
          for (const [group, data] of coverageMap.entries()) {
            const coverageObj: any = {
              ProductElementCode: group,
              PolicyBenefitList: data.benefits,
            };

            // Dynamically inject the SI field if the addon config specifies it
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

      /* -------------------------------------------------------
         buildCholaMotorPaymentMsg

         Constructs the BillDesk pipe-delimited msg parameter for
         Chola Motor payment and appends an HMAC-SHA256 checksum.

         env vars used:
           PAYMENT_REDIRECT_URL             – frontend redirect URL
           CHOLA_MOTOR_PAYMENT_CHECKSUM_KEY – HMAC-SHA256 secret
           CHOLA_BILLDESK_URL               – BillDesk gateway base URL

         config options:
           fields.<key>  – contextData path OR literal "NA" for each
                           of the 20 pipe fields (before redirectUrl).
           returnType    – "fullUrl" (default) | "msgOnly" | "checksumOnly"
           contextKey    – key under which to store the full URL in
                           contextData (default: "cholaPaymentUrl")

         Expected pipe field order (21 segments, matches Chola UAT):
           [0]  merchantId        e.g. CHMSGIUAT1
           [1]  txnRef            e.g. PY000000186881
           [2]  txnDate           e.g. NA
           [3]  amount            e.g. 24640.00
           [4]  na1               NA
           [5]  na2               NA
           [6]  na3               NA
           [7]  currency          INR
           [8]  na4               NA
           [9]  returnType2       R
           [10] merchantIdLower   e.g. chmsgiuat1
           [11] na5               NA
           [12] na6               NA
           [13] paymentMode       F
           [14] na7               NA
           [15] na8               NA
           [16] na9               NA
           [17] na10              NA
           [18] na11              NA
           [19] na12              NA
           [20] redirectUrl       ← from PAYMENT_REDIRECT_URL env
           then  |  <HMAC-SHA256 checksum>
      ------------------------------------------------------- */
      if (formula === "buildCholaMotorPaymentMsg") {
        try {
          // ── Helper: resolve a single field value ──────────────────────
          const resolveField = (pathOrLiteral: string): string => {
            if (!pathOrLiteral || pathOrLiteral === "NA") return "NA";
            // If it looks like a context path (contains a dot or camelCase key),
            // try resolving against contextData first; fall back to literal.
            const fromCtx =
              resolvePath(contextData, pathOrLiteral) ??
              getNestedValue(contextData, pathOrLiteral);
            return fromCtx !== undefined && fromCtx !== null
              ? String(fromCtx)
              : pathOrLiteral; // treat as static literal
          };

          // ── Field defaults (all configurable via config.fields) ───────
          const f = config.fields ?? {};

          // ── Helper: resolve & format amount as 2 decimal places ───────
          const resolveAmount = (pathOrLiteral: string): string => {
            const raw = resolveField(pathOrLiteral);
            const num = parseFloat(raw);
            return !isNaN(num) ? num.toFixed(2) : raw;
          };

          const segments: string[] = [
            resolveField(f.merchantId ?? "CHMSGIUAT1"),
            resolveField(f.txnRef ?? "payment_id"),
            resolveField(f.txnDate ?? "NA"),
            resolveAmount(f.amount ?? "total_amount"),
            resolveField(f.na1 ?? "NA"),
            resolveField(f.na2 ?? "NA"),
            resolveField(f.na3 ?? "NA"),
            resolveField(f.currency ?? "INR"),
            resolveField(f.na4 ?? "NA"),
            resolveField(f.returnType2 ?? "R"),
            resolveField(f.merchantIdLower ?? "chmsgiuat1"),
            resolveField(f.na5 ?? "NA"),
            resolveField(f.na6 ?? "NA"),
            resolveField(f.paymentMode ?? "F"),
            resolveField(f.na7 ?? "NA"),
            resolveField(f.na8 ?? "NA"),
            resolveField(f.na9 ?? "NA"),
            resolveField(f.na10 ?? "NA"),
            resolveField(f.na11 ?? "NA"),
            resolveField(f.na12 ?? "NA"),
            resolveField(f.na13 ?? "NA"),
          ];

          // ── Redirect URL (constructed dynamically from CALLBACK_BASE_URL) ────────
          const callbackBase =
            process.env.CALLBACK_BASE_URL ||
            process.env.ORCHESTRATION_BASE_URL ||
            process.env.CALLBACK_URL;
          const resolvedCode = (
            contextData.insurerCode ||
            contextData.companyCode ||
            contextData.insurer ||
            "CM"
          ).toUpperCase();

          if (!callbackBase) {
            throw new Error(
              `Backend payment callback URL is not configured. Please set CALLBACK_BASE_URL in environment.`,
            );
          }

          const cleanBase = callbackBase.replace(/\/$/, "");
          const redirectUrl = cleanBase.includes("/api/v1/webhook")
            ? `${cleanBase}/${resolvedCode}/payment/callback`
            : `${cleanBase}/api/v1/webhook/${resolvedCode}/payment/callback`;

          segments.push(redirectUrl);

          // ── Build raw pipe-delimited message ─────────────────────────
          const rawMessage = segments.join("|");

          // ── HMAC-SHA256 checksum ─────────────────────────────────────
          const checksumKey =
            process.env.CHOLA_MOTOR_PAYMENT_CHECKSUM_KEY ??
            config.checksumKey ??
            "";

          if (!checksumKey) {
            validator.addSimple(
              ValidationStage.GENERATION,
              "buildCholaMotorPaymentMsg: CHOLA_MOTOR_PAYMENT_CHECKSUM_KEY env var is not set",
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
            process.env.CHOLA_BILLDESK_URL ??
            config.billdeskBaseUrl ??
            "https://uat1.billdesk.com/pgidsk/PGIMerchantPayment";

          const fullUrl = `${billdeskBase}?msg=${msgParam}`;

          // ── Persist full URL into contextData for downstream steps ────
          const contextKey = config.contextKey ?? "cholaPaymentUrl";
          if (contextData) {
            contextData[contextKey] = fullUrl;
            contextData["cholaPaymentMsg"] = msgParam;
            contextData["cholaPaymentChecksum"] = checksum;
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
            `buildCholaMotorPaymentMsg failed: ${err.message}`,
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
          const joined = structuredMessages
            .map((m: any) => (typeof m === "string" ? m : m?.message))
            .filter((m: any) => typeof m === "string" && m.trim() !== "")
            .join("; ");
          if (joined) {
            resolvedValue = joined;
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

        let matchedTenure = tenureOptions.find(
          (t: any) => isTenureMatch(t.policyTenure, requestedTenure),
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

        let matchedTenure = tenureOptions.find(
          (t: any) => isTenureMatch(t.policyTenure, requestedTenure),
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

        let matchedTenure = tenureOptions.find(
          (t: any) => isTenureMatch(t.policyTenure, requestedTenure),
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

      if (formula === "buildCanonicalGHICovers") {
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

        if (!Array.isArray(rawMembers) || rawMembers.length === 0) {
          resolvedValue = [];
          break;
        }

        const coversMap = new Map<string, any>();
        rawMembers.forEach((member: any) => {
          if (Array.isArray(member.covers)) {
            member.covers.forEach((c: any) => {
              if (!coversMap.has(c.coverCode)) {
                coversMap.set(c.coverCode, {
                  coverCode: c.coverCode,
                  coverName: c.coverName || c.coverCode,
                });
              }
            });
          }
        });

        resolvedValue = Array.from(coversMap.values());
        break;
      }

      if (formula === "buildCanonicalGHIMembers") {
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

        if (!Array.isArray(rawMembers) || rawMembers.length === 0) {
          resolvedValue = [];
          break;
        }

        resolvedValue = rawMembers.map((member: any, index: number) => {
          const details = Array.isArray(member.memberDetails)
            ? member.memberDetails[0]
            : member.memberDetails;

          if (!details) return { memberId: String(index) };

          return {
            memberId: String(details.memberId ?? index),
            relationship: details.relationship ?? "",
            age: details.age ? Number(details.age) : 0,
            gender: details.gender ?? "",
            dateOfBirth: details.dateOfBirth ?? "",
            riskClass: details.riskClass ?? "",
            deductibleOptions: details.deductibleOptions ?? "NA",
            deductiblePerClaim: details.deductiblePerClaim ?? "NA",
            applicableSumInsured: details.applicableSumInsured
              ? Number(details.applicableSumInsured)
              : 0,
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

        if (!expiryRaw) {
          resolvedValue = moment().format(fmt);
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
          ? moment().format(fmt)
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

        let sourcePath;
        if (coverCode === "SAOD") {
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

      // if (formula === 'buildAddonsArray') {
      //   // ── 1. Merge all fields (addon + coverage) ──
      //   const toSafeArray = (val: any): any[] => (Array.isArray(val) ? val : []);

      //   const fields = [
      //     ...(config.addonFields ?? []),
      //     ...(config.coverageFields ?? []),
      //     ...(config.discountFields ?? []),
      //   ];

      //   const userSelectedIds = new Set(
      //     [
      //       ...toSafeArray(resolvePath(contextData, 'addons') ?? getNestedValue(contextData, 'addons')),
      //       ...toSafeArray(resolvePath(contextData, 'coverages') ?? getNestedValue(contextData, 'coverages')),
      //       ...toSafeArray(resolvePath(contextData, 'discounts') ?? getNestedValue(contextData, 'discounts')),
      //     ].map((i: any) => i?.id)
      //   );
      //   // ── 3. Meta maps ──
      //   const gInsurerId =
      //     resolvePath(contextData, 'gInsurerId') ??
      //     getNestedValue(contextData, 'gInsurerId');

      //   const getMetaMap = (byInsurerKey: string, fallbackKey: string) => {
      //     const byInsurer =
      //       resolvePath(contextData, byInsurerKey) ??
      //       getNestedValue(contextData, byInsurerKey) ??
      //       {};
      //     const list =
      //       (gInsurerId && byInsurer[gInsurerId]) ||
      //       resolvePath(contextData, fallbackKey) ||
      //       getNestedValue(contextData, fallbackKey) ||
      //       [];
      //     return new Map(list.map((x: any) => [x.id, x.isAvailable]));
      //   };

      //   const coverageMetaMap = getMetaMap('coverageMetaByInsurer', 'resolvedCoverageMeta');
      //   const addonMetaMap = getMetaMap('addonMetaByInsurer', 'resolvedAddonMeta');
      //   const discountMetaMap = getMetaMap('discountMetaByInsurer', 'resolvedDiscountMeta');
      //   const getAvailability = (id: string) => {
      //     if (coverageMetaMap.has(id)) return coverageMetaMap.get(id)!;
      //     if (addonMetaMap.has(id)) return addonMetaMap.get(id)!;
      //     if (discountMetaMap.has(id)) return discountMetaMap.get(id)!;
      //     return true;
      //   };

      //   // ── 4. Premium extractor ──
      //   const getPremium = async (entry: any) => {
      //     try {
      //       let raw: any = null;
      //       if (entry.resolver) {
      //         raw = await resolveBySourceType(
      //           null,
      //           entry.resolver,
      //           grpc,
      //           validator,
      //           `${fieldPath}.${entry.name}`,
      //           contextData,
      //           fileUploadService,
      //         );
      //       } else {
      //         raw =
      //           resolvePath(contextData, entry.premiumField || entry.sourcePath) ??
      //           getNestedValue(contextData, entry.premiumField || entry.sourcePath);
      //       }
      //       if (!raw && raw !== 0) return null;
      //       const num =
      //         typeof raw === 'string'
      //           ? Number(raw.replace(/[^0-9.-]+/g, ''))
      //           : Number(raw);
      //       return isNaN(num) ? null : num;
      //     } catch {
      //       return null;
      //     }
      //   };

      //   // ── 5. Map fields and resolve ──
      //   const results = await Promise.all(
      //     fields.map(async (entry: any) => {
      //       // If no id, always include (don't gate on userSelectedIds)
      //       const hasId = entry.id !== undefined && entry.id !== null;

      //       if (hasId && !userSelectedIds.has(entry.id)) return null;

      //       let isAvailable = hasId ? getAvailability(entry.id) : true;

      //       const premium = isAvailable ? await getPremium(entry) : null;

      //       if (!premium || premium === 0) {
      //         isAvailable = false;
      //       }

      //       if (!hasId && isAvailable === false) {
      //         return null;
      //       } else {
      //         return {
      //           ...(hasId && { id: entry.id }),
      //           name: entry.name,
      //           premium,
      //           isAvailable,
      //           ...(entry.status !== undefined && { status: entry.status }),
      //         };
      //       }
      //     })
      //   );

      //   resolvedValue = results.filter(Boolean);
      //   break;
      // }
      //       if (formula === 'buildAddonsArray') {
      //   // ── 1. Merge all fields (addon + coverage) ──
      //   const toSafeArray = (val: any): any[] => (Array.isArray(val) ? val : []);

      //   const fields = [
      //     ...(config.addonFields ?? []),
      //     ...(config.coverageFields ?? []),
      //     ...(config.discountFields ?? []),
      //   ];

      //   const userSelectedIds = new Set(
      //     [
      //       ...toSafeArray(resolvePath(contextData, 'addons') ?? getNestedValue(contextData, 'addons')),
      //       ...toSafeArray(resolvePath(contextData, 'coverages') ?? getNestedValue(contextData, 'coverages')),
      //       ...toSafeArray(resolvePath(contextData, 'discounts') ?? getNestedValue(contextData, 'discounts')),
      //     ].map((i: any) => i?.id).filter(Boolean)
      //   );

      //   // ── 3. Meta maps ──
      //   const gInsurerId =
      //     resolvePath(contextData, 'gInsurerId') ??
      //     getNestedValue(contextData, 'gInsurerId');

      //   const getMetaMap = (byInsurerKey: string, fallbackKey: string) => {
      //     const byInsurer =
      //       resolvePath(contextData, byInsurerKey) ??
      //       getNestedValue(contextData, byInsurerKey) ??
      //       {};
      //     const list =
      //       (gInsurerId && byInsurer[gInsurerId]) ||
      //       resolvePath(contextData, fallbackKey) ||
      //       getNestedValue(contextData, fallbackKey) ||
      //       [];
      //     return new Map(list.map((x: any) => [x.id, x.isAvailable]));
      //   };

      //   const coverageMetaMap = getMetaMap('coverageMetaByInsurer', 'resolvedCoverageMeta');
      //   const addonMetaMap = getMetaMap('addonMetaByInsurer', 'resolvedAddonMeta');
      //   const discountMetaMap = getMetaMap('discountMetaByInsurer', 'resolvedDiscountMeta');

      //   const getAvailability = (id: string) => {
      //     if (coverageMetaMap.has(id)) return coverageMetaMap.get(id)!;
      //     if (addonMetaMap.has(id)) return addonMetaMap.get(id)!;
      //     if (discountMetaMap.has(id)) return discountMetaMap.get(id)!;
      //     return true;
      //   };

      //   // ── 4. Premium extractor ──
      //   const getPremium = async (entry: any) => {
      //     try {
      //       let raw: any = null;
      //       if (entry.resolver) {
      //         raw = await resolveBySourceType(
      //           null,
      //           entry.resolver,
      //           grpc,
      //           validator,
      //           `${fieldPath}.${entry.name}`,
      //           contextData,
      //           fileUploadService,
      //         );
      //       } else {
      //         raw =
      //           resolvePath(contextData, entry.premiumField || entry.sourcePath) ??
      //           getNestedValue(contextData, entry.premiumField || entry.sourcePath);
      //       }
      //       if (!raw && raw !== 0) return null;
      //       const num =
      //         typeof raw === 'string'
      //           ? Number(raw.replace(/[^0-9.-]+/g, ''))
      //           : Number(raw);
      //       return isNaN(num) ? null : num;
      //     } catch {
      //       return null;
      //     }
      //   };

      //   // ── 5. Map fields and resolve ──
      //   const results = await Promise.all(
      //     fields.map(async (entry: any) => {
      //       // ── HANDLE CONDITIONAL_LOGIC ──
      //       if (entry.sourceType === 'CONDITIONAL_LOGIC' && entry.conditions) {
      //         let result: any = null;

      //         for (const condition of entry.conditions) {
      //           let conditionMet = false;

      //           if (condition.when === 'EQUALS') {
      //             // Try multiple ways to resolve the field value
      //             let fieldValue = resolvePath(contextData, condition.field);
      //             if (fieldValue === undefined) {
      //               fieldValue = getNestedValue(contextData, condition.field);
      //             }
      //             // Try without "contract." prefix
      //             if (fieldValue === undefined) {
      //               const altPath = condition.field.replace(/^contract\./, '');
      //               fieldValue = resolvePath(contextData, altPath) ?? getNestedValue(contextData, altPath);
      //             }
      //             // Try with "insurerResponse." prefix
      //             if (fieldValue === undefined) {
      //               const altPath = `insurerResponse.${condition.field}`;
      //               fieldValue = resolvePath(contextData, altPath) ?? getNestedValue(contextData, altPath);
      //             }

      //             // Compare values
      //             if (typeof fieldValue === 'boolean' && typeof condition.equals === 'boolean') {
      //               conditionMet = fieldValue === condition.equals;
      //             } else if (typeof fieldValue === 'string' && typeof condition.equals === 'string') {
      //               conditionMet = fieldValue.trim() === condition.equals.trim();
      //             } else {
      //               conditionMet = fieldValue === condition.equals;
      //             }
      //           } else if (condition.when === 'DEFAULT') {
      //             conditionMet = true;
      //           }

      //           if (conditionMet && condition.then) {
      //             const thenConfig = condition.then;

      //             if (thenConfig.sourcePath) {
      //               // Get premium from sourcePath
      //               const premium = await getPremium({ sourcePath: thenConfig.sourcePath });
      //               const isAvailable = thenConfig.isAvailable !== undefined ? thenConfig.isAvailable : true;

      //               if (premium !== null && premium > 0 && isAvailable) {
      //                 result = {
      //                   name: entry.name,
      //                   premium: premium,
      //                   isAvailable: true,
      //                 };
      //               } else {
      //                 result = null;
      //               }
      //             } else if (thenConfig.value !== undefined) {
      //               // Direct value provided
      //               result = {
      //                 name: entry.name,
      //                 premium: thenConfig.value,
      //                 isAvailable: thenConfig.isAvailable !== undefined ? thenConfig.isAvailable : false,
      //               };
      //             }
      //             break;
      //           }
      //         }

      //         // Return the result if it has a premium > 0 and is available
      //         if (result && result.isAvailable && result.premium !== null && result.premium !== undefined && result.premium > 0) {
      //           return result;
      //         }
      //         return null;
      //       }

      //       // ── HANDLE REGULAR ENTRIES ──
      //       const hasId = entry.id !== undefined && entry.id !== null;

      //       // Skip if has ID and not selected by user
      //       if (hasId && !userSelectedIds.has(entry.id)) return null;

      //       let isAvailable = hasId ? getAvailability(entry.id) : true;

      //       const premium = isAvailable ? await getPremium(entry) : null;

      //       if (!premium || premium === 0) {
      //         isAvailable = false;
      //       }

      //       if (!hasId && isAvailable === false) {
      //         return null;
      //       } else {
      //         return {
      //           ...(hasId && { id: entry.id }),
      //           name: entry.name,
      //           premium,
      //           isAvailable,
      //           ...(entry.status !== undefined && { status: entry.status }),
      //         };
      //       }
      //     })
      //   );

      //   // Filter out null/undefined and entries with no valid premium
      //   resolvedValue = results.filter((item): item is any =>
      //     item !== null &&
      //     item !== undefined &&
      //     item.premium !== null &&
      //     item.premium !== undefined &&
      //     item.premium > 0
      //   );
      //   break;
      // }
      if (formula === "buildAddonsArray") {
        // ── 1. Merge all fields (addon + coverage) ──
        const toSafeArray = (val: any): any[] =>
          Array.isArray(val) ? val : [];

        const fields = [
          ...(config.addonFields ?? []),
          ...(config.coverageFields ?? []),
          ...(config.discountFields ?? []),
        ];

        const userSelectedIds = new Set(
          [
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
          ]
            .map((i: any) => i?.id)
            .filter(Boolean),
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
                    const isAvailable =
                      thenConfig.isAvailable !== undefined
                        ? thenConfig.isAvailable
                        : true;

                    // Always include the result, even if premium is 0 or isAvailable is false
                    result = {
                      name: entry.name,
                      premium: premium !== null ? premium : 0,
                      isAvailable: isAvailable,
                    };
                  } else if (thenConfig.value !== undefined) {
                    // Direct value provided
                    result = {
                      name: entry.name,
                      premium: thenConfig.value,
                      isAvailable:
                        thenConfig.isAvailable !== undefined
                          ? thenConfig.isAvailable
                          : false,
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
            if (hasId && !userSelectedIds.has(entry.id)) return null;

            let isAvailable = hasId ? getAvailability(entry.id) : true;

            const premium = isAvailable ? await getPremium(entry) : null;

            // Always include the entry, even if isAvailable is false or premium is 0
            // But only if it has an ID or is a conditional logic entry
            if (!hasId) {
              // For entries without ID, only include if they are available
              if (isAvailable === false) return null;
              if (premium === null || premium === 0) return null;
            }

            return {
              ...(hasId && { id: entry.id }),
              name: entry.name,
              premium: premium !== null ? premium : 0,
              isAvailable: isAvailable,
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
                const baseBenefit: any = { ProductElementCode: baseCode };
                if (baseCode === "B00811") {
                  const cpaYear = resolvePath(contextData, "cpaYear") ?? 1;
                  baseBenefit.NumberOfYears = String(cpaYear);

                  // Inject Nominee details directly into the PA benefit
                  const nomineeName = resolvePath(contextData, "nomineeFirstName") ?? resolvePath(contextData, "nomineeName");
                  const nomineeAge = resolvePath(contextData, "nomineeAge");
                  const nomineeRel = resolvePath(contextData, "nomineeRelationship");

                  baseBenefit.NomineeName = nomineeName || "Nominee";
                  baseBenefit.NomineeAge = nomineeAge ? String(nomineeAge) : "30";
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
                      resolvePath(contextData, "registrationDate") || undefined;
                    benefitPayload.ManufacturerSellingPrice = cov.value
                      ? Number(cov.value)
                      : undefined;
                  }

                  if (
                    ["B00817", "B00818", "B00821", "B00822"].includes(
                      mappedCodeStr,
                    )
                  ) {
                    benefitPayload.CountCCC = 1;
                  }

                  if (["B00820", "B00821", "B00822"].includes(mappedCodeStr)) {
                    benefitPayload.SumInsured = cov.value
                      ? Number(cov.value)
                      : undefined;
                  }

                  if (mappedCodeStr === "B00820") {
                    const nomineeName = resolvePath(contextData, "nomineeFirstName") ?? resolvePath(contextData, "nomineeName");
                    const nomineeAge = resolvePath(contextData, "nomineeAge");
                    benefitPayload.NomineeName = nomineeName || "Nominee"; // Fallback
                    benefitPayload.NomineeAge = nomineeAge ? String(nomineeAge) : "30"; // Fallback
                    benefitPayload.NomineeRelToProposer = "60"; // Hardcoded as requested

                    // Optional PA Named also needs Name and Age of the named person
                    benefitPayload.Name = resolvePath(contextData, "firstName") ?? "Insured";
                    benefitPayload.Age = resolvePath(contextData, "age") ?? 30;
                  }

                  benefits.push(benefitPayload);
                }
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
                  SumInsured: cov.value ? Number(cov.value) : undefined,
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

      if (formula === "buildSBIGroupedCoverages") {
        const businessType =
          resolvePath(contextData, "businessKeyName") ??
          getNestedValue(contextData, "businessKeyName");

        const isBundled = businessType === "New Business";

        const policyType =
          resolvePath(contextData, "policyTypeKeyName") ??
          getNestedValue(contextData, "policyTypeKeyName");
        const coverCode =
          resolvePath(contextData, "coverCode") ??
          resolvePath(contextData, "cover") ??
          getNestedValue(contextData, "coverCode") ??
          getNestedValue(contextData, "cover");

        const isSAOD = policyType === "Standalone Own Damage" || coverCode === "SAOD";
        const isSATP = policyType === "Third Party Liability" && !isBundled;

        let effectiveMoment: moment.Moment;

        if (isBundled) {
          // New Business — base effective date off registrationDate, as before
          const reg =
            resolvePath(contextData, "registrationDate") ??
            getNestedValue(contextData, "registrationDate");

          effectiveMoment = moment(reg, ["DD/MM/YYYY", "YYYY-MM-DD", "YYYY-MM-DDTHH:mm:ss"]);
          if (!effectiveMoment.isValid()) {
            effectiveMoment = moment().startOf("day");
          }
        } else {
          // Renewal — base effective date off odExpiryDate/tpExpiryDate depending on policy type
          console.log(coverCode, "coverrrr");
          console.log(contextData, "contextDatacontextData");

          const sourcePath = isSAOD ? "odExpiryDate" : "tpExpiryDate";
          console.log(sourcePath, "sourcePathhhh");

          const expiryRaw =
            resolvePath(contextData, sourcePath) ??
            getNestedValue(contextData, sourcePath);

          if (expiryRaw) {
            const expiryMoment = moment(expiryRaw, [
              "DD/MM/YYYY",
              "YYYY-MM-DD",
              "YYYY-MM-DDTHH:mm:ss",
            ]);
            if (expiryMoment.isValid()) {
              const isPast = expiryMoment.clone().startOf("day").isBefore(moment().startOf("day"));
              effectiveMoment = isPast
                ? moment().add(0, "days").startOf("day")
                : expiryMoment.clone().add(1, "days").startOf("day");
            } else {
              effectiveMoment = moment().add(1, "days").startOf("day");
            }
          } else {
            effectiveMoment = moment().add(1, "days").startOf("day");
          }
        }

        const effectiveDateStr = effectiveMoment.format("YYYY-MM-DDTHH:mm:ss");

        // Expiry Dates
        // OD is always a 1-year term, regardless of business type
        const odExpiryDateStr = effectiveMoment.clone().add(1, "years").subtract(1, "days")
          .format("YYYY-MM-DDT23:59:59");

        // TP: 3 years for a new bundled policy, 1 year for a renewal — not 0
        const durationYears = isBundled ? 3 : 1;
        const tpExpiryDateStr = effectiveMoment.clone().add(durationYears, "years").subtract(1, "days")
          .format("YYYY-MM-DDT23:59:59");

        // Ex Showroom Price
        const exShowroomPrice =
          resolvePath(contextData, "vehicleDetails.exShowroomPrice") ??
          getNestedValue(contextData, "vehicleDetails.exShowroomPrice") ??
          resolvePath(contextData, "exShowroomPrice") ??
          getNestedValue(contextData, "exShowroomPrice") ??
          "0";

        // Nominee Details
        const nomineeName = resolvePath(contextData, "nomineeFirstName") ?? resolvePath(contextData, "nomineeName") ?? "";
        const nomineeAge = resolvePath(contextData, "nomineeAge") ?? "";
        const nomineeDOB = resolvePath(contextData, "nomineeDOB") ?? "";
        const nomineeRel = resolvePath(contextData, "nomineeRelationship") ?? "";

        const coveragesResult: any[] = [];

        // 1) Own Damage C101064 — never for SATP (Third Party Liability renewal)
        if (!isSATP) {
          coveragesResult.push({
            ProductElementCode: "C101064",
            EffectiveDate: effectiveDateStr,
            ExpiryDate: odExpiryDateStr,
            PolicyBenefitList: [
              { ProductElementCode: "B00002" }
            ]
          });
        }

        // 2) Third Party C101065 — never for pure SAOD
        if (!isSAOD) {
          coveragesResult.push({
            ProductElementCode: "C101065",
            EffectiveDate: effectiveDateStr,
            ExpiryDate: tpExpiryDateStr,
            PolicyBenefitList: [
              { ProductElementCode: "B00009", SumInsured: 750000 },
              { ProductElementCode: "B00008", SumInsured: 9999999 },
              { ProductElementCode: "B00013" }
            ]
          });
        }

        // 3) PA Cover C101066 — NOT applicable to Stand-alone OD (per SBIG-PA-Validation-B1053:
        // "Only OD & Selected Addon Covers are Applicable for Policy Type-Stand-alone OD")
        if (!isSAOD) {
          coveragesResult.push({
            ProductElementCode: "C101066",
            EffectiveDate: effectiveDateStr,
            ExpiryDate: tpExpiryDateStr,
            PolicyBenefitList: [
              {
                ProductElementCode: "B00015",
                SumInsured: 1500000,
                NomineeName: nomineeName,
                NomineeRelToProposer: String(nomineeRel),
                NomineeDOB: nomineeDOB,
                NomineeAge: Number(nomineeAge)
              },
              {
                ProductElementCode: "B00016",
                SumInsuredPerUnit: Number(
                  resolvePath(contextData, "vehicleDetails.unnamedPassengerPaAmount") ??
                  getNestedValue(contextData, "vehicleDetails.unnamedPassengerPaAmount") ??
                  10000
                )
              }
            ]
          });
        }

        resolvedValue = coveragesResult;
        break;
      }

      if (formula === "injectNomineeInCoverages") {
        let coverages = resolvePath(contextData, "PolicyCoverageList") ?? getNestedValue(contextData, "PolicyCoverageList");

        // If not found at root, try to find it nested in PolicyObject
        if (!coverages) {
          const policyRiskList = getNestedValue(contextData, "PolicyObject.PolicyLobList[0].PolicyRiskList");
          if (Array.isArray(policyRiskList) && policyRiskList.length > 0) {
            coverages = policyRiskList[0].PolicyCoverageList;
          }
        }

        if (!Array.isArray(coverages)) {
          resolvedValue = coverages;
          break;
        }

        const nomineeName = resolvePath(contextData, "nomineeFirstName") ?? resolvePath(contextData, "nomineeName");
        const nomineeAge = resolvePath(contextData, "nomineeAge");
        const nomineeRel = resolvePath(contextData, "nomineeRelationship");

        const updatedCoverages = coverages.map(cov => {
          if (!cov.PolicyBenefitList || !Array.isArray(cov.PolicyBenefitList)) return cov;

          const newBenefits = cov.PolicyBenefitList.map(benefit => {
            if (benefit.ProductElementCode === "B00811" || benefit.ProductElementCode === "B00820") {
              const updatedBenefit = { ...benefit };
              updatedBenefit.NomineeName = nomineeName || "Nominee"; // Fallback
              updatedBenefit.NomineeAge = nomineeAge ? String(nomineeAge) : "30"; // Fallback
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
            PolicyBenefitList: newBenefits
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

      const baseUrl = envKey
        ? (process.env[envKey] ?? "").replace(/\/$/, "") // strip trailing slash
        : "";

      const resolvedTemplate = baseUrl ? `${baseUrl}${template}` : template;

      resolvedValue = resolvedTemplate.replace(/\{(\w+)\}/g, (_, key) => {
        const sourcePath = params[key] ?? key;
        const val =
          resolvePath(contextData, sourcePath) ??
          getNestedValue(contextData, sourcePath) ??
          "";
        return String(val);
      });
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
          resolvedValue = null;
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
              return val.map(String).includes(String(el?.[key]));
            }
            return String(el?.[key]) === String(val);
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

        resolvedValue = item ? item?.[config.returnField] : null;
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

    // case "MULTI_ARRAY_FILTER_SUM": {
    //   let total = 0;

    //   for (const filterConfig of config.filterGroups) {
    //     const arr =
    //       resolvePath(contextData, filterConfig.arrayPath) ??
    //       getNestedValue(contextData, filterConfig.arrayPath);

    //     if (!Array.isArray(arr)) {
    //       console.warn(
    //         `[MULTI_ARRAY_FILTER_SUM] No array at ${filterConfig.arrayPath}`,
    //       );
    //       continue;
    //     }

    //     const matches = arr.filter((el: any) => {
    //       return Object.entries(filterConfig.filters || {}).every(
    //         ([key, val]) => {
    //           if (filterConfig.matchType === "EQUALS") return el?.[key] === val;
    //           if (filterConfig.matchType === "CONTAINS") {
    //             return (
    //               typeof el?.[key] === "string" &&
    //               typeof val === "string" &&
    //               el[key].includes(val)
    //             );
    //           }
    //           if (typeof el?.[key] === "string" && typeof val === "string") {
    //             return new RegExp(val).test(el[key]);
    //           }
    //           return false;
    //         },
    //       );
    //     });

    //     for (const match of matches) {
    //       let val = Number(match?.[filterConfig.returnField] ?? 0);
    //       if (isNaN(val)) continue;
    //       if (filterConfig.applyType === true && match.Type === "Less")
    //         val = -val;
    //       if (filterConfig.transformFn?.type === "multiply")
    //         val = val * (filterConfig.transformFn.factor ?? 1);
    //       total += val;
    //     }
    //   }

    //   resolvedValue = total;
    //   break;
    // }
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
    // ✅ Try DD/MM/YYYY
    const slashParts = value.split("/");
    if (slashParts.length === 3 && slashParts[2].length === 4) {
      const day = parseInt(slashParts[0], 10);
      const month = parseInt(slashParts[1], 10) - 1;
      const year = parseInt(slashParts[2], 10);
      date = new Date(year, month, day);
    }
    // ✅ Try DD-MM-YYYY (e.g. "30-08-1997")
    else if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
      const [d, m, y] = value.split("-");
      date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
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
