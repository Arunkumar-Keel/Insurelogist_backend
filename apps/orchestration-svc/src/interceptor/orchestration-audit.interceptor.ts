import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Inject,
  NestInterceptor,
} from "@nestjs/common";
import { Observable, throwError } from "rxjs";
import { catchError, tap } from "rxjs/operators";
import { createHash, randomUUID } from "crypto";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** How long to wait for background steps before publishing what we have. */
const WORKFLOW_WAIT_TIMEOUT_MS = 60_000;
const ENTRY_TTL_MS = 10 * 60 * 1000;

/**
 * Set to true if thirdparty_audit.request_id / correlation_id are UUID columns.
 * Real ids like "req-mupi9l96-goseuw71k" are not UUIDs and make the INSERT fail
 * (the old code only worked because it always fell back to randomUUID()).
 * Non-UUID ids are mapped to a deterministic UUID (same input -> same UUID);
 * the original ids are kept inside responsePayload.workflow.
 */
const REQUIRE_UUID_IDS = true;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toDbId(id: string): string {
  if (!REQUIRE_UUID_IDS || UUID_RE.test(id)) return id;
  const h = createHash("sha1").update(id).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const SENSITIVE_KEYS = new Set([
  "authorization",
  "token",
  "accesstoken",
  "refreshtoken",
  "password",
  "secret",
  "apikey",
  "api_key",
  "cookie",
  "x-api-key",
]);

const FAILED_STATUSES = new Set(["FAILED", "FAILURE", "ERROR"]);

function tryParse(value: unknown): any {
  if (typeof value !== "string") return value;
  const t = value.trim();
  if (!t.startsWith("{") && !t.startsWith("[")) return undefined;
  try {
    return JSON.parse(t);
  } catch {
    return undefined;
  }
}

/** Expands nested JSON strings and redacts secrets (Bearer tokens etc). */
function sanitize(value: any, depth = 0): any {
  if (depth > 8 || value === null || value === undefined) return value;
  if (typeof value === "string") {
    const parsed = tryParse(value);
    return parsed !== undefined ? sanitize(parsed, depth + 1) : value;
  }
  if (Array.isArray(value)) return value.map((v) => sanitize(v, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SENSITIVE_KEYS.has(k.toLowerCase())
        ? "[REDACTED]"
        : sanitize(v, depth + 1);
    }
    return out;
  }
  return value;
}

/** Never throws (circular refs, BigInt ...). */
function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(sanitize(value));
  } catch {
    try {
      return String(value);
    } catch {
      return "[unserializable]";
    }
  }
}

function isFailedStatus(status: unknown): boolean {
  return typeof status === "string" && FAILED_STATUSES.has(status.toUpperCase());
}

function toMessage(value: unknown): string | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  return typeof value === "string" ? value : safeStringify(value);
}

/** Works for RpcException, gRPC ServiceError and plain Errors. */
function extractError(error: any): { message: string; code?: unknown } {
  let message: string | undefined;
  if (typeof error?.getError === "function") {
    message = toMessage(error.getError());
  }
  message =
    message ??
    toMessage(error?.details) ??
    toMessage(error?.message) ??
    toMessage(error?.error) ??
    "Orchestration API failed";
  return { message, code: error?.code ?? error?.status };
}

/**
 * Insurers often reply HTTP 200 with the error inside the body
 * (Liberty: { ErrorText: "IDV for first year should be between ..." }).
 */
export function detectInsurerBusinessError(body: any): string | undefined {
  const parsed = tryParse(body) ?? body;
  if (!parsed || typeof parsed !== "object") return undefined;
  for (const key of ["ErrorText", "ErrorMessage", "errorMessage", "error"]) {
    const v = parsed[key];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (v && typeof v === "object") return safeStringify(v);
  }
  return undefined;
}

/* ------------------------------------------------------------------ */
/* Workflow result bus (module-level singleton, no DI / module changes) */
/* ------------------------------------------------------------------ */

export interface WorkflowStepRecord {
  stepCode: string;
  success: boolean;
  error?: string;
  /** Error found inside a "successful" insurer response (HTTP 200 + ErrorText) */
  businessError?: string;
  insurerResponse?: any;
  output?: any;
  recordedAt: string;
}

interface BusEntry {
  steps: Record<string, WorkflowStepRecord>;
  waiters: Array<() => void>;
  ttl: NodeJS.Timeout;
}

const busEntries = new Map<string, BusEntry>();

function busEntry(instanceId: string): BusEntry {
  let e = busEntries.get(instanceId);
  if (!e) {
    const ttl = setTimeout(() => busEntries.delete(instanceId), ENTRY_TTL_MS);
    ttl.unref?.();
    e = { steps: {}, waiters: [], ttl };
    busEntries.set(instanceId, e);
  }
  return e;
}

/**
 * Call this from the step executor after EVERY step (success or failure):
 *
 *   recordWorkflowStep(workflowInstanceId, stepCode, {
 *     success, error, output, insurerResponse,
 *   });
 *
 * The interceptor merges these into the audit row's responsePayload.
 */
export function recordWorkflowStep(
  instanceId: string | undefined,
  stepCode: string,
  result: {
    success: boolean;
    error?: unknown;
    output?: any;
    insurerResponse?: any;
  },
): void {
  if (!instanceId) return;
  const e = busEntry(instanceId);
  e.steps[stepCode] = {
    stepCode,
    success: result.success,
    error: toMessage(result.error),
    businessError:
      detectInsurerBusinessError(result.insurerResponse) ??
      detectInsurerBusinessError(result.output),
    insurerResponse: result.insurerResponse,
    output: result.output,
    recordedAt: new Date().toISOString(),
  };
  e.waiters.slice().forEach((w) => w());
}

/** Resolves when every expected step is recorded, or after timeoutMs. */
async function waitForSteps(
  instanceId: string,
  expectedCodes: string[],
  timeoutMs: number,
): Promise<{ steps: Record<string, WorkflowStepRecord>; timedOut: boolean }> {
  const e = busEntry(instanceId);
  const allDone = () =>
    expectedCodes.length > 0 && expectedCodes.every((c) => !!e.steps[c]);

  let timedOut = false;
  if (!allDone()) {
    timedOut = await new Promise<boolean>((resolve) => {
      const finish = (t: boolean) => {
        clearTimeout(timer);
        e.waiters = e.waiters.filter((w) => w !== check);
        resolve(t);
      };
      const check = () => {
        if (allDone()) finish(false);
      };
      const timer = setTimeout(() => finish(true), timeoutMs);
      timer.unref?.();
      e.waiters.push(check);
    });
  }

  const steps = { ...e.steps };
  clearTimeout(e.ttl);
  busEntries.delete(instanceId);
  return { steps, timedOut };
}

/* ------------------------------------------------------------------ */
/* Interceptor                                                         */
/* ------------------------------------------------------------------ */

type AuditPayload = Parameters<AuditPublisher["logThirdparty"]>[0];

@Injectable()
export class OrchestrationAuditInterceptor implements NestInterceptor {
  constructor(
    private readonly auditPublisher: AuditPublisher,

    @Inject("LOGGER")
    private readonly logger: any,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const start = Date.now();

    const request = context.switchToRpc().getData();

    const handler = context.getHandler()?.name ?? "unknown";
    const controller = context.getClass()?.name ?? "unknown";
    const partnerEndpoint = `${controller}.${handler}`;

    // Real ids live inside the JSON-string fields `metadata` / `workFlowInPut`
    const topMeta = tryParse(request?.metadata) ?? request?.metadata ?? {};
    const input = tryParse(request?.workFlowInPut) ?? request?.workFlowInPut ?? {};
    const inputMeta = input?.metadata ?? {};

    const requestId: string =
      request?.requestId ??
      request?.requestID ??
      topMeta?.requestId ??
      inputMeta?.requestId ??
      request?.correlationId ??
      topMeta?.correlationId ??
      randomUUID();

    const correlationId: string =
      request?.correlationId ??
      request?.correlationID ??
      topMeta?.correlationId ??
      inputMeta?.correlationId ??
      requestId;

    const workflowCode: string | undefined = request?.workflowCode;

    const dbRequestId = toDbId(requestId);
    const dbCorrelationId = toDbId(correlationId);

    const base = {
      partner: "ORCHESTRATION_SVC",
      partnerEndpoint,
      requestId: dbRequestId,
      correlationId: dbCorrelationId,
      sourceService: "orchestration-svc",
      method: "GRPC",
      requestHeaders: {},
      requestPayload: safeStringify(request),
      responseHeaders: {},
      retryCount: 0,
    };

    const publish = (payload: Record<string, any>) => {
      const onFail = (e: any) =>
        this.logger.error(
          {
            action: "ORCHESTRATION_AUDIT_PUBLISH_FAILED",
            requestId,
            correlationId,
            err: e?.message,
          },
          "AUDIT PUBLISH FAILED",
        );
      this.logger.info(
        {
          action: "ORCHESTRATION_AUDIT_PUBLISHING",
          requestId: dbRequestId,
          originalRequestId: requestId,
          correlationId: dbCorrelationId,
          status: payload.status,
          statusCode: payload.statusCode,
          requestPayloadChars: base.requestPayload.length,
          responsePayloadChars: String(payload.responsePayload ?? "").length,
        },
        "ORCHESTRATION AUDIT PUBLISHING",
      );
      try {
        // fire-and-forget; auditing must never break the real response
        Promise.resolve(
          this.auditPublisher.logThirdparty({ ...base, ...payload } as AuditPayload),
        ).catch(onFail);
      } catch (e) {
        onFail(e);
      }
    };

    return next.handle().pipe(
      tap((response) => {
        const wf = response?.workflow;
        const workflowInstanceId: string | undefined = wf?.workflowInstanceId;

        // shape: { success, message, error, workflow: { success, status, error, ... } }
        const kickoffFailed =
          response?.success === false ||
          isFailedStatus(response?.status) ||
          !!response?.error ||
          wf?.success === false ||
          isFailedStatus(wf?.status) ||
          !!wf?.error;

        const kickoffError = kickoffFailed
          ? (toMessage(response?.error) ??
            toMessage(wf?.error) ??
            toMessage(response?.message) ??
            toMessage(wf?.detailsMessage) ??
            "Orchestration API returned an error")
          : undefined;

        const expectedSteps: string[] = Array.isArray(wf?.stepCodes)
          ? wf.stepCodes
          : [];

        const isAsyncPending =
          !kickoffFailed &&
          !!workflowInstanceId &&
          String(wf?.status ?? "").toLowerCase() === "processing";

        this.logger.info(
          {
            action: "ORCHESTRATION_API_HIT",
            controller,
            handler,
            partnerEndpoint,
            workflowCode,
            workflowInstanceId,
            workflowStatus: wf?.status,
            requestId,
            correlationId,
            statusCode: kickoffFailed ? 500 : 200,
            status: kickoffFailed ? "FAILED" : "SUCCESS",
            durationMs: Date.now() - start,
            errorMessage: kickoffError,
            willMergeInsurerResult: isAsyncPending,
          },
          "ORCHESTRATION API HIT",
        );

        // Sync result or kick-off failure: publish right away.
        if (!isAsyncPending) {
          publish({
            statusCode: kickoffFailed ? 500 : 200,
            status: kickoffFailed ? "FAILED" : "SUCCESS",
            durationMs: Date.now() - start,
            responsePayload: safeStringify({ orchestration: response }),
            errorMessage: kickoffError,
          });
          return;
        }

        // Async workflow: wait (detached from the gRPC response) for the
        // steps, then publish ONE row = kick-off response + insurer results.
        void this.publishMerged(
          workflowInstanceId!,
          workflowCode,
          expectedSteps,
          response,
          start,
          publish,
          requestId,
          correlationId,
        );
      }),

      catchError((error) => {
        const durationMs = Date.now() - start;
        const { message, code } = extractError(error);

        this.logger.error(
          {
            action: "ORCHESTRATION_API_ERROR",
            controller,
            handler,
            partnerEndpoint,
            workflowCode,
            requestId,
            correlationId,
            statusCode: 500,
            grpcCode: code,
            status: "FAILED",
            durationMs,
            errorMessage: message,
            stack: error?.stack,
          },
          "ORCHESTRATION API ERROR",
        );

        publish({
          statusCode: 500,
          status: "FAILED",
          durationMs,
          responsePayload: safeStringify({
            error: message,
            code,
            name: error?.name,
          }),
          errorMessage: message,
        });

        return throwError(() => error);
      }),
    );
  }

  private async publishMerged(
    workflowInstanceId: string,
    workflowCode: string | undefined,
    expectedSteps: string[],
    response: any,
    start: number,
    publish: (p: Record<string, any>) => void,
    requestId: string,
    correlationId: string,
  ): Promise<void> {
    try {
      const { steps, timedOut } = await waitForSteps(
        workflowInstanceId,
        expectedSteps,
        WORKFLOW_WAIT_TIMEOUT_MS,
      );

      const failingSteps = Object.values(steps).filter(
        (s) => !s.success || !!s.businessError,
      );
      const failed = failingSteps.length > 0;
      const durationMs = Date.now() - start;

      const errorMessage = failed
        ? failingSteps
            .map((s) => `${s.stepCode}: ${s.businessError ?? s.error ?? "step failed"}`)
            .join(" | ")
        : undefined;

      const merged = {
        // what the caller received immediately
        orchestration: response,
        // what actually happened in the background
        workflow: {
          workflowInstanceId,
          workflowCode,
          requestId, // original ids (table may hold UUID-mapped ones)
          correlationId,
          expectedSteps,
          recordedSteps: Object.keys(steps),
          timedOut,
          durationMs,
        },
        steps, // per step: success, businessError, insurerResponse, output
        insurerErrors: failingSteps.map((s) => ({
          stepCode: s.stepCode,
          error: s.businessError ?? s.error,
        })),
      };

      this.logger.info(
        {
          action: failed ? "ORCHESTRATION_WORKFLOW_FAILED" : "ORCHESTRATION_WORKFLOW_DONE",
          workflowInstanceId,
          requestId,
          correlationId,
          timedOut,
          durationMs,
          errorMessage,
        },
        "ORCHESTRATION WORKFLOW RESULT",
      );

      publish({
        statusCode: failed ? 500 : 200,
        status: failed ? "FAILED" : "SUCCESS",
        durationMs,
        responsePayload: safeStringify(merged),
        errorMessage,
      });
    } catch (e: any) {
      this.logger.error(
        { action: "ORCHESTRATION_AUDIT_MERGE_FAILED", workflowInstanceId, err: e?.message },
        "AUDIT MERGE FAILED",
      );
      // never lose the row: fall back to the kick-off response
      publish({
        statusCode: 200,
        status: "SUCCESS",
        durationMs: Date.now() - start,
        responsePayload: safeStringify({ orchestration: response }),
      });
    }
  }
}