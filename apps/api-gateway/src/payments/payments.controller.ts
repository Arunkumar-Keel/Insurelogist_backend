import { Controller, Get, Post, All, Body, Param, Query, Res, Logger, Sse, MessageEvent, SetMetadata, UseGuards, Req } from "@nestjs/common";
import { Observable } from "rxjs";
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
  ApiBearerAuth,
} from "@nestjs/swagger";
import type { Response } from "express";
import { ConfigService } from "@nestjs/config";
import * as crypto from "crypto";
import { ResponseFactory } from "@app/shared";
import { extractMeta } from "@app/shared/utils/request-meta.util";
import { JwtTokenGuard } from "../auth/guards/jwt-auth.guard";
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
  ) { }

  /**
   * Unified Dashboard SSE Endpoint: GET /api/v1/payments/realtime-updates
   *
   * Single API for Frontend Dashboard.
   * Requires JWT token (via Bearer authorization header or ?token= query parameter).
   * Role-based:
   *   - If is_superuser: true -> returns all records (or filtered by userId query param if passed).
   *   - If is_superuser: false -> returns only that particular user's data (strictly enforced).
   *
   * On connection, immediately delivers initial dashboard stats as the first event ('INITIAL_STATS'),
   * followed by continuous real-time updates ('POLICY_ISSUED', etc.) and heartbeat without page reload.
   */
  @Sse("realtime-updates")
  @UseGuards(JwtTokenGuard)
  @ApiBearerAuth("access-token")
  @SetMetadata("bypassResponseInterceptor", true)
  @ApiOperation({
    summary: "Unified Real-time SSE event stream for dashboard stats & live policy updates",
    description:
      "Frontend connects via EventSource('/api/v1/payments/realtime-updates'). Requires Bearer Token or query token. If is_superuser is true, gets all data; if false, gets only that particular user's data.",
  })
  @ApiQuery({ name: "token", required: false, description: "JWT access token (for EventSource in browser)" })
  @ApiQuery({ name: "userId", required: false, description: "Filter by user ID (superusers only)" })
  @ApiQuery({ name: "gProductId", required: false, description: "Filter by product ID" })
  sseRealtimeUpdates(
    @Query("userId") userId?: string,
    @Query("gProductId") gProductId?: string,
    @Req() req?: any,
  ): Observable<MessageEvent> {
    const meta = req ? extractMeta(req) : undefined;
    const user = req?.user || meta?.user || {};
    const isSuperuser = Boolean(
      user.is_superuser === true ||
      user.is_superuser === "true" ||
      user.is_superuser === 1 ||
      user.isSuperuser === true ||
      user.isSuperuser === "true" ||
      user.role === "Admin" ||
      user.roleName === "Admin" ||
      user.role === "Superuser" ||
      user.roleName === "Superuser" ||
      (Array.isArray(user.roles) && user.roles.some((r: any) => r === "Admin" || r === "Superuser" || r?.name === "Admin" || r?.name === "Superuser"))
    );

    const currentUserId =
      (user?.id !== undefined && user?.id !== null && user?.id !== "" ? String(user.id) : null) ||
      (user?.user_id !== undefined && user?.user_id !== null && user?.user_id !== "" ? String(user.user_id) : null) ||
      (user?.userId !== undefined && user?.userId !== null && user?.userId !== "" ? String(user.userId) : null) ||
      (user?.employee_id !== undefined && user?.employee_id !== null && user?.employee_id !== "" ? String(user.employee_id) : null) ||
      (user?.employeeId !== undefined && user?.employeeId !== null && user?.employeeId !== "" ? String(user.employeeId) : null) ||
      (user?.sub !== undefined && user?.sub !== null && user?.sub !== "" ? String(user.sub) : null) ||
      (meta?.createdBy && meta.createdBy !== "system" ? String(meta.createdBy) : null) ||
      (req?.headers?.["x-user-id"] ? String(req.headers["x-user-id"]) : null) ||
      (req?.headers?.["user-id"] ? String(req.headers["user-id"]) : null) ||
      undefined;

    const effectiveUserId = isSuperuser
      ? (userId || undefined)
      : (currentUserId || "__NO_USER__");

    return this.paymentsService.getPolicyStream({ userId: effectiveUserId, gProductId });
  }

  /**
   * GET /api/v1/payments/dashboard-stats
   *
   * Direct REST Endpoint to fetch dashboard metrics, product-wise stats, and recent policies with proposal metadata.
   * Role-based: superusers see all records, non-superusers see only their own data.
   */
  @Get("dashboard-stats")
  @UseGuards(JwtTokenGuard)
  @ApiBearerAuth("access-token")
  @ApiOperation({
    summary: "Get Unified Dashboard Stats & Recent Policies",
    description:
      "Fetches dashboard metrics, product & subproduct breakdown counts, and recent policies with metadata. Role-based: superusers see all records, non-superusers see only their own records.",
  })
  @ApiQuery({ name: "userId", required: false, description: "Filter by user ID (superusers only)" })
  @ApiQuery({ name: "gProductId", required: false, description: "Filter by product ID" })
  async getDashboardStats(
    @Query("userId") userId?: string,
    @Query("gProductId") gProductId?: string,
    @Req() req?: any,
  ) {
    const meta = req ? extractMeta(req) : undefined;
    const user = req?.user || meta?.user || {};
    const isSuperuser = Boolean(
      user.is_superuser === true ||
      user.is_superuser === "true" ||
      user.is_superuser === 1 ||
      user.isSuperuser === true ||
      user.isSuperuser === "true" ||
      user.role === "Admin" ||
      user.roleName === "Admin" ||
      user.role === "Superuser" ||
      user.roleName === "Superuser" ||
      (Array.isArray(user.roles) && user.roles.some((r: any) => r === "Admin" || r === "Superuser" || r?.name === "Admin" || r?.name === "Superuser"))
    );

    const currentUserId =
      (user?.id !== undefined && user?.id !== null && user?.id !== "" ? String(user.id) : null) ||
      (user?.user_id !== undefined && user?.user_id !== null && user?.user_id !== "" ? String(user.user_id) : null) ||
      (user?.userId !== undefined && user?.userId !== null && user?.userId !== "" ? String(user.userId) : null) ||
      (user?.employee_id !== undefined && user?.employee_id !== null && user?.employee_id !== "" ? String(user.employee_id) : null) ||
      (user?.employeeId !== undefined && user?.employeeId !== null && user?.employeeId !== "" ? String(user.employeeId) : null) ||
      (user?.sub !== undefined && user?.sub !== null && user?.sub !== "" ? String(user.sub) : null) ||
      (meta?.createdBy && meta.createdBy !== "system" ? String(meta.createdBy) : null) ||
      (req?.headers?.["x-user-id"] ? String(req.headers["x-user-id"]) : null) ||
      (req?.headers?.["user-id"] ? String(req.headers["user-id"]) : null) ||
      undefined;

    const effectiveUserId = isSuperuser
      ? (userId || undefined)
      : (currentUserId || "__NO_USER__");

    const stats = await this.paymentsService.getProposalDashboardStats({
      userId: effectiveUserId,
      gProductId,
    });
    return ResponseFactory.success(stats, "Dashboard stats fetched successfully");
  }

  /**
   * GET /api/v1/payments/policies
   *
   * Dedicated REST Endpoint to show all policies with pagination, search, filters, and proposal metadata.
   * Requires Bearer Token. Role-based: superusers see all records, non-superusers see only their own records.
   */
  @Get("policies")
  @UseGuards(JwtTokenGuard)
  @ApiBearerAuth("access-token")
  @ApiOperation({
    summary: "Get All Policies with Pagination & Filters (Requires Token)",
    description:
      "Fetches paginated list of all policies with proposal metadata, resolved product details, download status, and search filters. Role-based: superusers see all, non-superusers see only their own data.",
  })
  @ApiResponse({
    status: 200,
    description: "Policies fetched successfully",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Token missing or invalid",
  })
  @ApiQuery({ name: "page", required: false, type: Number, description: "Page number (default 1)" })
  @ApiQuery({ name: "limit", required: false, type: Number, description: "Items per page (default 10, max 100)" })
  @ApiQuery({ name: "search", required: false, type: String, description: "Search by proposal number, policy number, entity ID, order ID, or insurer code" })
  @ApiQuery({ name: "gProductId", required: false, type: String, description: "Filter by Product ID" })
  @ApiQuery({ name: "gSubProductId", required: false, type: String, description: "Filter by Sub-Product ID" })
  @ApiQuery({ name: "status", required: false, type: String, description: "Filter by status: 'ALL', 'SUCCESS', 'DOWNLOADED', 'PENDING_DOWNLOAD'" })
  @ApiQuery({ name: "userId", required: false, type: String, description: "Filter by User/Agent ID (superusers only)" })
  @ApiQuery({ name: "startDate", required: false, type: String, description: "Filter created on or after date (YYYY-MM-DD or ISO string)" })
  @ApiQuery({ name: "endDate", required: false, type: String, description: "Filter created on or before date (YYYY-MM-DD or ISO string)" })
  @ApiQuery({ name: "isDownloaded", required: false, type: Boolean, description: "Filter by policy downloaded status" })
  async getAllPolicies(
    @Query("page") page?: number,
    @Query("limit") limit?: number,
    @Query("search") search?: string,
    @Query("gProductId") gProductId?: string,
    @Query("gSubProductId") gSubProductId?: string,
    @Query("status") status?: string,
    @Query("userId") userId?: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
    @Query("isDownloaded") isDownloaded?: string | boolean,
    @Req() req?: any,
  ) {
    const meta = req ? extractMeta(req) : undefined;
    const user = req?.user || meta?.user || {};
    const isSuperuser = Boolean(
      user.is_superuser === true ||
      user.is_superuser === "true" ||
      user.is_superuser === 1 ||
      user.isSuperuser === true ||
      user.isSuperuser === "true" ||
      user.role === "Admin" ||
      user.roleName === "Admin" ||
      user.role === "Superuser" ||
      user.roleName === "Superuser" ||
      (Array.isArray(user.roles) && user.roles.some((r: any) => r === "Admin" || r === "Superuser" || r?.name === "Admin" || r?.name === "Superuser"))
    );

    const currentUserId =
      (user?.id !== undefined && user?.id !== null && user?.id !== "" ? String(user.id) : null) ||
      (user?.user_id !== undefined && user?.user_id !== null && user?.user_id !== "" ? String(user.user_id) : null) ||
      (user?.userId !== undefined && user?.userId !== null && user?.userId !== "" ? String(user.userId) : null) ||
      (user?.employee_id !== undefined && user?.employee_id !== null && user?.employee_id !== "" ? String(user.employee_id) : null) ||
      (user?.employeeId !== undefined && user?.employeeId !== null && user?.employeeId !== "" ? String(user.employeeId) : null) ||
      (user?.sub !== undefined && user?.sub !== null && user?.sub !== "" ? String(user.sub) : null) ||
      (meta?.createdBy && meta.createdBy !== "system" ? String(meta.createdBy) : null) ||
      (req?.headers?.["x-user-id"] ? String(req.headers["x-user-id"]) : null) ||
      (req?.headers?.["user-id"] ? String(req.headers["user-id"]) : null) ||
      undefined;

    const effectiveUserId = isSuperuser
      ? (userId || undefined)
      : (currentUserId || "__NO_USER__");

    const downloadedBool =
      isDownloaded === true || isDownloaded === "true"
        ? true
        : isDownloaded === false || isDownloaded === "false"
          ? false
          : undefined;

    const result = await this.paymentsService.getAllPolicies({
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 10,
      search,
      gProductId,
      gSubProductId,
      status,
      userId: effectiveUserId,
      startDate,
      endDate,
      isDownloaded: downloadedBool,
      meta,
    });
    return ResponseFactory.success(result, "Policies fetched successfully");
  }

  /**
   * POST /api/v1/payments/policies/:id/retry-ocr-upload
   *
   * Manually retry uploading policy document to OCR endpoint (api/v1/common/policy-upload/)
   */
  @Post("policies/:id/retry-ocr-upload")
  @UseGuards(JwtTokenGuard)
  @ApiBearerAuth("access-token")
  @ApiOperation({
    summary: "Retry OCR Policy Upload",
    description: "Retries sending policy copy to api/v1/common/policy-upload/ for a specific proposal/policy record.",
  })
  @ApiParam({ name: "id", type: String, description: "Proposal Transaction ID or Reference Number" })
  @ApiResponse({ status: 200, description: "OCR upload retry initiated successfully" })
  async retryPolicyOcrUpload(@Param("id") id: string, @Req() req?: any) {
    const meta = req ? extractMeta(req) : undefined;
    const result = await this.paymentsService.retryPolicyOcrUpload(id, meta);
    if (!result.success) {
      return ResponseFactory.badRequest(result.message);
    }
    return ResponseFactory.success(result.data, result.message);
  }

  /**

   * GET /api/v1/payments/proposal-payment-details
   *
   * Option 2: Query params based lookup
   * Fetches both Proposal data AND Payment data in one single response.
   */
  @Get("proposal-payment-details")
  @ApiOperation({
    summary: "Get linked Proposal & Payment details by query params (Public)",
    description:
      "Fetches both Proposal and Payment data (all cards + raw outputs) in a single response using query parameters.",
  })
  @ApiQuery({ name: "instanceId", required: false, description: "Generic instance ID or entity ID" })
  @ApiQuery({ name: "proposalInstanceId", required: false, description: "Proposal workflow instance ID" })
  @ApiQuery({ name: "paymentInstanceId", required: false, description: "Payment workflow instance ID" })
  @ApiQuery({ name: "entityId", required: false, description: "Journey entity ID" })
  async getProposalPaymentDetailsByQuery(
    @Query("instanceId") instanceId?: string,
    @Query("proposalInstanceId") proposalInstanceId?: string,
    @Query("paymentInstanceId") paymentInstanceId?: string,
    @Query("entityId") entityId?: string,
  ) {
    const result = await this.paymentsService.getProposalPaymentDetails({
      instanceId,
      proposalInstanceId,
      paymentInstanceId,
      entityId,
    });
    return ResponseFactory.success(
      result,
      "Proposal and payment details retrieved successfully",
    );
  }

  /**
   * GET /api/v1/payments/proposal-payment-details/:instanceId
   *
   * Option 3: Path param based lookup
   * Accepts proposal instance ID, payment instance ID, or entity ID in URL path.
   */
  @Get("proposal-payment-details/:instanceId")
  @ApiOperation({
    summary: "Get linked Proposal & Payment details by instance ID (Public)",
    description:
      "Fetches both Proposal and Payment data in a single response using path instanceId (proposal, payment, or entity ID).",
  })
  @ApiParam({ name: "instanceId", description: "Proposal instance ID, Payment instance ID, or Entity ID" })
  @ApiQuery({ name: "proposalInstanceId", required: false })
  @ApiQuery({ name: "paymentInstanceId", required: false })
  @ApiQuery({ name: "entityId", required: false })
  async getProposalPaymentDetailsByParam(
    @Param("instanceId") instanceId: string,
    @Query("proposalInstanceId") proposalInstanceId?: string,
    @Query("paymentInstanceId") paymentInstanceId?: string,
    @Query("entityId") entityId?: string,
  ) {
    const result = await this.paymentsService.getProposalPaymentDetails({
      instanceId,
      proposalInstanceId,
      paymentInstanceId,
      entityId,
    });
    return ResponseFactory.success(
      result,
      "Proposal and payment details retrieved successfully",
    );
  }

  /**
   * Polling Endpoint: GET /api/v1/payments/status/:instanceId
   *
   * Fast polling endpoint for frontend to check if payment is SUCCESS, FAILED, or PENDING.
   * Accepts paymentInstanceId (workflow UUID), orderId, or transactionId (e.g. PY000000197242).
   */
  @Get("status/:instanceId")
  @ApiOperation({
    summary: "Poll Payment Status by Payment Instance ID or Order ID (Public)",
    description:
      "Frontend polling endpoint to check payment outcome. Accepts paymentInstanceId (workflow UUID), orderId, or transactionId. Returns isSuccess, isFailed, isPending, and payment details.",
  })
  @ApiParam({
    name: "instanceId",
    description: "Payment instance UUID (e.g. 641eb528-6763-45c5-afe9-6e586fcf8401) or orderId (e.g. PY000000197242)",
  })
  async getPaymentStatusByParam(@Param("instanceId") instanceId: string) {
    const result = await this.paymentsService.getPaymentStatus(instanceId);
    return ResponseFactory.success(result, "Payment status retrieved successfully");
  }

  /**
   * GET /api/v1/payments/:insurerCode/callback
   *
   * GHI redirects the customer's browser here after payment with all result
   * fields appended as query params:
   * ?status=SUCCESS&refNo=xxx&orderId=xxx&amount=10000&currency=INR
   *  &bankReferenceNo=xxx&paymentType=UPI&pgName=GHI_UAT_RAZOR_PAY
   *  &paymentDate=2024-08-10 07:00:46&functionCode=Collection&channelId=1000
   */
  @All(":insurerCode/callback")
  @ApiOperation({
    summary: "Payment Gateway browser redirect & frontend SDK callback handler",
    description:
      "Insurer payment gateway redirects the customer browser here after payment completion, " +
      "or frontend posts SDK checkout response ({ orderId/razorpayOrderId, paymentId/razorpayPaymentId, signature/razorpaySignature, gateway }) here for DB-driven server-side verification. " +
      "Supports both GET/POST browser redirects (302) and JSON API calls.",
  })
  @ApiParam({
    name: "insurerCode",
    description: "Insurer code e.g. ghi, star, sbi",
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
    description: "Order ID from insurer PG",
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
    description: "Payment date from insurer",
  })
  @ApiQuery({
    name: "functionCode",
    required: false,
    description: "Insurer function code e.g. Collection",
  })
  @ApiQuery({
    name: "channelId",
    required: false,
    description: "Insurer channel ID",
  })
  @ApiResponse({
    status: 302,
    description: "Redirects browser to frontend payment result page (or returns 200 JSON for AJAX/fetch calls)",
  })
  async handleRedirect(
    @Param("insurerCode") insurerCode: string,
    @Query() query: Record<string, string>,
    @Body() body: Record<string, any>,
    @Res() res: Response,
    @Req() req?: any,
  ) {
    return this.processPaymentCallback({
      insurerCode,
      query,
      body,
      res,
      req,
      forceJson: false,
    });
  }

  /**
   * Dedicated JSON verification endpoint for frontend SDK checkouts:
   * POST /api/v1/payments/:insurerCode/verify
   */
  @Post(":insurerCode/verify")
  @ApiOperation({
    summary: "Verify frontend SDK payment and process callback",
    description:
      "Accepts gateway SDK response fields (orderId/razorpayOrderId/razorpay_order_id, paymentId/razorpayPaymentId/razorpay_payment_id, signature/razorpaySignature/razorpay_signature, optional gateway) from the frontend, verifies signature & live gateway status using DB-configured API Engine endpoints, triggers PAYMENT_CALLBACK_WF, and returns JSON with verified status and redirectUrl.",
  })
  @ApiParam({
    name: "insurerCode",
    description: "Insurer code from GeneralInsurer master (e.g. ghi, sbi)",
    example: "sbi",
  })
  async verifyPayment(
    @Param("insurerCode") insurerCode: string,
    @Query() query: Record<string, string>,
    @Body() body: Record<string, any>,
    @Res() res: Response,
    @Req() req?: any,
  ) {
    return this.processPaymentCallback({
      insurerCode,
      query,
      body,
      res,
      req,
      forceJson: true,
    });
  }

  private async processPaymentCallback(params: {
    insurerCode: string;
    query: Record<string, string>;
    body: Record<string, any>;
    res: Response;
    req?: any;
    forceJson: boolean;
  }) {
    const { insurerCode, query, body, res, req, forceJson } = params;
    const frontendBase =
      this.configService.get<string>("FRONTEND_REDIRECT_URL") ||
      "https://keelisuat.in";

    // ── Step 1: Merge query and body params (supports both GET and POST redirects) ──
    const incomingData: Record<string, any> = {
      ...(body || {}),
      ...(query || {}),
    };

    const explicitRazorpayFields = Boolean(
      incomingData.razorpayOrderId ||
        incomingData.razorpay_order_id ||
        incomingData.razorpayPaymentId ||
        incomingData.razorpay_payment_id ||
        incomingData.razorpaySignature ||
        incomingData.razorpay_signature,
    );
    const sdkGateway = String(
      incomingData.gateway ||
        incomingData.pgName ||
        (explicitRazorpayFields ? "RAZORPAY" : ""),
    ).trim();
    const sdkSignature = String(
      incomingData.razorpaySignature ||
        incomingData.razorpay_signature ||
        incomingData.signature ||
        "",
    ).trim();
    const requiresGatewayVerification = Boolean(
      forceJson || sdkSignature || explicitRazorpayFields,
    );
    const sdkOrderId = requiresGatewayVerification
      ? String(
          incomingData.razorpayOrderId ||
            incomingData.razorpay_order_id ||
            incomingData.orderId ||
            incomingData.order_id ||
            incomingData.OrderId ||
            incomingData.orderid ||
            "",
        ).trim()
      : "";
    const sdkPaymentId = requiresGatewayVerification
      ? String(
          incomingData.razorpayPaymentId ||
            incomingData.razorpay_payment_id ||
            incomingData.paymentId ||
            incomingData.payment_id ||
            "",
        ).trim()
      : "";

    let rawStatus = incomingData.status || incomingData.paymentStatus || "";
    let rawRefNo =
      incomingData.refNo ||
      incomingData.RefNo ||
      incomingData.referenceNo ||
      incomingData.ReferenceNo ||
      incomingData.transactionId ||
      incomingData.transactionNumber ||
      incomingData.transactionNo ||
      incomingData.Transaction_ID ||
      incomingData.target ||
      incomingData.proposalNo ||
      incomingData.merchantTxnNo ||
      sdkOrderId ||
      "";
    let rawOrderId =
      sdkOrderId ||
      incomingData.orderId ||
      incomingData.orderid ||
      incomingData.OrderId ||
      incomingData.payment_id ||
      incomingData.order_id ||
      incomingData.collectionRefNo ||
      "";
    let rawAmount = incomingData.amount || "";
    let rawCurrency = incomingData.currency || "INR";
    let rawBankRefNo =
      incomingData.bankReferenceNo ||
      incomingData.bank_ref_no ||
      incomingData.bankRefNo ||
      sdkPaymentId ||
      "";
    let paymentDate = incomingData.paymentDate || incomingData.datetime || "";
    let paymentType = incomingData.paymentType || "";
    let pgName = incomingData.pgName || "";
    const functionCode = incomingData.functionCode || "";
    const channelId = incomingData.channelId || "";

    if (insurerCode.toLowerCase() === "ghi") {
      if (rawStatus) rawStatus = this.decryptGhiParam(rawStatus);
      if (rawAmount) rawAmount = this.decryptGhiParam(rawAmount);
      if (rawCurrency) rawCurrency = this.decryptGhiParam(rawCurrency);
      if (rawOrderId) rawOrderId = this.decryptGhiParam(rawOrderId);
      if (rawRefNo) rawRefNo = this.decryptGhiParam(rawRefNo);
      if (rawBankRefNo) rawBankRefNo = this.decryptGhiParam(rawBankRefNo);
      if (paymentDate) paymentDate = this.decryptGhiParam(paymentDate);
    }

    // Map insurer status to standard status using canonical status normalizer
    let pgStatus = rawStatus;
    let verifyReason: string | undefined;
    let resolvedGatewayPaymentId = sdkPaymentId;
    let gatewaySignatureValid: boolean | null = null;
    let gatewayConfigMissing = false;

    if (requiresGatewayVerification) {
      const verifyResult = await this.paymentsService.verifyPaymentWithGateway({
        insurerCode,
        gateway: sdkGateway || undefined,
        orderId: sdkOrderId || rawOrderId,
        paymentId: sdkPaymentId,
        signature: sdkSignature,
      });
      pgStatus = verifyResult.status;
      verifyReason = verifyResult.reason;
      gatewaySignatureValid = verifyResult.signatureValid;
      gatewayConfigMissing = Boolean(verifyResult.configMissing);
      resolvedGatewayPaymentId = verifyResult.paymentId || sdkPaymentId;
      if (verifyResult.orderId) {
        rawOrderId = verifyResult.orderId;
        rawRefNo = verifyResult.orderId;
      }
      if (verifyResult.amount != null) rawAmount = verifyResult.amount;
      if (verifyResult.currency) rawCurrency = verifyResult.currency;
      if (verifyResult.bankReferenceNo) rawBankRefNo = verifyResult.bankReferenceNo;
      if (verifyResult.paymentType != null) paymentType = verifyResult.paymentType;
      if (verifyResult.paymentDate != null) paymentDate = verifyResult.paymentDate;
      if (verifyResult.gateway && verifyResult.gateway !== "GATEWAY") {
        pgName = verifyResult.gateway;
      }
    } else {
      pgStatus = this.paymentsService.normalizePaymentStatus(
        rawStatus,
        pgName || incomingData.gateway || "",
      );
    }

    const refNo = rawRefNo;
    const orderId = rawOrderId;

    const candidateLookupKeys = Array.from(
      new Set(
        [
          refNo,
          orderId,
          sdkOrderId,
          resolvedGatewayPaymentId,
          rawRefNo,
          rawOrderId,
          incomingData.refNo,
          incomingData.referenceNo,
          incomingData.orderId,
          incomingData.collectionRefNo,
          incomingData.transactionId,
          incomingData.transactionNumber,
          incomingData.transactionNo,
          incomingData.Transaction_ID,
          incomingData.target,
        ].filter(Boolean) as string[],
      ),
    );

    // Pre-check existing DB payment record for amount validation and replay detection
    let preCheckDbRecord: any = null;
    for (const key of candidateLookupKeys) {
      preCheckDbRecord = await this.paymentsService.getPaymentByRef(key);
      if (preCheckDbRecord) break;
    }
    const wasAlreadySuccessInDb = Boolean(
      preCheckDbRecord &&
        this.paymentsService.normalizePaymentStatus(
          preCheckDbRecord.paymentStatus,
          pgName || sdkGateway || (preCheckDbRecord as any)?.pgName,
        ) === "SUCCESS",
    );

    if (
      requiresGatewayVerification &&
      pgStatus === "SUCCESS" &&
      !gatewayConfigMissing &&
      preCheckDbRecord?.amount != null &&
      Number(preCheckDbRecord.amount) > 0 &&
      rawAmount !== "" &&
      Number.isFinite(Number(rawAmount)) &&
      Math.abs(Number(rawAmount) - Number(preCheckDbRecord.amount)) > 0.01
    ) {
      this.logger.error(
        `Verified payment amount mismatch for orderId=${orderId}: verified=${rawAmount} expected=${preCheckDbRecord.amount}`,
      );
      pgStatus = "FAILED";
      verifyReason = `Verified payment amount (${rawAmount}) does not match expected amount (${preCheckDbRecord.amount})`;
    }

    const amount = rawAmount;
    const currency = rawCurrency;
    const bankRefNo = rawBankRefNo;

    this.logger.log(
      `Payment redirect received | insurer: ${insurerCode} | sdkVerify: ${requiresGatewayVerification} | pgName: ${pgName} | rawStatus: ${rawStatus} | pgStatus: ${pgStatus} | refNo: ${refNo} | orderId: ${orderId} | amount: ${amount} | lookupKeys: ${candidateLookupKeys.join(", ")}`,
    );

    // ── Step 2: Trigger callback workflow (also resolves isSharedPayment from WorkflowInstance.contextData) ──
    let callbackResult: { isSharedPayment?: boolean } | null = null;
    if ((refNo || orderId) && gatewaySignatureValid !== false && !gatewayConfigMissing) {
      callbackResult = await this.paymentsService
        .triggerCallbackWorkflow(insurerCode, {
          status: pgStatus,
          refNo: refNo || orderId,
          orderId,
          amount,
          currency,
          bankReferenceNo: bankRefNo,
          paymentType,
          pgName,
          paymentDate,
          functionCode,
          channelId,
          ...(requiresGatewayVerification &&
            resolvedGatewayPaymentId && {
              paymentId: resolvedGatewayPaymentId,
              payment_id: resolvedGatewayPaymentId,
              transactionId: resolvedGatewayPaymentId,
              ...(pgName === "RAZORPAY" || explicitRazorpayFields
                ? { razorpayPaymentId: resolvedGatewayPaymentId }
                : {}),
            }),
          ...(requiresGatewayVerification &&
            sdkOrderId && {
              gatewayOrderId: sdkOrderId,
              ...(pgName === "RAZORPAY" || explicitRazorpayFields
                ? { razorpayOrderId: sdkOrderId }
                : {}),
            }),
          ...(requiresGatewayVerification &&
            sdkSignature && {
              gatewaySignature: sdkSignature,
              ...(pgName === "RAZORPAY" || explicitRazorpayFields
                ? { razorpaySignature: sdkSignature }
                : {}),
            }),
        })
        .catch((err) => {
          this.logger.warn(
            `triggerCallbackWorkflow threw for refNo=${refNo} orderId=${orderId}: ${err?.message}`,
          );
          return null;
        });
      this.logger.log(
        `Callback workflow result | refNo=${refNo} | orderId=${orderId} | callbackResult=${JSON.stringify(callbackResult)}`,
      );
    } else if (gatewayConfigMissing) {
      this.logger.warn(
        `Skipping callback workflow for insurer=${insurerCode} orderId=${orderId || refNo}: payment verification config is missing`,
      );
    }

    // ── Step 3: Verify payment status from DB ──────────────────────────────
    let verifiedStatus = pgStatus.toUpperCase();
    let dbRecord: any = null;
    for (const key of candidateLookupKeys) {
      dbRecord = await this.paymentsService.getPaymentByRef(key);
      if (dbRecord) {
        const dbNorm = this.paymentsService.normalizePaymentStatus(
          dbRecord.paymentStatus,
          pgName || sdkGateway || (dbRecord as any)?.pgName,
        );
        this.logger.log(
          `DB payment record matched for key=${key} | dbStatus=${String(dbRecord.paymentStatus || "").toUpperCase()} | dbNorm=${dbNorm} | PG status=${verifiedStatus} | entityId=${dbRecord.entityId} | orderId=${dbRecord.orderId} | transactionId=${dbRecord.transactionId}`,
        );
        if (gatewaySignatureValid !== false && dbNorm === "SUCCESS") {
          verifiedStatus = "SUCCESS";
        } else if (dbNorm === "FAILED" && verifiedStatus !== "SUCCESS") {
          verifiedStatus = "FAILED";
        }
        break;
      }
    }

    if (!dbRecord) {
      dbRecord = preCheckDbRecord;
    }

    if (!dbRecord) {
      this.logger.warn(
        `No DB record found for lookup keys: [${candidateLookupKeys.join(", ")}] — using status: ${verifiedStatus}`,
      );
    }

    // ── Step 4: Determine Shared Customer Flow vs Agent Portal ─────────────
    let isCustomerShare = Boolean(
      callbackResult?.isSharedPayment || this.hasShareFlag(incomingData),
    );

    if (!isCustomerShare && dbRecord) {
      try {
        const meta =
          typeof dbRecord.metadata === "string"
            ? JSON.parse(dbRecord.metadata)
            : dbRecord.metadata;
        isCustomerShare = this.hasShareFlag(meta) || this.hasShareFlag(dbRecord);
      } catch (e: any) {
        this.logger.warn(
          `Failed to parse dbRecord.metadata for share flag: ${e?.message}`,
        );
      }
    }

    if (!isCustomerShare && (refNo || orderId || dbRecord?.entityId)) {
      try {
        const orch = await this.paymentsService.getProposalPaymentDetails({
          instanceId: refNo || orderId || dbRecord?.entityId,
          paymentInstanceId: refNo || orderId,
          entityId: dbRecord?.entityId,
        });
        const orchShared =
          this.hasShareFlag(orch?.payment) ||
          this.hasShareFlag(orch?.proposal) ||
          this.hasShareFlag(orch);
        this.logger.log(
          `Fallback orchestrator share lookup | refNo=${refNo} | orderId=${orderId} | entityId=${dbRecord?.entityId} | orchShared=${orchShared}`,
        );
        if (orchShared) {
          isCustomerShare = true;
        }
      } catch (e: any) {
        this.logger.warn(
          `Fallback orchestrator share lookup failed | refNo=${refNo} | orderId=${orderId} | error=${e?.message}`,
        );
      }
    }

    this.logger.log(
      `Share flow resolution | refNo=${refNo} | orderId=${orderId} | callbackIsShared=${Boolean(callbackResult?.isSharedPayment)} | incomingIsShare=${this.hasShareFlag(incomingData)} | isCustomerShare=${isCustomerShare}`,
    );

    let frontendPath: string;
    const normalizedFinal = this.paymentsService.normalizePaymentStatus(
      verifiedStatus,
      pgName || sdkGateway || (dbRecord as any)?.pgName,
    );
    const isSuccess = normalizedFinal === "SUCCESS";
    const isFailed = normalizedFinal === "FAILED";

    if (isSuccess) {
      if (!wasAlreadySuccessInDb) {
        this.paymentsService.notifyPolicyIssued({
          type: "POLICY_ISSUED",
          refNo: refNo || orderId,
          entityId: dbRecord?.entityId,
          amount,
          status: verifiedStatus,
          userId: (dbRecord as any)?.createdBy,
          createdBy: (dbRecord as any)?.createdBy,
        });
      }
      frontendPath = "/payment-success";
    } else if (isFailed) {
      frontendPath = "/payment-failed";
    } else {
      frontendPath = "/payment-pending";
    }

    // ── Step 5: Build redirect URL ─────────────────────────────────────────
    const resolvedTxnId =
      dbRecord?.transactionId ||
      resolvedGatewayPaymentId ||
      incomingData.transactionId ||
      incomingData.transactionNumber ||
      incomingData.transactionNo ||
      incomingData.Transaction_ID ||
      refNo ||
      orderId ||
      "";

    const resolvedEntityId =
      dbRecord?.entityId ||
      incomingData.entityId ||
      "";

    const resolvedProposalNo =
      incomingData.proposalNo ||
      incomingData.proposalNumber ||
      (dbRecord as any)?.proposalNo ||
      "";

    const resolvedReason = !isSuccess
      ? verifyReason ||
        incomingData.reason ||
        incomingData.errorDescription ||
        incomingData.message ||
        incomingData.error ||
        "Payment failed or was declined"
      : undefined;

    const queryParams = new URLSearchParams({
      status: verifiedStatus,
      success: isSuccess ? "true" : "false",
      paymentStatus: verifiedStatus,
      refNo: refNo || orderId,
      referenceNo: refNo || orderId,
      orderId: orderId || refNo,
      amount: String(amount || ""),
      currency: currency || "INR",
      insurer: insurerCode.toUpperCase(),
      ...(resolvedTxnId && { transactionId: resolvedTxnId }),
      ...(resolvedEntityId && { entityId: resolvedEntityId }),
      ...(resolvedProposalNo && { proposalNo: resolvedProposalNo }),
      ...(bankRefNo && { bankRefNo }),
      ...(paymentType && { paymentType }),
      ...(pgName && { pgName }),
      ...(paymentDate && { paymentDate }),
      ...(isCustomerShare && { isShare: "true" }),
      ...(gatewayConfigMissing && !isSuccess && !isFailed && { configMissing: "true" }),
      ...(resolvedReason && { reason: resolvedReason }),
    });

    let redirectUrl: string;
    if (isCustomerShare) {
      let customerBase = this.configService.get<string>(
        isSuccess
          ? "CUSTOMER_PAYMENT_RETURN_URL"
          : "CUSTOMER_PAYMENT_RETURN_FAILED_URL",
      );

      if (!customerBase) {
        const defaultPaymentUrl = this.configService.get<string>(
          isSuccess ? "PAYMENT_RETURN_URL" : "PAYMENT_RETURN_FAILED_URL",
        );
        if (defaultPaymentUrl) {
          customerBase = defaultPaymentUrl
            .replace("/en/health", "/front-pages")
            .replace("/en/insurelogist", "/front-pages");
        }
      }

      if (!customerBase) {
        const cleanBase = (frontendBase || "")
          .replace(/\/en\/(health|insurelogist)/g, "")
          .replace(/\/$/, "");
        customerBase = `${cleanBase}/front-pages${frontendPath}`;
      }

      try {
        const u = new URL(customerBase);
        queryParams.forEach((val, key) => u.searchParams.set(key, val));
        redirectUrl = u.toString();
      } catch {
        const sep = customerBase.includes("?") ? "&" : "?";
        redirectUrl = `${customerBase}${sep}${queryParams.toString()}`;
      }
    } else {
      const defaultAgentUrl = this.configService.get<string>(
        isSuccess ? "PAYMENT_RETURN_URL" : "PAYMENT_RETURN_FAILED_URL",
      );
      const targetBase = defaultAgentUrl || `${frontendBase}${frontendPath}`;

      try {
        const u = new URL(targetBase);
        queryParams.forEach((val, key) => u.searchParams.set(key, val));
        redirectUrl = u.toString();
      } catch {
        const sep = targetBase.includes("?") ? "&" : "?";
        redirectUrl = `${targetBase}${sep}${queryParams.toString()}`;
      }
    }

    const contentType = String(req?.headers?.["content-type"] || "").toLowerCase();
    const acceptHeader = String(req?.headers?.["accept"] || "").toLowerCase();
    const requestedWith = String(req?.headers?.["x-requested-with"] || "").toLowerCase();
    const responseMode = String(incomingData.responseMode || incomingData.mode || "").toLowerCase();
    const wantsJson =
      forceJson ||
      responseMode === "json" ||
      contentType.includes("application/json") ||
      requestedWith === "xmlhttprequest" ||
      (acceptHeader.includes("application/json") && !acceptHeader.includes("text/html"));

    if (wantsJson) {
      if (gatewayConfigMissing && !isSuccess && !isFailed) {
        this.logger.warn(
          `Returning 503 CONFIG_MISSING payment verify response | insurer=${insurerCode} | orderId=${orderId || refNo}`,
        );
        return res.status(503).json({
          success: false,
          configMissing: true,
          status: "CONFIG_MISSING",
          paymentStatus: "CONFIG_MISSING",
          isSuccess: false,
          isFailed: false,
          isPending: false,
          insurer: insurerCode.toUpperCase(),
          orderId: orderId || refNo,
          paymentId: resolvedGatewayPaymentId || resolvedTxnId || "",
          transactionId: resolvedTxnId,
          refNo: refNo || orderId,
          entityId: resolvedEntityId,
          proposalNo: resolvedProposalNo,
          amount: String(amount || ""),
          currency: currency || "INR",
          isShare: isCustomerShare,
          redirectUrl,
          reason:
            resolvedReason ||
            "Payment verification configuration is missing on server",
        });
      }

      this.logger.log(
        `Returning JSON payment callback response | insurer=${insurerCode} | status=${verifiedStatus} | orderId=${orderId || refNo}`,
      );
      return res.status(200).json({
        success: isSuccess,
        status: verifiedStatus,
        paymentStatus: verifiedStatus,
        isSuccess,
        isFailed,
        isPending: !isSuccess && !isFailed,
        insurer: insurerCode.toUpperCase(),
        orderId: orderId || refNo,
        paymentId: resolvedGatewayPaymentId || resolvedTxnId || "",
        transactionId: resolvedTxnId,
        refNo: refNo || orderId,
        entityId: resolvedEntityId,
        proposalNo: resolvedProposalNo,
        amount: String(amount || ""),
        currency: currency || "INR",
        isShare: isCustomerShare,
        redirectUrl,
        ...(resolvedReason && { reason: resolvedReason }),
      });
    }

    this.logger.log(`Redirecting browser to: ${redirectUrl}`);

    return res.redirect(302, redirectUrl);
  }

  /**
   * Decrypt AES-128-CBC NoPadding parameter from GHI Payment Gateway redirect
   */
  private decryptGhiParam(encryptedBase64Url: string): string {
    if (!encryptedBase64Url) return "";
    try {
      const env = (
        this.configService.get<string>("NODE_ENV") ||
        process.env.NODE_ENV ||
        "development"
      ).toLowerCase();
      const isProd = env.includes("prod");

      const salt =
        (isProd
          ? this.configService.get<string>("GHI_PG_SALT_PROD")
          : this.configService.get<string>("GHI_PG_SALT_UAT")) ||
        this.configService.get<string>("GHI_PG_SALT");

      const ivStr =
        (isProd
          ? this.configService.get<string>("GHI_PG_IV_PROD")
          : this.configService.get<string>("GHI_PG_IV_UAT")) ||
        this.configService.get<string>("GHI_PG_IV");

      if (!salt || !ivStr) {
        return encryptedBase64Url;
      }

      const key = Buffer.from(salt, "utf8");
      const iv = Buffer.from(ivStr, "utf8");

      let b64 = encryptedBase64Url.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4 !== 0) b64 += "=";
      const cipherText = Buffer.from(b64, "base64");

      if (cipherText.length % 16 !== 0) {
        return encryptedBase64Url;
      }

      const decipher = crypto.createDecipheriv("aes-128-cbc", key, iv);
      decipher.setAutoPadding(false);
      const decrypted = Buffer.concat([
        decipher.update(cipherText),
        decipher.final(),
      ]);
      const result = decrypted.toString("utf8").replace(/\0+$/g, "").trim();
      if (/^[ -~]+$/.test(result)) {
        return result;
      }
      return encryptedBase64Url;
    } catch {
      return encryptedBase64Url;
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
}
