// apps/orchestration-svc/src/scheduler/jobs/payment-reconciliation.job.ts

import { Inject, Injectable, Logger, OnModuleInit } from "@nestjs/common";
import * as microservices from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { PrismaService } from "../../prisma/prisma.service";
import { ScheduledJobService } from "../services/scheduled-job.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { HttpClientService } from "../../handlers/api-call-handler/http-client.service";
import { WebhookHandlerService } from "../../orchestrator-module/webhook.handler.service";

/**
 * PaymentReconciliationJob (GENERIC - Works for ANY insurer)
 *
 * Scans pending payment transactions and verifies their status with the payment gateway / insurer.
 * - Works for SBI Razorpay, Care, Chola, Digit, or any insurer
 * - Configuration-driven: reads "Payment Verify" operation (Category a29ee20e-c3f0-4fc0-8866-c3961baa67aa)
 * - If gateway returns CAPTURED/SUCCESS: triggers PAYMENT_CALLBACK_WF & policy issuance
 * - Zero hardcoding: insurer endpoints and mappings resolved dynamically from database
 */
@Injectable()
export class PaymentReconciliationJob implements OnModuleInit {
  private readonly logger = new Logger(PaymentReconciliationJob.name);
  private insurelogistService: any;

  constructor(
    @Inject("INSURELOGIST")
    private readonly insurelogistClient: microservices.ClientGrpc,
    private readonly prisma: PrismaService,
    private readonly scheduledJobService: ScheduledJobService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly httpClient: HttpClientService,
    private readonly webhookHandler: WebhookHandlerService,
  ) {}

  onModuleInit() {
    this.insurelogistService =
      this.insurelogistClient.getService<any>("InsurelogistService");
  }

  /**
   * Execute Payment Reconciliation
   */
  async execute(jobId?: string, config?: any): Promise<any> {
    const startTime = Date.now();
    this.logger.log("Starting Payment Reconciliation job...");

    let job: any = null;
    if (jobId) {
      job = await this.scheduledJobService.findJobById(jobId);
      if (job) {
        await this.scheduledJobService.updateJobStatus(job.id, {
          lastRunStatus: "running",
          lastRunAt: new Date(),
        });
      }
    }

    try {
      const limit = config?.batchSize || config?.limit || 20;
      const lookbackMinutes = config?.lookbackMinutes || 1440; // 24 hours
      const graceMinutes = config?.graceMinutes || 5; // wait at least 5 mins for customer to pay normally

      // 1. Fetch pending payment transactions from insurelogist-svc
      let pendingRes: any = null;
      try {
        pendingRes = await firstValueFrom(
          this.insurelogistService.GetPendingPaymentTransactions({
            limit,
            lookbackMinutes,
            graceMinutes,
          }),
        );
      } catch (fetchErr: any) {
        this.logger.error(
          `Failed to fetch pending payment transactions: ${fetchErr.message}`,
        );
        if (jobId && job) {
          await this.scheduledJobService.updateJobStatus(job.id, {
            lastRunStatus: "failed",
            lastErrorMessage: fetchErr.message,
            lastRunDurationMs: Date.now() - startTime,
            nextRunAt: this.scheduledJobService.calculateNextRun(
              job.scheduleExpression,
            ),
          });
        }
        return { success: false, error: fetchErr.message };
      }

      const pendingPayments: any[] = pendingRes?.items || [];
      if (!pendingPayments.length) {
        this.logger.debug(
          "No pending payment transactions found for reconciliation.",
        );
        if (jobId && job) {
          await this.scheduledJobService.updateJobStatus(job.id, {
            lastRunStatus: "success",
            lastRunAt: new Date(),
            lastRunDurationMs: Date.now() - startTime,
            nextRunAt: this.scheduledJobService.calculateNextRun(
              job.scheduleExpression,
            ),
          });
        }
        return { success: true, reconciledCount: 0 };
      }

      this.logger.log(
        `Found ${pendingPayments.length} pending payment(s) to reconcile.`,
      );

      let reconciledSuccessCount = 0;
      let reconciledFailedCount = 0;

      // 2. Process each pending payment transaction
      for (const payment of pendingPayments) {
        const orderId = payment.orderId || payment.transactionId;
        if (!orderId) {
          this.logger.debug(
            `Skipping payment ${payment.id}: no orderId or transactionId`,
          );
          continue;
        }

        try {
          // Resolve workflow instance to determine insurer
          let workflowInstance: any = null;
          if (payment.workflowInstanceId) {
            workflowInstance = await this.prisma.workflowInstance.findUnique({
              where: { id: payment.workflowInstanceId },
            });
          }
          if (!workflowInstance && payment.entityId) {
            workflowInstance = await this.prisma.workflowInstance.findFirst({
              where: { entityId: payment.entityId, isDeleted: false },
              orderBy: { createdAt: "desc" },
            });
          }

          const insurerId = workflowInstance?.insurerId;

          // Find registered "Payment Verify" operation (Category: a29ee20e-c3f0-4fc0-8866-c3961baa67aa)
          const operationsList = await this.grpcValidator.verify<any>(
            "api_engine",
            "ListApiOperation",
            { limit: 100, page: 1 },
            "API operation list",
            { returnData: true },
          );

          const verifyOp =
            operationsList?.items?.find(
              (op: any) =>
                op.apiCategoryId === "a29ee20e-c3f0-4fc0-8866-c3961baa67aa" &&
                op.apiRegistry?.insurerId === insurerId,
            ) ||
            operationsList?.items?.find(
              (op: any) =>
                op.apiCategoryId === "a29ee20e-c3f0-4fc0-8866-c3961baa67aa" &&
                op.operationCode?.toUpperCase().includes("PAYMENT_STATUS"),
            );

          if (!verifyOp) {
            this.logger.debug(
              `No 'Payment Verify' operation registered for insurerId ${insurerId} (orderId: ${orderId})`,
            );
            continue;
          }

          // Fetch API endpoint
          const apiEndpoint = await this.grpcValidator.verify<any>(
            "api_engine",
            "GetApiEndPoint",
            { id: verifyOp.apiEndpointId },
            "API endpoint",
            { returnData: true },
          );

          if (!apiEndpoint?.endpointUrl) {
            this.logger.warn(
              `Endpoint URL missing for operation ${verifyOp.operationCode}`,
            );
            continue;
          }

          // Resolve URL template (e.g. https://api.razorpay.com/v1/orders/{orderId}/payments)
          const endpointUrl = apiEndpoint.endpointUrl
            .replace(/\{(\w+)\}/g, (_match: string, placeholder: string) => {
              if (
                placeholder.toLowerCase() === "orderid" ||
                placeholder === "order_id"
              ) {
                return encodeURIComponent(orderId);
              }
              return _match;
            })
            .trim();

          const endpointToExecute = { ...apiEndpoint, endpointUrl };

          // Execute verification API call via HttpClientService
          const response = await this.httpClient.executeRequest(
            endpointToExecute,
            verifyOp,
            { orderId },
            apiEndpoint.retryPolicy,
            "REST",
            "BASIC",
          );

          const responseData = (response as any)?.body || (response as any)?.data || response;
          this.logger.log(
            `Reconciliation verification response for ${orderId}: ${JSON.stringify(responseData)}`,
          );

          // Evaluate captured status
          // Razorpay returns: { entity: "collection", count: 1, items: [{ id: "pay_xxx", status: "captured", ... }] }
          const items: any[] = Array.isArray(responseData?.items)
            ? responseData.items
            : Array.isArray(responseData)
              ? responseData
              : [responseData];

          const capturedItem = items.find((item: any) => {
            const st = String(item?.status || "").toUpperCase();
            return st === "CAPTURED" || st === "PAID" || st === "SUCCESS";
          });

          if (capturedItem) {
            this.logger.log(
              `[RECONCILIATION SUCCESS] Payment for order ${orderId} is CAPTURED (paymentId: ${capturedItem.id}). Triggering callback workflow.`,
            );

            // Resolve insurer code for webhook
            let insurerCode = "SBIG";
            if (insurerId) {
              try {
                const insurerList = await this.grpcValidator.verify<any>(
                  "masters",
                  "ListInsurers",
                  { limit: 100, page: 1 },
                  "insurer search",
                  { returnData: true },
                );
                const matchedIns = insurerList?.items?.find(
                  (i: any) => i.id === insurerId,
                );
                if (matchedIns?.companyCode) {
                  insurerCode = matchedIns.companyCode;
                }
              } catch (_) {}
            }

            // Trigger the generic callback workflow
            await this.webhookHandler.handleWebhookCallback(
              insurerCode,
              {
                orderId,
                transactionId: capturedItem.id || orderId,
                status: "CAPTURED",
                amount: capturedItem.amount
                  ? capturedItem.amount / 100
                  : Number(payment.amount),
                currency: capturedItem.currency || "INR",
                refNo: orderId,
              },
              "PAYMENT",
            );

            reconciledSuccessCount++;
          } else {
            // Check if all payment attempts explicitly failed and order is older than 30 mins
            const allFailed =
              items.length > 0 &&
              items.every((item: any) => {
                const st = String(item?.status || "").toUpperCase();
                return (
                  st === "FAILED" ||
                  st === "FAILURE" ||
                  st === "DECLINED" ||
                  st === "AUTHORIZED"
                );
              });

            const paymentAgeMinutes =
              (Date.now() - new Date(payment.createdAt).getTime()) / (1000 * 60);

            if (allFailed && paymentAgeMinutes > 30) {
              this.logger.log(
                `[RECONCILIATION FAILED] Payment for order ${orderId} permanently failed/expired. Marking FAILED.`,
              );
              try {
                await firstValueFrom(
                  this.insurelogistService.UpdatePaymentTransactionStatus({
                    id: payment.id,
                    paymentStatus: "FAILURE",
                  }),
                );
                reconciledFailedCount++;
              } catch (updateErr: any) {
                this.logger.warn(
                  `Failed to update payment status to FAILURE: ${updateErr.message}`,
                );
              }
            }
          }
        } catch (itemErr: any) {
          this.logger.error(
            `Error reconciling payment ${payment.id} (orderId: ${orderId}): ${itemErr.message}`,
          );
        }
      }

      this.logger.log(
        `Payment Reconciliation completed | Success: ${reconciledSuccessCount} | Failed: ${reconciledFailedCount}`,
      );

      if (jobId && job) {
        await this.scheduledJobService.updateJobStatus(job.id, {
          lastRunStatus: "success",
          lastRunAt: new Date(),
          lastRunDurationMs: Date.now() - startTime,
          nextRunAt: this.scheduledJobService.calculateNextRun(
            job.scheduleExpression,
          ),
        });
      }

      return {
        success: true,
        reconciledSuccessCount,
        reconciledFailedCount,
        durationMs: Date.now() - startTime,
      };
    } catch (globalErr: any) {
      this.logger.error(
        `Payment Reconciliation job failed: ${globalErr.message}`,
        globalErr.stack,
      );
      if (jobId && job) {
        await this.scheduledJobService.updateJobStatus(job.id, {
          lastRunStatus: "failed",
          lastErrorMessage: globalErr.message,
          lastRunDurationMs: Date.now() - startTime,
          nextRunAt: this.scheduledJobService.calculateNextRun(
            job.scheduleExpression,
          ),
        });
      }
      return { success: false, error: globalErr.message };
    }
  }
}
