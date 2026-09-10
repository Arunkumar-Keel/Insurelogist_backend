import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Inject,
  NestInterceptor,
} from "@nestjs/common";
import { Observable, throwError } from "rxjs";
import { catchError, tap } from "rxjs/operators";
import { randomUUID } from "crypto";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";

@Injectable()
export class OrchestrationAuditInterceptor implements NestInterceptor {
  constructor(
    private readonly auditPublisher: AuditPublisher,

    @Inject("LOGGER")
    private readonly logger: any,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const start = Date.now();

    const rpcContext = context.switchToRpc();
    const request = rpcContext.getData();

    const handler = context.getHandler()?.name ?? "unknown";
    const controller = context.getClass()?.name ?? "unknown";

    const partnerEndpoint = `${controller}.${handler}`;

    const requestId =
      request?.requestId ??
      request?.requestID ??
      request?.correlationId ??
      randomUUID();

    const correlationId =
      request?.correlationId ?? request?.correlationID ?? requestId;

    return next.handle().pipe(
      tap((response) => {
        const durationMs = Date.now() - start;

        const isBusinessError =
          response?.success === false ||
          response?.status === "FAILED" ||
          response?.status === "ERROR";

        const statusCode = isBusinessError ? 500 : 200;
        const status = isBusinessError ? "FAILED" : "SUCCESS";

        this.logger.info(
          {
            action: "ORCHESTRATION_API_HIT",
            controller,
            handler,
            partnerEndpoint,
            requestId,
            correlationId,
            statusCode,
            status,
            durationMs,
          },
          "ORCHESTRATION API HIT",
        );

        void this.auditPublisher.logThirdparty({
          partner: "ORCHESTRATION_SVC",
          partnerEndpoint,

          requestId,
          correlationId,

          sourceService: "orchestration-svc",
          method: "GRPC",

          statusCode,
          status,
          durationMs,

          requestHeaders: {},
          requestPayload: JSON.stringify(request),

          responseHeaders: {},
          responsePayload: JSON.stringify(response),

          errorMessage: isBusinessError
            ? String(
                response?.error ??
                  response?.message ??
                  "Orchestration API returned an error",
              )
            : undefined,

          retryCount: 0,
        });
      }),

      catchError((error) => {
        const durationMs = Date.now() - start;
        this.logger.error(
          {
            action: "ORCHESTRATION_API_ERROR",
            controller,
            handler,
            partnerEndpoint,
            requestId,
            correlationId,
            statusCode: 500,
            status: "FAILED",
            durationMs,
            errorMessage: error?.message ?? "Orchestration API failed",
            stack: error?.stack,
          },
          "ORCHESTRATION API ERROR",
        );

        void this.auditPublisher.logThirdparty({
          partner: "ORCHESTRATION_SVC",
          partnerEndpoint,

          requestId,
          correlationId,

          sourceService: "orchestration-svc",
          method: "GRPC",

          statusCode: 500,
          status: "FAILED",
          durationMs,

          requestHeaders: {},
          requestPayload: JSON.stringify(request),

          responseHeaders: {},
          responsePayload: "",

          errorMessage: error?.message ?? "Orchestration API failed",

          retryCount: 0,
        });
        return throwError(() => error);
      }),
    );
  }
}
