import { Injectable, Logger } from "@nestjs/common";
import { CryptoTransformService } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { ResponseFactory } from "@app/shared";
import { WorkflowOrchestratorService } from "./orchestrator.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class WebhookHandlerService {
  private readonly logger = new Logger(WebhookHandlerService.name);

  constructor(
    private readonly cryptoTransform: CryptoTransformService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly orchestratorService: WorkflowOrchestratorService,
    private readonly prisma: PrismaService,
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
        payload.proposalNo ||
        payload.proposalNumber ||
        payload.referenceNo ||
        payload.policyNo ||
        payload.policyNumber ||
        payload.refNo ||
        payload.transactionId ||
        payload.referenceId ||
        "UNKNOWN_ORDER";

      // Check if this payment or original workflow instance was a shared payment
      isSharedPayment = Boolean(
        payload.isSharedPayment === true ||
          payload.isSharedPayment === "true" ||
          payload.source === "share" ||
          payload.channel === "share",
      );

      const candidateLookupKeys = [
        orderId !== "UNKNOWN_ORDER" ? orderId : null,
        payload.orderId,
        payload.orderid,
        payload.refNo,
        payload.referenceNo,
        payload.proposalNo,
        payload.proposalNumber,
        payload.transactionId,
      ].filter(Boolean) as string[];

      if (!isSharedPayment && candidateLookupKeys.length > 0) {
        try {
          const priorInstances = await this.prisma.workflowInstance.findMany({
            where: {
              OR: [
                { instanceKey: { in: candidateLookupKeys } },
                { entityId: { in: candidateLookupKeys } },
              ],
              isDeleted: false,
            },
            select: { contextData: true },
          });
          isSharedPayment = priorInstances.some((inst) => {
            const ctx: any =
              typeof inst?.contextData === "string"
                ? (() => { try { return JSON.parse(inst.contextData); } catch { return {}; } })()
                : inst?.contextData;
            const nested = ctx?.workFlowInPut || ctx?.input || {};
            return (
              ctx?.isSharedPayment === true ||
              ctx?.isSharedPayment === "true" ||
              nested?.isSharedPayment === true ||
              nested?.isSharedPayment === "true"
            );
          });
          this.logger.log(
            `Shared payment lookup | keys=${JSON.stringify(candidateLookupKeys)} | matchedInstances=${priorInstances.length} | isSharedPayment=${isSharedPayment}`,
          );
        } catch (e) {
          // ignore lookup error
        }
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
          orderId: payload.orderId || orderId,
          isSharedPayment,
          transactionId:
            payload.transactionId ||
            payload.referenceNo ||
            payload.refNo ||
            orderId,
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

      return {
        success: true,
        message: "Webhook callback processed",
        data: JSON.stringify({
          responseCode: "200",
          status: "SUCCESS",
          workflowInstanceId: response?.workflowInstanceId || null,
          isSharedPayment,
        }),
      };
    } catch (error) {
      this.logger.error(`Webhook callback handling failed: ${error.message}`);
      return {
        success: false,
        message: "Failed to process webhook callback",
        data: JSON.stringify({ isSharedPayment }),
        error: { code: "CALLBACK_ERROR", message: error.message },
      };
    }
  }
}
