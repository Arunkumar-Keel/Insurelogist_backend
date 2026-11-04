import {
  Controller,
  Post,
  Get,
  All,
  Query,
  Body,
  Param,
  Logger,
  HttpCode,
  SetMetadata,
  Res,
} from "@nestjs/common";
import { ApiOperation, ApiTags, ApiParam, ApiResponse } from "@nestjs/swagger";
import { WebhookService } from "./webhook.service";
import { WebhookAuthDto } from "./dto/webhook.dto";
import { CryptoTransformService, ResponseFactory } from "@app/shared";
import { ConfigService } from "@nestjs/config";
import * as express from "express";

@ApiTags("Generic Webhook")
@Controller("webhook")
export class GenericWebhookController {
  private readonly logger = new Logger(GenericWebhookController.name);

  constructor(
    private readonly webhookService: WebhookService,
    private readonly cryptoTransform: CryptoTransformService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Optional authentication endpoint for generating webhook tokens
   */
  @Post(":insurerCode/auth")
  @HttpCode(200)
  @ApiOperation({
    summary: "Webhook Token Generation for specific Provider strategy",
  })
  @ApiParam({
    name: "insurerCode",
    description: "Code mapping to the insurer e.g. CM, GHI",
  })
  @ApiResponse({
    status: 200,
    description: "Authentication successful - Returns JWT token",
  })
  async authenticate(
    @Param("insurerCode") insurerCode: string,
    @Body() payload: WebhookAuthDto,
  ) {
    const result = await this.webhookService.authenticateProvider(
      insurerCode,
      payload,
    );
    return ResponseFactory.success(result, "Authentication successful");
  }

  /**
   * Unified Webhook & Redirect Handler
   * Handles ALL eventTypes (payment, kyc, document, etc.) and ALL providers dynamically
   * Supports both GET and POST requests, form redirects, and JSON server-to-server callbacks
   */
  @All(":insurerCode/:eventType/callback")
  @SetMetadata("bypassResponseInterceptor", true)
  @HttpCode(200)
  @ApiOperation({
    summary:
      "Unified provider webhook & redirect callback handler for all event types",
  })
  @ApiParam({
    name: "insurerCode",
    description: "Code mapping to the insurer e.g. CM, AM, GHI",
  })
  @ApiParam({
    name: "eventType",
    description: "The event type e.g. payment, kyc, document",
  })
  async handleUnifiedCallback(
    @Param("insurerCode") insurerCode: string,
    @Param("eventType") eventType: string,
    @Query() query: any,
    @Body() body: any,
    @Res() res: express.Response,
  ) {
    try {
      const normalizedEvent = eventType.toUpperCase();
      const normalizedInsurer =
        insurerCode.toUpperCase() === "CM" ||
        insurerCode.toUpperCase() === "CHOLA"
          ? "CM"
          : insurerCode.toUpperCase();

      this.logger.log(
        `Received ${normalizedEvent} callback for provider: ${normalizedInsurer}`,
      );

      const rawPayload = { ...query, ...body };
      let parsedStatus = "SUCCESS";
      let transactionId =
        rawPayload.transactionId ||
        rawPayload.Txnid ||
        rawPayload.txnid ||
        rawPayload.orderId ||
        rawPayload.transno ||
        rawPayload.referenceNo ||
        rawPayload.proposalNo ||
        rawPayload.quote_Id ||
        rawPayload.quoteId ||
        rawPayload.uniqueId ||
        "";
      let callbackPayload: Record<string, any> = { ...rawPayload };
      let targetUrl: string | undefined;
      this.logger.debug(`Webhook raw payload: ${JSON.stringify(rawPayload)}`);
      // ── Event-Specific Business Logic & Redirection Target Determination ──
      if (normalizedEvent === "PAYMENT") {
        const msg = rawPayload.msg;
        if (msg) {
          // Case A: Pipe-separated BillDesk redirect msg payload
          this.logger.log(
            `Processing BillDesk redirect message for ${normalizedInsurer}`,
          );
          const parts = msg.split("|");
          if (parts.length < 2) {
            throw new Error("Invalid payment message format");
          }

          const receivedChecksum = parts.pop();
          const rawMessage = parts.join("|");
          const checksumKey =
            process.env.CHOLA_MOTOR_PAYMENT_CHECKSUM_KEY ?? "";

          if (checksumKey) {
            const crypto = require("crypto");
            const calculatedChecksum = crypto
              .createHmac("sha256", checksumKey)
              .update(rawMessage, "utf8")
              .digest("hex")
              .toUpperCase();
            if (receivedChecksum !== calculatedChecksum) {
              throw new Error("Payment message checksum verification failed");
            }
          }

          transactionId = parts[1];
          const amount = parts[3];
          const bankRefNo = parts[4];
          const authStatus = parts[14];
          const errorStatus = parts[23] || "";
          const errorDescription = parts[24] || "";

          parsedStatus = authStatus === "0300" ? "SUCCESS" : "FAILED";
          callbackPayload = {
            orderId: transactionId,
            status: parsedStatus,
            amount,
            bankRefNo,
            errorStatus,
            errorDescription,
            billdeskTxnRef: parts[2],
            merchantId: parts[0],
          };

          targetUrl =
            parsedStatus === "SUCCESS"
              ? this.configService.get<string>("PAYMENT_RETURN_URL")
              : this.configService.get<string>("PAYMENT_RETURN_FAILED_URL");

          if (!targetUrl) {
            throw new Error(
              `Environment variable ${parsedStatus === "SUCCESS" ? "PAYMENT_RETURN_URL" : "PAYMENT_RETURN_FAILED_URL"} is missing`,
            );
          }
        } else {
          // Case B: Direct JSON Payment callback
          this.logger.log(
            `Processing JSON Payment callback for ${normalizedInsurer}`,
          );
          parsedStatus = rawPayload.status
            ? String(rawPayload.status).toUpperCase()
            : (rawPayload.Status ? String(rawPayload.Status).toUpperCase() : "FAILED");
          callbackPayload = {
            orderId: transactionId,
            status: parsedStatus,
            amount: rawPayload.amount || rawPayload.Amount || "",
            bankRefNo: rawPayload.bankRefNo || rawPayload.bank_ref_num || rawPayload.Mihpayid || "",
            errorStatus: parsedStatus === "SUCCESS" ? "" : "ERROR",
            errorDescription: rawPayload.reason || rawPayload.message || "",
            billdeskTxnRef: rawPayload.billdeskTxnRef || "",
            merchantId: rawPayload.merchantId || "",
          };

          targetUrl =
            parsedStatus === "SUCCESS"
              ? this.configService.get<string>("PAYMENT_RETURN_URL")
              : this.configService.get<string>("PAYMENT_RETURN_FAILED_URL");
        }
      } else if (normalizedEvent === "KYC") {
        this.logger.log(`Processing KYC callback for ${normalizedInsurer}`);
        const incomingStatus =
          rawPayload.status ||
          rawPayload.kycStatus ||
          rawPayload.cKycStatus ||
          rawPayload.result;
        parsedStatus = incomingStatus
          ? String(incomingStatus).toLowerCase()
          : "success";

        // Exact match for Chola's 'auto_declined', plus fallbacks for other providers
        const isDeclined =
          parsedStatus === "auto_declined" ||
          parsedStatus.includes("declin") ||
          parsedStatus.includes("fail") ||
          parsedStatus.includes("reject");

        if (isDeclined) {
          targetUrl =
            this.configService.get<string>("KYC_URL") ||
            this.configService.get<string>("KYC_RETURN_FAILED_URL");
          if (!targetUrl)
            throw new Error("Environment variable KYC_URL is missing");
        } else {
          targetUrl = this.configService.get<string>("PROPOSAL_RETURN_URL");
          if (!targetUrl)
            throw new Error(
              "Environment variable PROPOSAL_RETURN_URL is missing",
            );
        }
      } else {
        // Generic Event Handling (e.g., DOCUMENT, CLAIM, etc.)
        this.logger.log(
          `Processing generic ${normalizedEvent} callback for ${normalizedInsurer}`,
        );
        parsedStatus = String(rawPayload.status || "SUCCESS").toUpperCase();
        targetUrl = this.configService.get<string>(
          `${normalizedEvent}_RETURN_URL`,
        );
      }

      // ── Trigger Backend Webhook Orchestration Service ──
      try {
        await this.webhookService.handleCallback(
          normalizedInsurer,
          callbackPayload,
          normalizedEvent,
        );
        this.logger.log(
          `Successfully executed handleCallback for ${normalizedEvent} transactionId=${transactionId}`,
        );
      } catch (err: any) {
        this.logger.error(
          `Failed handleCallback for ${normalizedEvent} transactionId=${transactionId}: ${err.message}`,
        );
      }

      // ── Return Browser Redirect OR Server JSON Response ──
      if (targetUrl) {
        const redirectUrl = new URL(targetUrl);
        redirectUrl.searchParams.set("status", parsedStatus.toLowerCase());
        if (transactionId)
          redirectUrl.searchParams.set("transactionId", transactionId);
        if (rawPayload.transno)
          redirectUrl.searchParams.set("transno", rawPayload.transno);
        if (parsedStatus !== "SUCCESS" && rawPayload.errorDescription) {
          redirectUrl.searchParams.set("reason", rawPayload.errorDescription);
        }

        this.logger.log(
          `Redirecting browser back to: ${redirectUrl.toString()}`,
        );
        return res.redirect(302, redirectUrl.toString());
      } else {
        const responseData: Record<string, any> = {
          status: parsedStatus,
        };
        if (transactionId) {
          responseData.transactionId = transactionId;
        }

        return res.json({
          success: true,
          message: `${normalizedEvent} callback processed successfully`,
          data: responseData,
        });
      }
    } catch (error: any) {
      this.logger.error(
        `Exception during handleUnifiedCallback: ${error.message}`,
      );
      return res.status(400).json({
        success: false,
        message: error.message || "Failed to process callback",
      });
    }
  }
}
