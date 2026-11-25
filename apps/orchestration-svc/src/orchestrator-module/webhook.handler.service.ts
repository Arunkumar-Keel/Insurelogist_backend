import { Injectable, Logger, Optional } from "@nestjs/common";
import { CryptoTransformService } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { ResponseFactory } from "@app/shared";
import { WorkflowOrchestratorService } from "./orchestrator.service";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateDomainRecordHandler } from "../handlers/update-domain-record-handler/update-domain-record-handler.service";

@Injectable()
export class WebhookHandlerService {
  private readonly logger = new Logger(WebhookHandlerService.name);

  constructor(
    private readonly cryptoTransform: CryptoTransformService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly orchestratorService: WorkflowOrchestratorService,
    private readonly prisma: PrismaService,
    @Optional() private readonly updateDomainRecordHandler?: UpdateDomainRecordHandler,
  ) {}

  /**
   * Handle Webhook Authentication - 100% Dynamic Version
   */
  async authenticateWebhook(insurerCode: string, payload: any): Promise<any> {
    this.logger.log(`Dynamic Auth Request for: ${insurerCode}`);

    if (
      !payload.email &&
      !payload.username &&
      !payload.pwd &&
      !payload.password
    ) {
      return { success: false, message: "Missing credentials in payload" };
    }

    try {
      // 1. Find the Security Registry for this insurer by Code convention
      const authCode = `${insurerCode.toUpperCase()}_WEBHOOK_AUTH`;
      const registryResponse = await this.grpcValidator.verify(
        "api_engine",
        "ListApiRegistry",
        { searchTerm: authCode, isActive: true },
        "security registry",
        { returnData: true },
      );
      console.log("authCodeauthCode", authCode);

      console.log("registryResponseregistryResponse", registryResponse);

      const registry = registryResponse?.items?.find(
        (item: any) => item.code === authCode,
      );
      if (!registry) {
        this.logger.error(`No security registry found with code: ${authCode}`);
        return {
          success: false,
          message: `Inbound auth not configured for ${insurerCode}`,
        };
      }

      // 2. Fetch Auth Config for this registry
      const authConfigs = await this.grpcValidator.verify(
        "api_engine",
        "ListApiAuthenticationConfigs",
        { apiRegistryId: registry.id, isActive: true },
        "auth configs",
        { returnData: true },
      );

      const config = authConfigs?.items?.[0];
      if (!config) {
        return {
          success: false,
          message: "Auth credentials not found in registry",
        };
      }

      // 3. Parse credentials and transformation rules
      const staticCreds = JSON.parse(config.staticCredentials || "{}");
      const encryptionConfig = JSON.parse(config.encryptionConfig || "{}");

      // 4. Apply dynamic transformations to incoming payload
      const incomingEmail = payload.email || payload.username;
      const incomingPwd = payload.pwd || payload.password;

      const transformedEmail = this.applyDynamicTransform(
        incomingEmail,
        encryptionConfig.usernameTransform,
      );
      const transformedPwd = this.applyDynamicTransform(
        incomingPwd,
        encryptionConfig.passwordTransform,
      );

      // 5. Verify
      const expectedEmail = staticCreds.email || staticCreds.username;
      const expectedPwd = staticCreds.pwd || staticCreds.password;

      if (
        transformedEmail === expectedEmail &&
        transformedPwd === expectedPwd
      ) {
        this.logger.log(`Inbound auth successful for ${insurerCode}`);

        const jwtSecret = process.env.WEBHOOK_JWT_SECRET || "your-secret-key";
        const token = this.cryptoTransform.jwtSign(
          {
            insurerCode,
            type: "webhook_session",
            registryId: registry.id,
          },
          { secret: jwtSecret, expiresIn: "1h" } as any,
        );

        return {
          success: true,
          message: "Authentication successful",
          data: JSON.stringify({
            access_token: token,
            token_type: "Bearer",
            expires_in: 3600,
          }),
        };
      }

      this.logger.warn(`Auth failed for ${insurerCode}: Credential mismatch`);
      return { success: false, message: "Invalid credentials" };
    } catch (error) {
      this.logger.error(`Auth Error: ${error.message}`);
      return {
        success: false,
        message: `Authentication process failed: ${error.message}`,
      };
    }
  }

  /**
   * Applies transformation rules stored in the DB (e.g. "BASE64_ROT47_BASE64")
   */
  private applyDynamicTransform(value: string, transformRule: string): string {
    if (!value || !transformRule || transformRule === "NONE") return value;

    let result = value;
    const steps = transformRule.split("_");

    for (const step of steps) {
      try {
        if (step === "BASE64")
          result = this.cryptoTransform.base64Decode(result);
        if (step === "ROT47") result = this.cryptoTransform.rot47(result);
      } catch (err) {
        this.logger.error(`Transform failed at step ${step}: ${err.message}`);
        return value;
      }
    }
    return result;
  }

  /**
   * Handle Webhook Callback
   */
  async handleWebhookCallback(
    insurerCode: string,
    payload: any,
    eventType?: string,
  ): Promise<any> {
    const normalizedInsurer = insurerCode.toUpperCase();
    const normalizedEvent = eventType ? eventType.toUpperCase() : "GENERIC";

    this.logger.log(
      `Handling webhook callback for: ${normalizedInsurer} [${normalizedEvent}]`,
    );

    let isSharedPayment = false;
    try {
      // 1. Resolve dynamic workflow code based on event type
      let workflowCode = `${normalizedEvent}_CALLBACK_WF`;
      if (normalizedEvent === "PROPOSAL")
        workflowCode = "HLTH_PROPOSAL_CALLBACK_WF";

      // 2. Map Entity Type based on Event Type convention
      let entityTypeId = "order"; // fallback
      if (normalizedEvent === "KYC") entityTypeId = "proposal";
      if (normalizedEvent === "DOCUMENT") entityTypeId = "customer";
      if (normalizedEvent.includes("PAYMENT")) entityTypeId = "order";
      if (normalizedEvent === "PROPOSAL") entityTypeId = "proposal";
      const orderId =
        payload.orderId ||
        payload.orderid ||
        payload.transactionNumber ||
        payload.transactionNo ||
        payload.Transaction_ID ||
        payload.proposalNo ||
        payload.proposalNumber ||
        payload.referenceNo ||
        payload.policyNo ||
        payload.policyNumber ||
        payload.refNo ||
        payload.transactionId ||
        payload.target ||
        payload.merchantTxnNo ||
        payload["quote/proposalId"] ||
        payload.referenceId ||
        // Changes made for Liberty: support PayU/Liberty Txnid key as orderId/transactionId fallback
        payload.Txnid ||
        payload.txnid ||
        "UNKNOWN_ORDER";

      // Check if this payment or original workflow instance was a shared payment
      isSharedPayment = this.hasShareFlag(payload);

      const candidateLookupKeys = Array.from(
        new Set(
          [
            orderId !== "UNKNOWN_ORDER" ? orderId : null,
            payload.orderId,
            payload.orderid,
            payload.OrderId,
            payload.transactionNumber,
            payload.transactionNo,
            payload.Transaction_ID,
            payload.refNo,
            payload.RefNo,
            payload.referenceNo,
            payload.ReferenceNo,
            payload.proposalNo,
            payload.proposalNumber,
            payload.transactionId,
            payload.collectionRefNo,
            payload.merchantTxnNo,
            payload.target,
            payload["quote/proposalId"],
            payload.entityId,
            payload.instanceId,
          ]
            .filter(Boolean)
            .map((k) => String(k)),
        ),
      );

      let priorInstances: Array<{ id: string; instanceKey: string | null; entityId: string | null; contextData: any }> = [];

      if (candidateLookupKeys.length > 0) {
        try {
          const uuidRegex =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          const uuidKeys = candidateLookupKeys.filter((k) => uuidRegex.test(k));

          priorInstances = await this.prisma.workflowInstance.findMany({
            where: {
              OR: [
                { instanceKey: { in: candidateLookupKeys } },
                { entityId: { in: candidateLookupKeys } },
                ...(uuidKeys.length > 0 ? [{ id: { in: uuidKeys } }] : []),
              ],
              isDeleted: false,
            },
            select: { id: true, instanceKey: true, entityId: true, contextData: true },
          });

          if (!isSharedPayment) {
            isSharedPayment = priorInstances.some((inst) =>
              this.hasShareInContext(inst?.contextData),
            );

            let relatedInstancesCount = 0;
            if (!isSharedPayment && priorInstances.length > 0) {
              const relatedEntityIds = Array.from(
                new Set(
                  priorInstances
                    .map((inst) => inst.entityId)
                    .filter((eid): eid is string => Boolean(eid)),
                ),
              );
              if (relatedEntityIds.length > 0) {
                const relatedInstances =
                  await this.prisma.workflowInstance.findMany({
                    where: {
                      entityId: { in: relatedEntityIds },
                      isDeleted: false,
                    },
                    select: { contextData: true },
                  });
                relatedInstancesCount = relatedInstances.length;
                isSharedPayment = relatedInstances.some((inst) =>
                  this.hasShareInContext(inst?.contextData),
                );
              }
            }

            this.logger.log(
              `Shared payment lookup | keys=${JSON.stringify(candidateLookupKeys)} | matchedInstances=${priorInstances.length} | relatedInstances=${relatedInstancesCount} | isSharedPayment=${isSharedPayment}`,
            );
          }
        } catch (e: any) {
          this.logger.warn(
            `Shared payment lookup failed | keys=${JSON.stringify(candidateLookupKeys)} | error=${e?.message}`,
          );
        }
      } else {
        this.logger.log(
          `Shared payment resolved directly from payload | isSharedPayment=${isSharedPayment} | keys=${JSON.stringify(candidateLookupKeys)}`,
        );
      }

      // 3. Resolve actual Insurer UUID from company code
      const insurerList = await this.grpcValidator.verify(
        "masters",
        "ListInsurers",
        { limit: 100, page: 1 },
        "insurer search",
        { returnData: true },
      );
      this.logger.debug(
        `Found ${insurerList?.items?.length} insurers in total.`,
      );
      // The generic webhook controller already normalizes 'CHOLA' → 'CM' before calling here.
      // The master DB stores the Cholamandalam company code as 'CM'.
      const insurer = insurerList?.items?.find(
        (i: any) => i.companyCode === normalizedInsurer,
      );
      this.logger.debug(`Resolved Insurer: ${JSON.stringify(insurer)}`);
      const actualInsurerId = insurer ? insurer.id : undefined;

      if (!actualInsurerId) {
        this.logger.warn(
          `Could not resolve insurer UUID for code: ${normalizedInsurer}. Proceeding without insurer binding.`,
        );
      }

      const txnRefNo = payload.TxnReferenceNo || payload.billdeskTxnRef;

      const response = await this.orchestratorService.createExecuteWorkFlow({
        workflowCode,
        entityId: orderId,
        entityTypeId,
        insurerId: actualInsurerId,
        workFlowInPut: {
          insurerCode: normalizedInsurer,
          eventType: normalizedEvent,
          webhookPayload: payload,
          triggeredAt: new Date().toISOString(),
          orderId: payload.orderId || payload.Txnid || payload.txnid || orderId,
          isSharedPayment,
          transactionId:
            payload.transactionNumber ||
            payload.transactionNo ||
            payload.Transaction_ID ||
            payload.transactionId ||
            payload.Txnid ||
            payload.txnid ||
            payload.referenceNo ||
            payload.refNo ||
            orderId,
          transactionNumber:
            payload.transactionNumber ||
            payload.transactionNo ||
            payload.Transaction_ID ||
            undefined,
          TxnReferenceNo: txnRefNo || undefined,
          proposalNumber:
            payload.proposalNo ||
            payload.proposalNumber ||
            (!payload.orderId ? payload.referenceNo : undefined),
          policyNumber: payload.policyNo || payload.policyNumber,
        },
      });
      this.logger.log(
        `Webhook callback workflow response: ${JSON.stringify(response)}`,
      );

      const isMotor =
        (normalizedInsurer !== "GHI" && normalizedInsurer !== "CARE") ||
        normalizedEvent.includes("MOTOR") ||
        normalizedEvent.includes("MTOR") ||
        Boolean(payload.vehicleNo || payload.registrationNo);
      const lob = isMotor ? "MOTOR" : "HEALTH";

      const isPaymentOrKycCallback =
        normalizedEvent === "PAYMENT" ||
        normalizedEvent === "KYC" ||
        Boolean(payload.transactionNumber || payload.transactionNo || payload.Transaction_ID || payload.target);

      if (isPaymentOrKycCallback && this.updateDomainRecordHandler) {
        try {
          await this.updateDomainRecordHandler.recordPaymentCallback(
            normalizedInsurer,
            {
              ...payload,
              orderId,
              entityId: orderId,
            },
            normalizedEvent,
          );
          this.logger.log(`Directly recorded payment domain record for ${normalizedInsurer}`);
        } catch (recordErr: any) {
          this.logger.warn(`Failed direct payment domain recording: ${recordErr.message}`);
        }
      }

      const resolvedEntityId =
        priorInstances.find((inst) => inst.entityId)?.entityId ||
        payload.entityId ||
        (orderId !== "UNKNOWN_ORDER" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          orderId,
        )
          ? orderId
          : null);

      return {
        success: true,
        message: "Webhook callback processed",
        data: JSON.stringify({
          responseCode: "200",
          status: "SUCCESS",
          workflowInstanceId: response?.workflowInstanceId || null,
          entityId: resolvedEntityId,
          isSharedPayment,
          isShare: isSharedPayment,
          lob,
        }),
      };
    } catch (error) {
      this.logger.error(`Webhook callback handling failed: ${error.message}`);
      return {
        success: false,
        message: "Failed to process webhook callback",
        data: JSON.stringify({
          entityId: payload.entityId || null,
          isSharedPayment,
          isShare: isSharedPayment,
        }),
        error: { code: "CALLBACK_ERROR", message: error.message },
      };
    }
  }

  /**
   * Check whether an object carries any shared/customer-payment flag.
   */
  private hasShareFlag(obj: any): boolean {
    if (!obj || typeof obj !== "object") return false;
    const isTrue = (v: any) =>
      v === true || v === "true" || v === "TRUE" || v === 1 || v === "1";
    return Boolean(
      obj.source === "share" ||
        obj.channel === "share" ||
        isTrue(obj.isSharedPayment) ||
        isTrue(obj.isShared) ||
        isTrue(obj.isShare) ||
        isTrue(obj.isShareTrue) ||
        isTrue(obj.isCustomer) ||
        isTrue(obj.isCustomerShare),
    );
  }

  /**
   * Inspect workflow instance contextData (top-level and nested inputs/metadata) for share flags.
   */
  private hasShareInContext(rawContext: any): boolean {
    const ctx: any =
      typeof rawContext === "string"
        ? (() => {
            try {
              return JSON.parse(rawContext);
            } catch {
              return {};
            }
          })()
        : rawContext;
    if (!ctx || typeof ctx !== "object") return false;
    return (
      this.hasShareFlag(ctx) ||
      this.hasShareFlag(ctx.workFlowInPut) ||
      this.hasShareFlag(ctx.input) ||
      this.hasShareFlag(ctx.metadata) ||
      this.hasShareFlag(ctx.payment) ||
      this.hasShareFlag(ctx.data)
    );
  }
}
