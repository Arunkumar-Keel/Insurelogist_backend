import { Controller, Get, Param, Query, Res, Logger } from "@nestjs/common";
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { Response } from "express";
import { ConfigService } from "@nestjs/config";
import { PaymentsService } from "./payments.service";

/**
 * PaymentsController handles the browser-side Payment Redirection URL.
 *
 * Context:
 *   GHI Payment Gateway flow has TWO callbacks:
 *
 *   1. SERVER-TO-SERVER WEBHOOK (async, no customer browser involved):
 *      POST /api/v1/webhook/ghi/payment/callback   ← GenericWebhookController
 *      → Requires JWT auth
 *      → Updates payment_transactions DB record
 *
 *   2. BROWSER REDIRECT (synchronous, customer-facing):
 *      GET  /api/v1/payments/ghi/callback?status=SUCCESS&refNo=xxx&orderId=xxx&amount=xxx
 *      → Handled HERE (PaymentsController)
 *      → No auth required (browser redirect from GHI PG page)
 *      → Triggers payment workflow as fallback (in case webhook hasn't arrived)
 *      → Verifies status from DB
 *      → Redirects customer browser to frontend success/failed/pending page
 */
@ApiTags("Payments")
@Controller("payments")
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly paymentsService: PaymentsService,
  ) {}

  /**
   * GET /api/v1/payments/:insurerCode/callback
   *
   * GHI redirects the customer's browser here after payment with all result
   * fields appended as query params:
   * ?status=SUCCESS&refNo=xxx&orderId=xxx&amount=10000&currency=INR
   *  &bankReferenceNo=xxx&paymentType=UPI&pgName=GHI_UAT_RAZOR_PAY
   *  &paymentDate=2024-08-10 07:00:46&functionCode=Collection&channelId=1000
   */
  @Get(":insurerCode/callback")
  @ApiOperation({
    summary: "Payment Gateway browser redirect handler",
    description:
      "GHI redirects the customer browser here after payment completion. " +
      "Triggers payment workflow as fallback, verifies status from DB, " +
      "then redirects customer to frontend success/failed/pending page.",
  })
  @ApiParam({
    name: "insurerCode",
    description: "Insurer code e.g. ghi",
    example: "ghi",
  })
  @ApiQuery({
    name: "status",
    required: false,
    description: "Payment status: SUCCESS / FAILED / PENDING",
  })
  @ApiQuery({
    name: "refNo",
    required: false,
    description: "Reference number / instanceKey",
  })
  @ApiQuery({
    name: "orderId",
    required: false,
    description: "Order ID from GHI PG",
  })
  @ApiQuery({ name: "amount", required: false, description: "Amount paid" })
  @ApiQuery({
    name: "currency",
    required: false,
    description: "Currency e.g. INR",
  })
  @ApiQuery({
    name: "bankReferenceNo",
    required: false,
    description: "Bank reference number",
  })
  @ApiQuery({
    name: "paymentType",
    required: false,
    description: "UPI / CARD / NETBANKING",
  })
  @ApiQuery({
    name: "pgName",
    required: false,
    description: "Payment gateway name e.g. GHI_UAT_RAZOR_PAY",
  })
  @ApiQuery({
    name: "paymentDate",
    required: false,
    description: "Payment date from GHI",
  })
  @ApiQuery({
    name: "functionCode",
    required: false,
    description: "GHI function code e.g. Collection",
  })
  @ApiQuery({
    name: "channelId",
    required: false,
    description: "GHI channel ID",
  })
  @ApiResponse({
    status: 302,
    description: "Redirects browser to frontend payment result page",
  })
  async handleRedirect(
    @Param("insurerCode") insurerCode: string,
    @Query() query: Record<string, string>,
    @Res() res: Response,
  ) {
    const frontendBase =
      this.configService.get<string>("FRONTEND_REDIRECT_URL") ||
      "https://keelisuat.in";

    // ── Step 1: Normalize GHI query params ─────────────────────────────────
    const pgStatus = query.status || query.paymentStatus || "UNKNOWN";
    const refNo = query.refNo || query.transactionId || "";
    const orderId = query.orderId || "";
    const amount = query.amount || "";
    const currency = query.currency || "INR";
    const bankRefNo = query.bankReferenceNo || "";
    const paymentType = query.paymentType || "";
    const pgName = query.pgName || "";
    const paymentDate = query.paymentDate || "";
    const functionCode = query.functionCode || "";
    const channelId = query.channelId || "";

    this.logger.log(
      `Payment redirect received | insurer: ${insurerCode} | pgStatus: ${pgStatus} | refNo: ${refNo} | orderId: ${orderId}`,
    );

    // ── Step 2: Fire-and-forget workflow trigger ────────────────────────────
    // Trigger PAYMENT_CALLBACK_WF in background.
    // This handles the case where:
    //   - Browser redirect arrived BEFORE the server-to-server webhook
    //   - Webhook was never delivered (GHI network issue)
    // Orchestrator is idempotent — safe to call even if webhook already ran.
    if (refNo) {
      this.paymentsService
        .triggerCallbackWorkflow(insurerCode, {
          status: pgStatus,
          refNo,
          orderId,
          amount,
          currency,
          bankReferenceNo: bankRefNo,
          paymentType,
          pgName,
          paymentDate,
          functionCode,
          channelId,
        })
        .catch(() => {
          /* already logged inside service */
        });
    }

    // ── Step 3: Verify payment status from DB ──────────────────────────────
    // Cross-check against DB to prevent spoofed redirects.
    // GHI could append ?status=SUCCESS even if payment failed.
    // DB (updated by webhook) is the source of truth.
    let verifiedStatus = pgStatus.toUpperCase();
    if (refNo) {
      const dbRecord = await this.paymentsService.getPaymentByRef(refNo);
      if (dbRecord) {
        const dbStatus = String(dbRecord.paymentStatus || "").toUpperCase();
        this.logger.debug(
          `DB payment status for refNo ${refNo}: ${dbStatus} | PG status: ${verifiedStatus}`,
        );
        // DB SUCCESS takes precedence over everything
        if (dbStatus === "SUCCESS") {
          verifiedStatus = "SUCCESS";
        } else if (dbStatus === "FAILED" && verifiedStatus !== "SUCCESS") {
          verifiedStatus = "FAILED";
        }
        // If DB still shows INITIATED (webhook not yet processed), trust PG status
      } else {
        this.logger.warn(
          `No DB record found for refNo: ${refNo} — trusting PG status: ${verifiedStatus}`,
        );
      }
    }

    // ── Step 4: Determine frontend path based on status ────────────────────
    let frontendPath: string;
    if (verifiedStatus === "SUCCESS" || verifiedStatus === "COMPLETED") {
      frontendPath = "/payment/success";
    } else if (verifiedStatus === "FAILED" || verifiedStatus === "FAILURE") {
      frontendPath = "/payment/failed";
    } else {
      frontendPath = "/payment/pending";
    }

    // ── Step 5: Build redirect URL ─────────────────────────────────────────
    const queryParams = new URLSearchParams({
      status: verifiedStatus,
      refNo,
      orderId,
      amount,
      currency,
      insurer: insurerCode.toUpperCase(),
      ...(bankRefNo && { bankRefNo }),
      ...(paymentType && { paymentType }),
      ...(pgName && { pgName }),
      ...(paymentDate && { paymentDate }),
    });

    const redirectUrl = `${frontendBase}${frontendPath}?${queryParams.toString()}`;
    this.logger.log(`Redirecting browser to: ${redirectUrl}`);

    return res.redirect(302, redirectUrl);
  }
}
