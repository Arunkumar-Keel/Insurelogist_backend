// D:\KEEL\Insurologist_Backend\apps\api-gateway\src\orchestration\webhook\generic-webhook.controller.ts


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
  Req,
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
  ) { }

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
    @Req() req: express.Request,
    @Res() res: express.Response,
  ) {
    try {
      const normalizedEvent = eventType.toUpperCase();
      const normalizedInsurer =
        insurerCode.toUpperCase() === "CM" ||
          insurerCode.toUpperCase() === "CHOLA"
          ? "CM"
          : insurerCode.toUpperCase();

      console.log(`\n================= [INCOMING WEBHOOK] =================`);
      console.log(`Method: ${req.method} | URL: ${req.originalUrl}`);
      console.log(`Headers:`, req.headers);
      console.log(`Query:`, query);
      console.log(`Body:`, body);
      console.log(`======================================================\n`);

      this.logger.log(
        `Received [${req.method}] ${normalizedEvent} callback for provider: ${normalizedInsurer} | url: ${req.originalUrl}`,
      );

      // BillDesk PGI sends x-www-form-urlencoded POST with 'msg' field.
      // NestJS sometimes delivers the urlencoded body as a raw string in body itself
      // or wraps it differently. Ensure we always extract 'msg' correctly.
      let parsedBody = body;
      if (typeof body === "string" && body.includes("msg=")) {
        try {
          const qs = require("querystring");
          parsedBody = qs.parse(body);
        } catch {}
      }
      const rawPayload = { ...query, ...parsedBody };
      let parsedStatus = "SUCCESS";
      let transactionId =
        rawPayload.transactionId ||
        rawPayload.transactionNumber ||
        rawPayload.transactionNo ||
        rawPayload.Transaction_ID ||
        rawPayload.target ||
        // Changes made for Liberty: extract PayU/Liberty webhook Txnid, Status, Amount, and bank reference keys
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
      console.log(rawPayload, "rawPayloadrawPayload");

      // ── Kotak (PayU) payment return: own handler, other insurers are untouched ──
      if (normalizedEvent === "PAYMENT" && normalizedInsurer === "KOTAK") {
        return await this.handleKotakPayuReturn(rawPayload, res);
      }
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
            normalizedInsurer === "NIC" || normalizedInsurer === "NATIONAL"
              ? (process.env.NIC_MOTOR_PAYMENT_CHECKSUM_KEY ?? "")
              : (process.env.CHOLA_MOTOR_PAYMENT_CHECKSUM_KEY ?? "");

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
          const TxnReferenceNo = parts[2] || "";
          const bankRefNo = parts[3] || "";
          const rawAmount = parts[4] || "";
          const amount = rawAmount ? String(parseFloat(rawAmount)) : rawAmount;
          const currency = parts[8] || "INR";
          const paymentDate = parts[13] || "";
          const authStatus = parts[14];
          const subBillerId = parts[17] || "";
          const errorStatus = parts[23] || "";
          const errorDescription = parts[24] || "";

          parsedStatus =
            authStatus === "0300" || authStatus === "300"
              ? "SUCCESS"
              : "FAILED";
          callbackPayload = {
            orderId: transactionId,
            status: parsedStatus,
            amount,
            bankRefNo,
            currency,
            paymentDate,
            errorStatus,
            errorDescription,
            TxnReferenceNo,
            merchantId: parts[0],
            subBillerId,
            additionalInfo2: subBillerId,
          };

          targetUrl = this.resolvePaymentTargetUrl(parsedStatus, query, rawPayload);

          if (!targetUrl) {
            throw new Error(
              `Environment variable ${parsedStatus === "SUCCESS" ? "PAYMENT_RETURN_URL" : "PAYMENT_RETURN_FAILED_URL"} is missing`,
            );
          }
        } else {
          // Case B: Direct JSON / Form / URL params / Redirect Payment callback
          this.logger.log(
            `Processing Payment callback for ${normalizedInsurer}`,
          );
          const incomingStatus =
            rawPayload.status ??
            query.status ??
            rawPayload.ReturnVal ??
            rawPayload.returnVal ??
            rawPayload.transStatus ??
            rawPayload.paymentStatus ??
            rawPayload.payment_status ??
            rawPayload.StatusCode ??
            rawPayload.statusCode ??
            rawPayload.txnStatus ??
            rawPayload.STATUS ??
            rawPayload.Status;

          if (incomingStatus !== undefined && incomingStatus !== null && incomingStatus !== "") {
            const s = String(incomingStatus).toUpperCase();
            if (["FAILED", "FAILURE", "FAIL", "CANCEL", "CANCELLED", "DECLINED", "0", "FALSE"].includes(s)) {
              parsedStatus = "FAILED";
            } else if (["0300", "300", "SUCCESS", "TRUE", "1"].includes(s)) {
              parsedStatus = "SUCCESS";
            } else {
              parsedStatus = s;
            }
          } else if (rawPayload.transactionNumber || rawPayload.target || rawPayload.transactionId || rawPayload.Txnid || rawPayload.txnid) {
            // When callback is received at successReturnUrl / callback with a transactionNumber without failure indication
            parsedStatus = "SUCCESS";
          } else {
            // Default to SUCCESS for payment callbacks (including RS callback)
            this.logger.log(`No explicit failure status received for ${normalizedInsurer}. Passing status as SUCCESS.`);
            parsedStatus = "SUCCESS";
          }

          callbackPayload = {
            ...rawPayload,
            orderId: rawPayload.orderId || transactionId,
            transactionId: transactionId || rawPayload.transactionId,
            transactionNumber: rawPayload.transactionNumber || rawPayload.transactionNo,
            status: parsedStatus,
            amount: rawPayload.amount || rawPayload.Amount || rawPayload.premium || "",
            bankRefNo: rawPayload.bankRefNo || rawPayload.bankReferenceNo || rawPayload.bank_ref_num || rawPayload.Mihpayid || "",
            errorStatus: parsedStatus === "SUCCESS" ? "" : "ERROR",
            errorDescription: rawPayload.reason || rawPayload.message || rawPayload.errorDescription || "",
            TxnReferenceNo:
              rawPayload.TxnReferenceNo ||
              rawPayload.txnReferenceNo ||
              rawPayload.billdeskTxnRef ||
              rawPayload.transactionNumber ||
              rawPayload.transactionId ||
              "",
            merchantId: rawPayload.merchantId || "",
          };

          targetUrl = this.resolvePaymentTargetUrl(parsedStatus, query, rawPayload);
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
      let parsedCallbackData: any = {};
      try {
        const callbackResult = await this.webhookService.handleCallback(
          normalizedInsurer,
          callbackPayload,
          normalizedEvent,
        );
        this.logger.log(
          `Successfully executed handleCallback for ${normalizedEvent} transactionId=${transactionId} | callbackData=${JSON.stringify(callbackResult?.data || null)}`,
        );

        if (callbackResult?.data) {
          try {
            parsedCallbackData =
              typeof callbackResult.data === "string"
                ? JSON.parse(callbackResult.data)
                : callbackResult.data;
          } catch { }
        }
        const detectedLob = parsedCallbackData?.lob;
        const isSharedFromCallback = Boolean(
          parsedCallbackData?.isSharedPayment ||
          parsedCallbackData?.isCustomerShare ||
          parsedCallbackData?.isShare,
        );

        if (normalizedEvent === "PAYMENT") {
          targetUrl = this.resolvePaymentTargetUrl(
            parsedStatus,
            query,
            rawPayload,
            isSharedFromCallback,
            detectedLob,
          );
        }
      } catch (err: any) {
        this.logger.error(
          `Failed handleCallback for ${normalizedEvent} transactionId=${transactionId}: ${err.message}`,
        );
      }

      const isShareDetected = Boolean(
        this.hasShareFlag(query) ||
        this.hasShareFlag(rawPayload),
      );

      // ── Return Browser Redirect OR Server JSON Response ──
      if (targetUrl) {
        let redirectUrl: URL;
        try {
          redirectUrl = new URL(targetUrl);
        } catch {
          redirectUrl = new URL(targetUrl, "http://localhost:3002");
        }

        const isSuccess = parsedStatus === "SUCCESS";
        redirectUrl.searchParams.set("status", parsedStatus);
        redirectUrl.searchParams.set("success", isSuccess ? "true" : "false");
        redirectUrl.searchParams.set("paymentStatus", parsedStatus);

        const isLiberty =
          normalizedInsurer === "LGI" ||
          normalizedInsurer === "LIBERTY" ||
          normalizedInsurer === "LIBERTY_GENERAL";

        if (normalizedEvent === "KYC" && isLiberty) {
          redirectUrl.searchParams.set("kycStatus", isSuccess ? "SUCCESS" : "FAILED");
          const cKycNoVal =
            rawPayload.cKycNumber ||
            rawPayload.ckycNo ||
            rawPayload.CKYC_No ||
            rawPayload.ProposerCKYC_No ||
            rawPayload.cKycNo ||
            callbackPayload?.cKycNumber ||
            callbackPayload?.ckycNo;
          if (cKycNoVal) {
            redirectUrl.searchParams.set("cKycNumber", String(cKycNoVal));
            redirectUrl.searchParams.set("ckycNo", String(cKycNoVal));
          }
          const icKycNoVal =
            rawPayload.IC_KYC_No ||
            rawPayload.KYC_IC_KYC_No ||
            rawPayload.icKycNo ||
            callbackPayload?.IC_KYC_No ||
            callbackPayload?.KYC_IC_KYC_No;
          if (icKycNoVal) {
            redirectUrl.searchParams.set("IC_KYC_No", String(icKycNoVal));
            redirectUrl.searchParams.set("icKycNo", String(icKycNoVal));
          }
          const kycReqNoVal =
            rawPayload.Aggregator_KYC_Req_No ||
            rawPayload.kycReqNo ||
            callbackPayload?.Aggregator_KYC_Req_No;
          if (kycReqNoVal) {
            redirectUrl.searchParams.set("Aggregator_KYC_Req_No", String(kycReqNoVal));
          }
        }

        const orderIdVal =
          callbackPayload.orderId ||
          rawPayload.orderId ||
          transactionId ||
          "";
        if (orderIdVal) {
          redirectUrl.searchParams.set("orderId", String(orderIdVal));
        }

        const refNoVal =
          rawPayload.refNo ||
          rawPayload.referenceNo ||
          transactionId ||
          orderIdVal ||
          "";
        if (refNoVal) {
          redirectUrl.searchParams.set("refNo", String(refNoVal));
          redirectUrl.searchParams.set("referenceNo", String(refNoVal));
        }

        if (transactionId) {
          redirectUrl.searchParams.set("transactionId", String(transactionId));
        }
        if (callbackPayload.TxnReferenceNo) {
          redirectUrl.searchParams.set("TxnReferenceNo", String(callbackPayload.TxnReferenceNo));
        }
        if (rawPayload.transno) {
          redirectUrl.searchParams.set("transno", String(rawPayload.transno));
        }

        const amountVal = rawPayload.amount || rawPayload.Amount || rawPayload.premium || callbackPayload.amount;
        if (amountVal) {
          redirectUrl.searchParams.set("amount", String(amountVal));
        }

        const currencyVal = rawPayload.currency || callbackPayload.currency || "INR";
        if (currencyVal) {
          redirectUrl.searchParams.set("currency", String(currencyVal));
        }

        if (normalizedInsurer) {
          redirectUrl.searchParams.set("insurer", normalizedInsurer.toUpperCase());
        }

        const entityIdVal =
          rawPayload.entityId ||
          parsedCallbackData?.entityId ||
          parsedCallbackData?.journeyId;
        if (entityIdVal) {
          redirectUrl.searchParams.set("entityId", String(entityIdVal));
        }

        const proposalNoVal =
          rawPayload.proposalNo ||
          rawPayload.policyNumber ||
          parsedCallbackData?.proposalNo ||
          parsedCallbackData?.policyNo;
        if (proposalNoVal) {
          redirectUrl.searchParams.set("proposalNo", String(proposalNoVal));
        }

        if (isShareDetected) {
          redirectUrl.searchParams.set("isShare", "true");
        }

        if (!isSuccess) {
          const failReason =
            rawPayload.errorDescription ||
            rawPayload.reason ||
            rawPayload.message ||
            rawPayload.error ||
            rawPayload.errorMessage ||
            callbackPayload.errorDescription ||
            "Payment failed or was cancelled";
          redirectUrl.searchParams.set("reason", String(failReason));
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
        if (callbackPayload.TxnReferenceNo) {
          responseData.TxnReferenceNo = callbackPayload.TxnReferenceNo;
        }
        if (isShareDetected) {
          responseData.isShare = true;
          responseData.isSharedPayment = true;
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

  /**
   * Determine whether to redirect to Agent Portal or Customer Public Page
   */
  /**
   * Determine whether to redirect to Agent Portal or Customer Public Page
   */
  private resolvePaymentTargetUrl(
    parsedStatus: string,
    query: any,
    rawPayload: any,
    isShared?: boolean,
    detectedLob?: string,
  ): string {
    const isCustomerShare = Boolean(
      isShared || this.hasShareFlag(query) || this.hasShareFlag(rawPayload),
    );

    const defaultSuccessUrl =
      this.configService.get<string>("PAYMENT_RETURN_URL");

    const defaultFailedUrl =
      this.configService.get<string>("PAYMENT_RETURN_FAILED_URL");

    if (isCustomerShare) {
      // Customer Share Flow: Redirect to customer-facing success/failure page
      const customerSuccessUrl =
        this.configService.get<string>("CUSTOMER_PAYMENT_RETURN_URL") ||
        defaultSuccessUrl
          ?.replace("/en/health", "/front-pages")
          ?.replace("/en/insurelogist", "/front-pages");

      const customerFailedUrl =
        this.configService.get<string>("CUSTOMER_PAYMENT_RETURN_FAILED_URL") ||
        defaultFailedUrl
          ?.replace("/en/health", "/front-pages")
          ?.replace("/en/insurelogist", "/front-pages");

      const resolvedCustomerUrl =
        (parsedStatus === "SUCCESS" ? customerSuccessUrl : customerFailedUrl) ||
        "";

      this.logger.log(
        `Customer share flow detected (isShared=${Boolean(isShared)}) — redirecting to customer screen: ${resolvedCustomerUrl}`,
      );

      return resolvedCustomerUrl;
    }

    const resolvedDefaultUrl =
      (parsedStatus === "SUCCESS" ? defaultSuccessUrl : defaultFailedUrl) || "";
    this.logger.log(
      `Standard agent payment redirect (isCustomerShare=false) — targetUrl: ${resolvedDefaultUrl}`,
    );
    return resolvedDefaultUrl;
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

  // ============================================================================================
  // KOTAK / PAYU PAYMENT RETURN
  // PayU posts the result from the customer's browser to surl/furl. This handler:
  //   1. checks PayU's reverse hash (sha512) so a forged "success" post is rejected,
  //   2. cross-checks the txnid with PayU's Verify Payment API (status + amount),
  //   3. runs the normal handleCallback (payment record update) with the same payload shape as BillDesk,
  //   4. redirects to udf1 (success page) / udf2 (failure page): the URLs set in kotak.payment.js, signed by the hash.
  // Needs the PayU merchant salt in the gateway env: KOTAK_PAYU_SALT (optional: KOTAK_PAYU_VERIFY_URL,
  // default https://test.payu.in/merchant/postservice.php?form=2).
  // ============================================================================================
  private payuResponseHash(p: any, salt: string): string {
    const crypto = require("crypto");
    let str = [
      salt, p.status ?? "", "", "", "", "", "",
      p.udf5 ?? "", p.udf4 ?? "", p.udf3 ?? "", p.udf2 ?? "", p.udf1 ?? "",
      p.email ?? "", p.firstname ?? "", p.productinfo ?? "", p.amount ?? "", p.txnid ?? "", p.key ?? "",
    ].join("|");
    if (p.additionalCharges) str = `${p.additionalCharges}|${str}`;
    return crypto.createHash("sha512").update(str, "utf8").digest("hex");
  }

  private async payuVerifyPayment(
    txnid: string,
    key: string,
    salt: string,
  ): Promise<{ reachable: boolean; status?: string; amount?: string }> {
    try {
      const crypto = require("crypto");
      const url =
        this.configService.get<string>("KOTAK_PAYU_VERIFY_URL") ||
        "https://test.payu.in/merchant/postservice.php?form=2";
      const command = "verify_payment";
      const hash = crypto
        .createHash("sha512")
        .update([key, command, txnid, salt].join("|"), "utf8")
        .digest("hex");
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ key, command, var1: txnid, hash }).toString(),
      });
      const json: any = await resp.json();
      const t = json?.transaction_details?.[txnid];
      if (!t) return { reachable: true };
      return { reachable: true, status: String(t.status ?? "").toLowerCase(), amount: String(t.amt ?? t.amount ?? "") };
    } catch (e: any) {
      this.logger.warn(`PayU verify call failed for txnid=${txnid}: ${e.message}`);
      return { reachable: false };
    }
  }

  private async handleKotakPayuReturn(p: any, res: express.Response) {
    const crypto = require("crypto");
    const txnid = String(p.txnid ?? "");
    const salt = this.configService.get<string>("KOTAK_PAYU_SALT") ?? "";
    const key = String(p.key ?? "");
    const payuStatus = String(p.status ?? "").toLowerCase();

    // 1) hash check (fail closed: no salt / no hash / mismatch = not verified)
    let verified = false;
    if (!salt) {
      this.logger.error("KOTAK_PAYU_SALT is not set in the gateway env: PayU payments cannot be verified");
    } else if (p.hash && txnid) {
      const expected = this.payuResponseHash(p, salt);
      const got = String(p.hash).toLowerCase();
      verified = expected.length === got.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got));
      if (!verified) this.logger.warn(`PayU hash mismatch for txnid=${txnid}`);
    }

    // 2) cross-check with PayU Verify Payment API (only for a verified "success")
    let success = verified && payuStatus === "success";
    let reason = String(p.error_Message || p.error || "");
    if (success) {
      const v = await this.payuVerifyPayment(txnid, key, salt);
      if (v.reachable) {
        const sameAmount = Number(v.amount) === Number(p.amount);
        if (v.status !== "success" || !sameAmount) {
          success = false;
          reason = `PayU verification failed (status=${v.status ?? "n/a"}, amount=${v.amount ?? "n/a"})`;
          this.logger.warn(`${reason} txnid=${txnid}`);
        }
      } else {
        this.logger.warn(`PayU verify API unreachable, relying on the verified hash for txnid=${txnid}`);
      }
    }
    if (!verified) reason = reason || "PayU response could not be verified";
    const parsedStatus = success ? "SUCCESS" : "FAILED";

    // 3) normal callback processing (same payload shape as the BillDesk branch)
    try {
      await this.webhookService.handleCallback(
        "KOTAK",
        {
          orderId: txnid,
          status: parsedStatus,
          amount: p.amount || "",
          bankRefNo: p.bank_ref_num || "",
          errorStatus: success ? "" : String(p.error || "ERROR"),
          errorDescription: success ? "" : reason,
          billdeskTxnRef: p.mihpayid || "",
          merchantId: key,
        },
        "PAYMENT",
      );
      this.logger.log(`Kotak PayU handleCallback done txnid=${txnid} status=${parsedStatus}`);
    } catch (err: any) {
      this.logger.error(`Kotak PayU handleCallback failed txnid=${txnid}: ${err.message}`);
    }

    // 4) redirect: udf1 / udf2 are only trusted when the hash was verified; otherwise the env fallback
    const pick = (v: any) => {
      try {
        const u = new URL(String(v));
        return u.protocol === "http:" || u.protocol === "https:" ? String(v) : undefined;
      } catch {
        return undefined;
      }
    };
    const fromPayu = verified ? pick(success ? p.udf1 : p.udf2) : undefined;
    const target =
      fromPayu ||
      this.configService.get<string>(success ? "PAYMENT_RETURN_URL" : "PAYMENT_RETURN_FAILED_URL");

    if (!target) {
      return res.status(success ? 200 : 400).json({
        success,
        message: `Kotak payment ${parsedStatus.toLowerCase()}`,
        data: { status: parsedStatus, transactionId: txnid },
      });
    }
    const redirectUrl = new URL(target);
    redirectUrl.searchParams.set("status", parsedStatus.toLowerCase());
    if (txnid) redirectUrl.searchParams.set("transactionId", txnid);
    if (!success && reason) redirectUrl.searchParams.set("reason", reason);
    this.logger.log(`Redirecting browser back to: ${redirectUrl.toString()}`);
    return res.redirect(302, redirectUrl.toString());
  }

}
