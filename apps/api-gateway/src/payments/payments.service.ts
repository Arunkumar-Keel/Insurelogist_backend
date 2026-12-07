import { Injectable, Logger, OnModuleInit, Inject, MessageEvent } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { firstValueFrom, Observable, Subject, concat, defer, interval, merge } from 'rxjs';
import { map, filter } from 'rxjs/operators';

interface InsurelogistServiceGrpc {
  GetPaymentTransaction(data: any): Observable<any>;
  GetProposalTransaction(data: any): Observable<any>;
  GetProposalDashboardStats(data: any): Observable<any>;
  GetAllPolicies(data: any): Observable<any>;
  UpdateProposalTransactionStatus(data: any): Observable<any>;
}

interface OrchestratorServiceGrpc {
  HandleWebhookCallback?(data: any): Observable<any>;
  handleWebhookCallback?(data: any): Observable<any>;
  GetProposalPaymentDetails?(data: any): Observable<any>;
  getProposalPaymentDetails?(data: any): Observable<any>;
}

interface ApiEngineServiceGrpc {
  ListApiOperation?(data: any): Observable<any>;
  listApiOperation?(data: any): Observable<any>;
  GetApiEndPoint?(data: any): Observable<any>;
  getApiEndPoint?(data: any): Observable<any>;
  GetIRegistryByInsurerId?(data: any): Observable<any>;
  getIRegistryByInsurerId?(data: any): Observable<any>;
  GetApiEngineKeyValueStoreKeyName?(data: any): Observable<any>;
  getApiEngineKeyValueStoreKeyName?(data: any): Observable<any>;
  ListApiEngineKeyValueStore?(data: any): Observable<any>;
  listApiEngineKeyValueStore?(data: any): Observable<any>;
}

interface MasterManagementServiceGrpc {
  ListInsurers?(data: any): Observable<any>;
  listInsurers?(data: any): Observable<any>;
}

export interface GatewayPaymentVerifyInput {
  insurerCode: string;
  gateway?: string;
  orderId?: string;
  paymentId?: string;
  signature?: string;
}

export interface GatewayVerificationResult {
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  signatureValid: boolean | null;
  configMissing?: boolean;
  gateway: string;
  orderId: string;
  paymentId?: string;
  amount?: string;
  currency?: string;
  paymentType?: string;
  bankReferenceNo?: string;
  paymentDate?: string;
  reason?: string;
}

interface ResolvedGatewayConfig {
  isConfigured: boolean;
  ambiguous?: boolean;
  gateway: string;
  keyId: string;
  keySecret: string;
  bearerToken: string;
  statusUrlTemplate: string;
  httpMethod: string;
  timeoutMs: number;
  amountDivisor: number;
  authConfig: Record<string, any>;
  headersConfig: Record<string, string>;
}

const CONFIG_CACHE_TTL_MS = 5 * 60 * 1000;
const ISSUED_NOTIFY_TTL_MS = 10 * 60 * 1000;

@Injectable()
export class PaymentsService implements OnModuleInit {
  private readonly logger = new Logger(PaymentsService.name);
  private insurelogistSvc: InsurelogistServiceGrpc;
  private orchestratorSvc: OrchestratorServiceGrpc;
  private apiEngineSvc: ApiEngineServiceGrpc;
  private masterSvc: MasterManagementServiceGrpc;
  private cachedVerifyCategoryId: { expiresAt: number; value: string } | null = null;
  private readonly insurerIdCache = new Map<
    string,
    { expiresAt: number; value: { gInsurerId: string; iRegistryId: string } }
  >();
  private readonly verifyConfigCache = new Map<
    string,
    { expiresAt: number; value: ResolvedGatewayConfig }
  >();
  private readonly emittedPolicyEvents = new Map<string, number>();
  private readonly policyIssuedSubject = new Subject<{
    type?: string;
    entityId?: string;
    refNo?: string;
    policyNumber?: string;
    policyDocumentUrl?: string;
    amount?: number | string;
    status?: string;
    timestamp?: string;
    userId?: string;
    createdBy?: string;
    gProductId?: string;
  }>();

  constructor(
    @Inject('INSURELOGIST') private readonly insurelogistClient: ClientGrpc,
    @Inject('ORCHESTRATION_SVC') private readonly orchestrationClient: ClientGrpc,
    @Inject('API_ENGINE') private readonly apiEngineClient: ClientGrpc,
    @Inject('MASTER_MANAGEMENT') private readonly masterClient: ClientGrpc,
    private readonly configService: ConfigService,
  ) { }

  onModuleInit() {
    this.insurelogistSvc = this.insurelogistClient.getService<InsurelogistServiceGrpc>('InsurelogistService');
    this.orchestratorSvc = this.orchestrationClient.getService<OrchestratorServiceGrpc>('OrchestrationService');
    this.apiEngineSvc = this.apiEngineClient.getService<ApiEngineServiceGrpc>('ApiEngineService');
    this.masterSvc = this.masterClient.getService<MasterManagementServiceGrpc>('MasterManagementService');
  }

  private parseJsonObject(value: unknown): Record<string, any> {
    if (!value) return {};
    if (typeof value === 'object' && !Array.isArray(value)) {
      return value as Record<string, any>;
    }
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        return typeof parsed === 'object' && parsed && !Array.isArray(parsed)
          ? parsed
          : {};
      } catch {
        return {};
      }
    }
    return {};
  }

  private firstEnvValue(keys: string[]): string {
    for (const key of keys) {
      if (!key) continue;
      const val = this.configService.get<string>(key) || process.env[key];
      if (val && String(val).trim()) {
        return String(val).trim();
      }
    }
    return '';
  }

  private async resolvePaymentVerifyCategoryId(): Promise<string | null> {
    const envCategoryId =
      this.configService.get<string>('PAYMENT_VERIFY_CATEGORY_ID') ||
      process.env.PAYMENT_VERIFY_CATEGORY_ID;
    if (envCategoryId && envCategoryId.trim()) {
      return envCategoryId.trim();
    }

    if (
      this.cachedVerifyCategoryId &&
      this.cachedVerifyCategoryId.expiresAt > Date.now()
    ) {
      return this.cachedVerifyCategoryId.value;
    }

    const byNameFn =
      this.apiEngineSvc?.GetApiEngineKeyValueStoreKeyName ||
      this.apiEngineSvc?.getApiEngineKeyValueStoreKeyName;
    if (typeof byNameFn === 'function') {
      try {
        const res: any = await firstValueFrom(
          byNameFn.call(this.apiEngineSvc, { keyName: 'Payment Verify' }),
        );
        const matched = (res?.items || []).find((i: any) => i?.id);
        if (matched?.id) {
          this.cachedVerifyCategoryId = {
            value: matched.id,
            expiresAt: Date.now() + CONFIG_CACHE_TTL_MS,
          };
          return matched.id;
        }
      } catch (err: any) {
        this.logger.warn(
          `Failed to resolve 'Payment Verify' category via keyName: ${err?.message}`,
        );
      }
    }

    const listKvFn =
      this.apiEngineSvc?.ListApiEngineKeyValueStore ||
      this.apiEngineSvc?.listApiEngineKeyValueStore;
    if (typeof listKvFn === 'function') {
      try {
        const res: any = await firstValueFrom(
          listKvFn.call(this.apiEngineSvc, {
            keyName: 'Payment Verify',
            isActive: true,
            limit: 10,
            page: 1,
          }),
        );
        const matched = (res?.items || []).find(
          (i: any) =>
            i?.id &&
            (String(i?.keyName || '').trim().toLowerCase() === 'payment verify' ||
              String(i?.code || '').trim().toLowerCase() === 'pmt verify'),
        );
        if (matched?.id) {
          this.cachedVerifyCategoryId = {
            value: matched.id,
            expiresAt: Date.now() + CONFIG_CACHE_TTL_MS,
          };
          return matched.id;
        }
      } catch (err: any) {
        this.logger.warn(
          `Failed to list API Engine key-value store for Payment Verify category: ${err?.message}`,
        );
      }
    }

    return null;
  }

  private async resolveInsurerIds(insurerCode: string): Promise<{
    gInsurerId: string | null;
    iRegistryId: string | null;
  }> {
    const upper = String(insurerCode || '').trim().toUpperCase();
    if (!upper) return { gInsurerId: null, iRegistryId: null };

    const cached = this.insurerIdCache.get(upper);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const listInsurersFn =
      this.masterSvc?.ListInsurers || this.masterSvc?.listInsurers;
    if (typeof listInsurersFn !== 'function') {
      return { gInsurerId: null, iRegistryId: null };
    }

    let gInsurerId: string | null = null;
    try {
      let page = 1;
      let totalPages = 1;
      while (page <= totalPages && page <= 20 && !gInsurerId) {
        const res: any = await firstValueFrom(
          listInsurersFn.call(this.masterSvc, { page, limit: 100 }),
        );
        const items: any[] = res?.items || [];
        const matched = items.find(
          (item) => String(item?.companyCode || '').trim().toUpperCase() === upper,
        );
        if (matched?.id) {
          gInsurerId = matched.id;
          break;
        }
        totalPages = Number(res?.totalPages) || 1;
        if (items.length < 100) break;
        page += 1;
      }
    } catch (err: any) {
      this.logger.warn(
        `Failed to resolve gInsurerId for ${upper} from MasterManagement: ${err?.message}`,
      );
      return { gInsurerId: null, iRegistryId: null };
    }

    if (!gInsurerId) {
      return { gInsurerId: null, iRegistryId: null };
    }

    const getRegFn =
      this.apiEngineSvc?.GetIRegistryByInsurerId ||
      this.apiEngineSvc?.getIRegistryByInsurerId;
    if (typeof getRegFn !== 'function') {
      return { gInsurerId, iRegistryId: null };
    }

    try {
      const regRes: any = await firstValueFrom(
        getRegFn.call(this.apiEngineSvc, { gInsurerId }),
      );
      const registry = regRes?.insurer_registry || regRes?.insurerRegistry;
      const iRegistryId = registry?.id || null;
      if (iRegistryId) {
        this.insurerIdCache.set(upper, {
          value: { gInsurerId, iRegistryId },
          expiresAt: Date.now() + CONFIG_CACHE_TTL_MS,
        });
      }
      return { gInsurerId, iRegistryId };
    } catch (err: any) {
      this.logger.warn(
        `Failed to resolve iRegistryId for ${upper} (gInsurerId=${gInsurerId}): ${err?.message}`,
      );
      return { gInsurerId, iRegistryId: null };
    }
  }

  private async listCategoryOperations(categoryId: string): Promise<any[]> {
    const listOpFn =
      this.apiEngineSvc?.ListApiOperation || this.apiEngineSvc?.listApiOperation;
    if (typeof listOpFn !== 'function') return [];

    try {
      const collected: any[] = [];
      let page = 1;
      let total = Infinity;
      const pageSize = 100;
      while (collected.length < total && page <= 20) {
        const res: any = await firstValueFrom(
          listOpFn.call(this.apiEngineSvc, {
            apiCategoryId: categoryId,
            isActive: true,
            limit: pageSize,
            page,
          }),
        );
        const items: any[] = res?.items || [];
        collected.push(...items);
        total = Number(res?.total) || collected.length;
        if (items.length < pageSize) break;
        page += 1;
      }
      return collected;
    } catch (err: any) {
      this.logger.warn(
        `Failed to list API operations for category ${categoryId}: ${err?.message}`,
      );
      return [];
    }
  }

  private async fetchEndpointDetails(op: any): Promise<any | null> {
    if (!op?.apiEndpointId) return op?.endpoint || null;
    const getEndpointFn =
      this.apiEngineSvc?.GetApiEndPoint || this.apiEngineSvc?.getApiEndPoint;
    if (typeof getEndpointFn !== 'function') return op?.endpoint || null;

    try {
      return await firstValueFrom(
        getEndpointFn.call(this.apiEngineSvc, { id: op.apiEndpointId }),
      );
    } catch {
      return op?.endpoint || null;
    }
  }

  private async findInsurerOperation(
    ops: any[],
    ids: { gInsurerId: string | null; iRegistryId: string | null },
    insurerCode: string,
    gatewayHint?: string,
  ): Promise<{ op: any | null; endpoint: any | null; ambiguous?: boolean }> {
    if (!ids.iRegistryId && !ids.gInsurerId) {
      return { op: null, endpoint: null };
    }

    const candidates = ops.filter(
      (op) =>
        (ids.iRegistryId && op?.apiRegistry?.iRegistryId === ids.iRegistryId) ||
        (ids.gInsurerId && op?.apiRegistry?.insurerId === ids.gInsurerId),
    );
    if (!candidates.length) {
      return { op: null, endpoint: null };
    }

    const enriched = await Promise.all(
      candidates.map(async (op) => {
        const endpoint = await this.fetchEndpointDetails(op);
        const auth = this.parseJsonObject(endpoint?.authConfig);
        return { op, endpoint, auth };
      }),
    );

    if (gatewayHint && gatewayHint.trim()) {
      const gwUpper = gatewayHint.trim().toUpperCase();
      const gwLower = gatewayHint.trim().toLowerCase();
      const matches = enriched.filter(
        ({ op, endpoint, auth }) =>
          String(op?.operationCode || '').toUpperCase().includes(gwUpper) ||
          String(op?.apiRegistry?.code || '').toUpperCase().includes(gwUpper) ||
          String(auth?.gateway || '').trim().toUpperCase() === gwUpper ||
          String(endpoint?.endpointUrl || '').toLowerCase().includes(gwLower),
      );

      if (matches.length === 1) {
        return { op: matches[0].op, endpoint: matches[0].endpoint };
      }
      if (matches.length > 1) {
        this.logger.error(
          `Ambiguous Payment Verify operations (${matches.length}) for insurer=${insurerCode} gateway=${gwUpper}`,
        );
        return { op: null, endpoint: null, ambiguous: true };
      }
      return { op: null, endpoint: null };
    }

    if (enriched.length === 1) {
      return { op: enriched[0].op, endpoint: enriched[0].endpoint };
    }

    this.logger.error(
      `Multiple active Payment Verify operations (${enriched.length}) exist for insurer=${insurerCode} without a gateway hint`,
    );
    return { op: null, endpoint: null, ambiguous: true };
  }

  private inferGatewayName(
    gatewayHint?: string,
    operation?: any,
    endpoint?: any,
    authConfig?: Record<string, any>,
  ): string {
    if (gatewayHint && gatewayHint.trim()) {
      return gatewayHint.trim().toUpperCase();
    }
    if (authConfig?.gateway) {
      return String(authConfig.gateway).trim().toUpperCase();
    }
    const hintSource = `${endpoint?.endpointUrl || ''} ${operation?.operationCode || ''}`.toLowerCase();
    if (hintSource.includes('razorpay')) return 'RAZORPAY';
    if (hintSource.includes('juspay')) return 'JUSPAY';
    if (hintSource.includes('payu')) return 'PAYU';
    if (hintSource.includes('cashfree')) return 'CASHFREE';
    if (hintSource.includes('billdesk')) return 'BILLDESK';
    return 'GATEWAY';
  }

  /**
   * Resolves payment gateway verification configuration strictly from DB
   * (`MasterManagementService.ListInsurers` -> `GetIRegistryByInsurerId` -> `Payment Verify` category)
   * with optional paired insurer-scoped env overrides and TTL caching.
   */
  private async resolvePaymentVerifyConfig(
    insurerCode: string,
    gatewayHint?: string,
  ): Promise<ResolvedGatewayConfig> {
    const upper = String(insurerCode || '').trim().toUpperCase();
    const hintKey = String(gatewayHint || '').trim().toUpperCase() || '*';
    const cacheKey = `${upper}:${hintKey}`;
    const cached = this.verifyConfigCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const [ids, categoryId] = await Promise.all([
      this.resolveInsurerIds(upper),
      this.resolvePaymentVerifyCategoryId(),
    ]);

    const verifyOps = categoryId ? await this.listCategoryOperations(categoryId) : [];
    const {
      op: verifyOp,
      endpoint: verifyEndpoint,
      ambiguous,
    } = await this.findInsurerOperation(verifyOps, ids, upper, gatewayHint);

    if (ambiguous) {
      return {
        isConfigured: false,
        ambiguous: true,
        gateway: this.inferGatewayName(gatewayHint),
        keyId: '',
        keySecret: '',
        bearerToken: '',
        statusUrlTemplate: '',
        httpMethod: 'GET',
        timeoutMs: 10000,
        amountDivisor: 1,
        authConfig: {},
        headersConfig: {},
      };
    }

    const verifyAuth = this.parseJsonObject(verifyEndpoint?.authConfig);
    const statusUrlTemplate = String(verifyEndpoint?.endpointUrl || '').trim();

    const gateway = this.inferGatewayName(gatewayHint, verifyOp, verifyEndpoint, verifyAuth);
    const envGwPrefix = gateway !== 'GATEWAY' ? gateway : '';

    // Pair keyId & keySecret from the same source (complete env pair, or DB pair) so credentials never mix.
    const envKeyId = this.firstEnvValue([
      envGwPrefix ? `${upper}_${envGwPrefix}_KEY_ID` : '',
      `${upper}_PAYMENT_KEY_ID`,
    ]);
    const envKeySecret = this.firstEnvValue([
      envGwPrefix ? `${upper}_${envGwPrefix}_KEY_SECRET` : '',
      `${upper}_PAYMENT_KEY_SECRET`,
    ]);
    const dbKeyId = String(
      verifyAuth.keyId || verifyAuth.username || verifyAuth.apiKey || '',
    ).trim();
    const dbKeySecret = String(
      verifyAuth.keySecret || verifyAuth.password || verifyAuth.secret || '',
    ).trim();

    let keyId = '';
    let keySecret = '';
    if (envKeyId && envKeySecret) {
      keyId = envKeyId;
      keySecret = envKeySecret;
    } else {
      if (envKeyId || envKeySecret) {
        this.logger.warn(
          `Incomplete env credential pair for insurer=${upper} gateway=${gateway}; using DB credential pair`,
        );
      }
      keyId = dbKeyId;
      keySecret = dbKeySecret;
    }

    const bearerToken =
      this.firstEnvValue([
        envGwPrefix ? `${upper}_${envGwPrefix}_TOKEN` : '',
        `${upper}_PAYMENT_TOKEN`,
      ]) ||
      String(verifyAuth.token || verifyAuth.bearerToken || '').trim();

    const parsedHeaders = this.parseJsonObject(verifyOp?.headersConfig);
    const headersConfig: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsedHeaders)) {
      if (v != null && String(v).trim()) {
        headersConfig[k] = String(v);
      }
    }

    const rawDivisor = Number(verifyAuth.amountDivisor);
    const amountDivisor =
      Number.isFinite(rawDivisor) && rawDivisor > 0
        ? rawDivisor
        : gateway === 'RAZORPAY'
          ? 100
          : 1;

    const methodName = String(
      verifyOp?.httpMethod?.name || verifyOp?.httpMethod?.code || verifyAuth.httpMethod || 'GET',
    ).toUpperCase();

    const hasVerifyEndpoint = Boolean(
      verifyOp &&
        statusUrlTemplate &&
        ((keyId && keySecret) || bearerToken || Object.keys(headersConfig).length > 0),
    );
    const isConfigured = Boolean(hasVerifyEndpoint || (keyId && keySecret));

    const resolved: ResolvedGatewayConfig = {
      isConfigured,
      gateway,
      keyId,
      keySecret,
      bearerToken,
      statusUrlTemplate,
      httpMethod: methodName === 'POST' ? 'POST' : 'GET',
      timeoutMs: Number(verifyEndpoint?.timeoutMs) > 0 ? Number(verifyEndpoint.timeoutMs) : 10000,
      amountDivisor,
      authConfig: verifyAuth,
      headersConfig,
    };

    if (isConfigured) {
      this.verifyConfigCache.set(cacheKey, {
        value: resolved,
        expiresAt: Date.now() + CONFIG_CACHE_TTL_MS,
      });
    }

    return resolved;
  }

  private verifyGatewaySignature(params: {
    gateway: string;
    orderId: string;
    paymentId?: string;
    signature?: string;
    secret?: string;
  }): { signatureValid: boolean | null; reason?: string } {
    const { gateway, orderId, paymentId, signature, secret } = params;
    if (!signature) {
      return { signatureValid: null };
    }
    if (!secret) {
      this.logger.warn(
        `Gateway secret not configured on server for ${gateway} (orderId=${orderId}); skipping signature validation`,
      );
      return { signatureValid: null };
    }

    if (gateway === 'RAZORPAY' || gateway === 'HMAC_SHA256') {
      if (!orderId || !paymentId) {
        this.logger.warn(
          `${gateway} signature provided without paymentId/orderId (orderId=${orderId}); skipping signature verification`,
        );
        return {
          signatureValid: null,
          reason: `Payment ID is required to verify ${gateway} signature`,
        };
      }
      const expected = crypto
        .createHmac('sha256', secret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');
      const gotBuf = Buffer.from(signature, 'utf8');
      const expBuf = Buffer.from(expected, 'utf8');
      const valid =
        gotBuf.length === expBuf.length && crypto.timingSafeEqual(gotBuf, expBuf);

      if (!valid) {
        this.logger.warn(
          `${gateway} signature verification failed for orderId=${orderId} paymentId=${paymentId}`,
        );
        return {
          signatureValid: false,
          reason: `Invalid ${gateway} payment signature`,
        };
      }
      return { signatureValid: true };
    }

    return { signatureValid: null };
  }

  private buildGatewayHeaders(config: ResolvedGatewayConfig): Record<string, string> {
    const headers: Record<string, string> = { ...config.headersConfig };
    const tokenSource = String(config.authConfig?.tokenSource || '').toUpperCase();
    const headerName = String(config.authConfig?.headerName || 'Authorization');

    if ((tokenSource === 'BASIC' || (!tokenSource && config.keyId && config.keySecret)) && config.keyId && config.keySecret) {
      const basicAuth = Buffer.from(`${config.keyId}:${config.keySecret}`).toString('base64');
      headers[headerName] = `Basic ${basicAuth}`;
    } else if ((tokenSource === 'BEARER' || config.bearerToken) && config.bearerToken) {
      headers[headerName] = config.bearerToken.startsWith('Bearer ')
        ? config.bearerToken
        : `Bearer ${config.bearerToken}`;
    } else if (tokenSource === 'API_KEY' && config.keyId) {
      headers[headerName] = config.keyId;
    }

    return headers;
  }

  /**
   * Single canonical payment status normalizer shared across gateway verification,
   * callback redirects, DB status checks, and polling endpoints.
   * Note: `AUTHORIZED` is treated as FAILED only for JUSPAY, and PENDING otherwise (e.g. Razorpay).
   */
  normalizePaymentStatus(
    rawStatus: unknown,
    gateway?: string,
  ): 'SUCCESS' | 'FAILED' | 'PENDING' {
    const normalized = String(rawStatus || '').trim().toUpperCase();
    if (!normalized) return 'PENDING';

    if (
      normalized === 'SUCCESS' ||
      normalized === 'SUCCEEDED' ||
      normalized === 'COMPLETED' ||
      normalized === 'CHARGED' ||
      normalized === 'CAPTURED' ||
      normalized === 'PAID' ||
      normalized === '0300' ||
      normalized === '300'
    ) {
      return 'SUCCESS';
    }

    if (
      normalized === 'REFUNDED' ||
      normalized === 'PARTIALLY_REFUNDED' ||
      normalized === 'PARTIAL_REFUND'
    ) {
      return 'FAILED';
    }

    if (normalized === 'AUTHORIZED') {
      return String(gateway || '').trim().toUpperCase().includes('JUSPAY')
        ? 'FAILED'
        : 'PENDING';
    }

    if (
      normalized === 'FAILED' ||
      normalized === 'FAILURE' ||
      normalized === 'DECLINED' ||
      normalized === 'JUSPAY_DECLINED' ||
      normalized === 'AUTHENTICATION_FAILED' ||
      normalized === 'AUTHORIZATION_FAILED' ||
      normalized === 'CANCELLED' ||
      normalized === 'CANCELED' ||
      normalized === 'ABORTED' ||
      normalized === 'VOIDED' ||
      normalized === 'USER_DROPPED' ||
      normalized.includes('DECLINED') ||
      normalized.includes('FAIL') ||
      normalized.includes('CANCEL') ||
      normalized.includes('ABORT') ||
      normalized.includes('DROP')
    ) {
      return 'FAILED';
    }

    return 'PENDING';
  }

  private pickMatchedPaymentRecord(
    json: any,
    paymentId?: string,
    gateway?: string,
  ): { matched: any | null; paymentIdMismatch?: boolean } {
    const items: any[] | null = Array.isArray(json?.items)
      ? json.items
      : Array.isArray(json)
        ? json
        : null;

    if (items) {
      if (paymentId) {
        const exact = items.find((i) => i?.id === paymentId || i?.paymentId === paymentId);
        return exact
          ? { matched: exact }
          : { matched: null, paymentIdMismatch: true };
      }

      const best =
        items.find(
          (i) =>
            this.normalizePaymentStatus(i?.status || i?.paymentStatus, gateway) ===
            'SUCCESS',
        ) ||
        items.find(
          (i) =>
            this.normalizePaymentStatus(i?.status || i?.paymentStatus, gateway) ===
            'PENDING',
        ) ||
        items[0] ||
        null;
      return { matched: best };
    }

    if (json && typeof json === 'object') {
      const record = json.payment || json.data || json;
      const recordId = record?.id || record?.paymentId || record?.txnId;
      if (paymentId && recordId && String(recordId) !== paymentId) {
        return { matched: null, paymentIdMismatch: true };
      }
      return { matched: record };
    }
    return { matched: null };
  }

  private validateGatewayUrl(
    rawUrl: string,
    config: ResolvedGatewayConfig,
  ): URL | null {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:') {
        this.logger.error(
          `Blocked non-HTTPS gateway verify URL for ${config.gateway}: ${parsed.protocol}//${parsed.hostname}`,
        );
        return null;
      }

      const host = parsed.hostname.toLowerCase();
      if (
        !host ||
        host === 'localhost' ||
        host === '::1' ||
        host.startsWith('127.') ||
        host.startsWith('10.') ||
        host.startsWith('169.254.') ||
        host.startsWith('192.168.')
      ) {
        this.logger.error(
          `Blocked disallowed internal/loopback gateway verify host: ${host}`,
        );
        return null;
      }

      const allowedHost = String(
        config.authConfig?.allowedHost || config.authConfig?.expectedHost || '',
      )
        .trim()
        .toLowerCase();
      if (
        allowedHost &&
        host !== allowedHost &&
        !host.endsWith(`.${allowedHost}`)
      ) {
        this.logger.error(
          `Blocked gateway verify URL host '${host}' not matching allowedHost '${allowedHost}'`,
        );
        return null;
      }

      return parsed;
    } catch {
      this.logger.error(`Invalid gateway verify URL: ${rawUrl}`);
      return null;
    }
  }

  private parseGatewayTimestamp(matched: any): string | undefined {
    const raw = matched?.created_at ?? matched?.paymentDate ?? matched?.createdAt;
    if (raw === undefined || raw === null || raw === '') return undefined;

    let parsed: Date;
    if (typeof raw === 'number' || /^\d+(\.\d+)?$/.test(String(raw).trim())) {
      const num = Number(raw);
      if (!Number.isFinite(num)) return undefined;
      parsed = new Date(num < 1e12 ? num * 1000 : num);
    } else {
      parsed = new Date(String(raw));
    }

    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
  }

  private async fetchGatewayStatus(
    config: ResolvedGatewayConfig,
    orderId: string,
    paymentId?: string,
  ): Promise<Partial<GatewayVerificationResult> | null> {
    if (!config.statusUrlTemplate) {
      return null;
    }

    const replacements: Record<string, string> = {
      orderid: orderId,
      order_id: orderId,
      paymentid: paymentId || '',
      payment_id: paymentId || '',
      transactionid: paymentId || orderId,
      transaction_id: paymentId || orderId,
    };

    const statusUrl = config.statusUrlTemplate.replace(/\{(\w+)\}/g, (match, key) => {
      const val = replacements[String(key).toLowerCase()];
      return val ? encodeURIComponent(val) : match;
    });

    if (/\{\w+\}/.test(statusUrl)) {
      this.logger.warn(
        `Skipping gateway status check due to unresolved URL placeholder: ${statusUrl}`,
      );
      return null;
    }

    const validatedUrl = this.validateGatewayUrl(statusUrl, config);
    if (!validatedUrl) {
      return null;
    }

    const headers = this.buildGatewayHeaders(config);
    const resp = await fetch(validatedUrl.toString(), {
      method: config.httpMethod,
      headers,
      signal: AbortSignal.timeout(config.timeoutMs),
    });

    if (!resp.ok) {
      this.logger.warn(
        `Gateway (${config.gateway}) status API returned HTTP ${resp.status} for orderId=${orderId}`,
      );
      return null;
    }

    const json: any = await resp.json();
    const { matched, paymentIdMismatch } = this.pickMatchedPaymentRecord(
      json,
      paymentId,
      config.gateway,
    );
    if (paymentIdMismatch) {
      this.logger.warn(
        `Gateway (${config.gateway}) order=${orderId} did not contain requested paymentId=${paymentId}`,
      );
      return {
        status: 'PENDING',
        reason: `Payment ${paymentId} was not found for order ${orderId}`,
      };
    }
    if (!matched) {
      return {
        status: 'PENDING',
        reason: `No completed payment found for order ${orderId}`,
      };
    }

    const rawGatewayStatus = String(
      matched.status || matched.paymentStatus || matched.txnStatus || '',
    );
    const mappedStatus = this.normalizePaymentStatus(rawGatewayStatus, config.gateway);
    const upperGatewayStatus = rawGatewayStatus.trim().toUpperCase();
    const isRefundState =
      upperGatewayStatus === 'REFUNDED' ||
      upperGatewayStatus === 'PARTIALLY_REFUNDED' ||
      upperGatewayStatus === 'PARTIAL_REFUND';

    const resolvedPaymentId = String(
      matched.id || matched.paymentId || matched.txnId || paymentId || '',
    );
    const bankReferenceNo = String(
      matched.acquirer_data?.rrn ||
        matched.acquirer_data?.bank_transaction_id ||
        matched.acquirer_data?.auth_code ||
        matched.bankReferenceNo ||
        matched.bankRefNo ||
        resolvedPaymentId ||
        '',
    );
    const rawMethod = matched.method || matched.paymentType || matched.payment_method;
    const paymentType = rawMethod ? String(rawMethod).toUpperCase() : '';
    const amount =
      matched.amount != null
        ? String(Number(matched.amount) / config.amountDivisor)
        : undefined;
    const currency = matched.currency || 'INR';
    const paymentDate = this.parseGatewayTimestamp(matched);

    return {
      status: mappedStatus,
      paymentId: resolvedPaymentId || undefined,
      amount,
      currency,
      paymentType,
      bankReferenceNo,
      paymentDate,
      reason: isRefundState
        ? `Payment was ${rawGatewayStatus.toLowerCase()} at ${config.gateway}`
        : mappedStatus === 'FAILED'
          ? matched.error_description ||
            matched.error_reason ||
            matched.reason ||
            `Payment failed at ${config.gateway}`
          : mappedStatus === 'PENDING' && rawGatewayStatus
            ? `Payment is in ${rawGatewayStatus} state`
            : undefined,
    };
  }

  /**
   * Server-side payment verification for checkout redirects and frontend SDK callbacks ONLY.
   * Do NOT reuse for server-to-server webhooks, which verify a separate webhook secret against the raw body.
   */
  async verifyPaymentWithGateway(
    params: GatewayPaymentVerifyInput,
  ): Promise<GatewayVerificationResult> {
    const orderId = String(params.orderId || '').trim();
    const paymentId = String(params.paymentId || '').trim();
    const signature = String(params.signature || '').trim();

    if (!orderId) {
      return {
        status: 'FAILED',
        signatureValid: false,
        gateway: String(params.gateway || 'GATEWAY').toUpperCase(),
        orderId: '',
        reason: 'Missing payment orderId',
      };
    }

    const config = await this.resolvePaymentVerifyConfig(
      params.insurerCode,
      params.gateway,
    );

    if (!config.isConfigured) {
      const upperCode = String(params.insurerCode || '').trim().toUpperCase();
      this.logger.warn(
        `Payment verification config is missing for insurer=${upperCode} gateway=${config.gateway}; skipping verification to avoid misleading result`,
      );
      return {
        status: 'PENDING',
        signatureValid: null,
        configMissing: true,
        gateway: config.gateway,
        orderId,
        paymentId: paymentId || undefined,
        reason: `Payment verification config is missing for ${upperCode} (${config.gateway})`,
      };
    }

    const sigCheck = this.verifyGatewaySignature({
      gateway: config.gateway,
      orderId,
      paymentId,
      signature,
      secret: config.keySecret,
    });

    if (sigCheck.signatureValid === false) {
      return {
        status: 'FAILED',
        signatureValid: false,
        gateway: config.gateway,
        orderId,
        paymentId: paymentId || undefined,
        reason: sigCheck.reason,
      };
    }

    try {
      const liveResult = await this.fetchGatewayStatus(config, orderId, paymentId);
      if (liveResult?.status) {
        return {
          status: liveResult.status,
          signatureValid: sigCheck.signatureValid,
          gateway: config.gateway,
          orderId,
          paymentId: liveResult.paymentId || paymentId || undefined,
          amount: liveResult.amount,
          currency: liveResult.currency,
          paymentType: liveResult.paymentType,
          bankReferenceNo: liveResult.bankReferenceNo,
          paymentDate: liveResult.paymentDate,
          reason: liveResult.reason,
        };
      }
    } catch (err: any) {
      this.logger.warn(
        `Gateway (${config.gateway}) status check failed for orderId=${orderId}: ${err?.message}`,
      );
    }

    if (sigCheck.signatureValid === true) {
      return {
        status: 'SUCCESS',
        signatureValid: true,
        gateway: config.gateway,
        orderId,
        paymentId: paymentId || undefined,
        bankReferenceNo: paymentId || undefined,
      };
    }

    return {
      status: 'PENDING',
      signatureValid: sigCheck.signatureValid,
      gateway: config.gateway,
      orderId,
      paymentId: paymentId || undefined,
      reason: sigCheck.reason || `Unable to verify ${config.gateway} payment status yet`,
    };
  }

  /**
   * Fetch payment record from DB by refNo.
   * Returns null if not found or on error.
   */
  async getPaymentByRef(refNo: string): Promise<any | null> {
    try {
      const result = await firstValueFrom(
        this.insurelogistSvc.GetPaymentTransaction({ transactionId: refNo }),
      );
      return result?.success && result?.id ? result : null;
    } catch (err) {
      this.logger.warn(`DB lookup failed for refNo ${refNo}: ${err.message}`);
      return null;
    }
  }

  /**
   * Trigger the payment callback workflow as a fallback (fire-and-forget).
   * 
   * Scenarios where this is needed:
   * - Browser redirect arrives BEFORE the server-to-server webhook.
   * - Webhook was never delivered (network failure on insurer side).
   * 
   * If the workflow was already completed (idempotent), orchestrator silently returns success.
   */
  async triggerCallbackWorkflow(
    insurerCode: string,
    payload: Record<string, string>,
  ): Promise<{ isSharedPayment?: boolean } | null> {
    try {
      this.logger.log(
        `Triggering PAYMENT_CALLBACK_WF for insurer: ${insurerCode} | refNo: ${payload.refNo}`,
      );
      const webhookFn =
        (this.orchestratorSvc as any)?.handleWebhookCallback ||
        (this.orchestratorSvc as any)?.HandleWebhookCallback;
      if (typeof webhookFn === 'function') {
        const res: any = await firstValueFrom(
          webhookFn.call(this.orchestratorSvc, {
            insurerCode,
            eventType: 'payment',
            payload: JSON.stringify(payload),
          }),
        );
        this.logger.log(`PAYMENT_CALLBACK_WF triggered successfully for refNo: ${payload.refNo}`);
        const parsed = res?.data
          ? typeof res.data === 'string'
            ? JSON.parse(res.data)
            : res.data
          : null;
        return parsed ? { isSharedPayment: Boolean(parsed.isSharedPayment) } : null;
      } else {
        this.logger.warn('OrchestrationService.handleWebhookCallback method not found');
        return null;
      }
    } catch (err) {
      // Do not block the browser redirect on workflow errors
      this.logger.warn(
        `PAYMENT_CALLBACK_WF trigger failed for refNo ${payload.refNo}: ${err.message}`,
      );
      return null;
    }
  }

  /**
   * Fetch combined Proposal and Payment details for "Share Payment" & "Proceed to Pay"
   */
  async getProposalPaymentDetails(params: {
    instanceId?: string;
    proposalInstanceId?: string;
    paymentInstanceId?: string;
    entityId?: string;
  }): Promise<any> {
    this.logger.log(
      `Fetching linked proposal & payment details with params: ${JSON.stringify(params)}`,
    );

    const grpcFn =
      (this.orchestratorSvc as any)?.getProposalPaymentDetails ||
      (this.orchestratorSvc as any)?.GetProposalPaymentDetails;

    if (typeof grpcFn !== 'function') {
      const protoMethods = Object.getOwnPropertyNames(
        Object.getPrototypeOf(this.orchestratorSvc || {}),
      ).filter((m) => m !== 'constructor');
      this.logger.error(
        `GetProposalPaymentDetails is not a function on OrchestrationService. Available proto methods: [${protoMethods.join(', ')}]. Please restart API Gateway to reload proto/orchestration.proto.`,
      );
      throw new Error(
        'OrchestrationService method getProposalPaymentDetails not found. Please restart API Gateway to reload proto/orchestration.proto.',
      );
    }

    const response: any = await firstValueFrom<any>(
      grpcFn.call(this.orchestratorSvc, {
        instanceId: params.instanceId || '',
        proposalInstanceId: params.proposalInstanceId || '',
        paymentInstanceId: params.paymentInstanceId || '',
        entityId: params.entityId || '',
      }),
    );

    if (!response || !response.success) {
      this.logger.warn(
        `Orchestration returned failure for proposal-payment details: ${response?.message}`,
      );
      throw new Error(
        response?.message || 'Unable to retrieve proposal and payment details',
      );
    }

    const parsedData = response.dataJson ? JSON.parse(response.dataJson) : null;

    if (parsedData) {
      if (parsedData.payment?.paymentFormHtml) {
        parsedData.payment.paymentLink = null;
        if (parsedData.summary) {
          parsedData.summary.paymentLink = null;
        }
      }
      try {
        const candidateKeys = [
          params.instanceId,
          params.paymentInstanceId,
          params.proposalInstanceId,
          params.entityId,
          parsedData.entityId,
          parsedData.paymentInstanceId,
          parsedData.proposalInstanceId,
          parsedData.payment?.paymentId,
          parsedData.payment?.orderId,
          parsedData.payment?.transactionId,
          parsedData.proposal?.proposalNumber,
          parsedData.summary?.proposalNumber,
        ].filter(Boolean) as string[];

        let dbRecord: any = null;
        for (const candidate of candidateKeys) {
          dbRecord = await this.getPaymentByRef(candidate);
          if (dbRecord) break;
        }

        if (dbRecord) {
          const gatewayHint =
            parsedData.payment?.gateway ||
            parsedData.payment?.pgName ||
            (dbRecord as any)?.pgName ||
            '';
          const normalized = this.normalizePaymentStatus(
            dbRecord.paymentStatus,
            gatewayHint,
          );

          if (!parsedData.payment) parsedData.payment = {};
          if (!parsedData.summary) parsedData.summary = {};

          if (normalized === 'SUCCESS') {
            parsedData.payment.status = 'SUCCESS';
            parsedData.payment.isPaid = true;
            parsedData.summary.paymentStatus = 'SUCCESS';
          } else if (normalized === 'FAILED') {
            parsedData.payment.status = 'FAILED';
            parsedData.payment.isPaid = false;
            parsedData.summary.paymentStatus = 'FAILED';
          }

          if (dbRecord.orderId && !parsedData.payment.orderId) {
            parsedData.payment.orderId = dbRecord.orderId;
          }
          if (dbRecord.transactionId && !parsedData.payment.transactionId) {
            parsedData.payment.transactionId = dbRecord.transactionId;
          }
          if (dbRecord.bankRefNo && !parsedData.payment.bankRefNo) {
            parsedData.payment.bankRefNo = dbRecord.bankRefNo;
          }
          if (dbRecord.paymentDate && !parsedData.payment.paymentDate) {
            parsedData.payment.paymentDate = dbRecord.paymentDate;
          }
          if (dbRecord.policyNumber) {
            if (!parsedData.proposal) parsedData.proposal = {};
            parsedData.proposal.policyNumber = dbRecord.policyNumber;
            parsedData.summary.policyNumber = dbRecord.policyNumber;
          }
        }
      } catch (err: any) {
        this.logger.warn(
          `Failed to enrich proposal-payment details from PaymentTransaction: ${err.message}`,
        );
      }
    }

    return parsedData;
  }

  /**
   * Fast polling endpoint logic to check payment status (SUCCESS / FAILED / PENDING).
   * Accepts paymentInstanceId (workflow UUID), orderId, or transactionId (e.g. PY000000197242).
   */
  async getPaymentStatus(instanceId: string): Promise<any> {
    if (!instanceId) {
      throw new Error('instanceId is required for polling payment status');
    }

    // 1. First attempt: Direct lookup in PaymentTransaction table
    let dbRecord = await this.getPaymentByRef(instanceId);

    // 2. Second attempt: If not found, lookup proposal-payment details from orchestrator
    // to resolve orderId, transactionId, or paymentId from the workflow instance
    let orchestratorDetails: any = null;
    let isSharedPayment = false;

    if (!dbRecord) {
      try {
        orchestratorDetails = await this.getProposalPaymentDetails({
          instanceId,
          paymentInstanceId: instanceId,
        });

        const paymentInfo = orchestratorDetails?.payment || {};
        isSharedPayment = Boolean(paymentInfo?.isSharedPayment);

        const candidateKeys = [
          paymentInfo.paymentId,
          paymentInfo.orderId,
          paymentInfo.transactionId,
          orchestratorDetails?.entityId,
        ].filter(Boolean);

        for (const candidate of candidateKeys) {
          dbRecord = await this.getPaymentByRef(candidate);
          if (dbRecord) break;
        }
      } catch (err: any) {
        this.logger.debug(
          `Orchestrator proposal-payment lookup for polling instanceId ${instanceId}: ${err.message}`,
        );
      }
    } else {
      try {
        const meta =
          typeof dbRecord.metadata === 'string'
            ? JSON.parse(dbRecord.metadata)
            : dbRecord.metadata;
        isSharedPayment = Boolean(meta?.isSharedPayment);
      } catch {
        // ignore
      }
    }

    // 3. Resolve status
    let rawStatus = dbRecord?.paymentStatus
      ? String(dbRecord.paymentStatus).toUpperCase()
      : '';

    // If still no DB record, check if orchestratorDetails has a status
    if (!rawStatus && orchestratorDetails?.payment?.status) {
      const orchStatus = String(orchestratorDetails.payment.status).toUpperCase();
      if (orchStatus === 'SUCCESS' || orchStatus === 'COMPLETED') {
        rawStatus = 'SUCCESS';
      } else if (orchStatus === 'FAILED' || orchStatus === 'FAILURE') {
        rawStatus = 'FAILED';
      }
    }

    if (!rawStatus) {
      rawStatus = 'PENDING'; // User hasn't finished payment yet on PG
    }

    const gatewayHint =
      orchestratorDetails?.payment?.gateway ||
      orchestratorDetails?.payment?.pgName ||
      (dbRecord as any)?.pgName ||
      '';
    const normalizedStatus = this.normalizePaymentStatus(rawStatus, gatewayHint);
    const isSuccess = normalizedStatus === 'SUCCESS';
    const isFailed = normalizedStatus === 'FAILED';
    const isPending = normalizedStatus === 'PENDING';

    let proposalNumber = orchestratorDetails?.proposal?.proposalNumber || null;
    let policyNumber = orchestratorDetails?.proposal?.policyNumber || null;

    if (!isSharedPayment || !proposalNumber) {
      try {
        const orch = await this.getProposalPaymentDetails({
          instanceId,
          paymentInstanceId: instanceId,
          entityId: dbRecord?.entityId,
        });
        if (orch?.payment?.isSharedPayment !== undefined) {
          isSharedPayment = Boolean(orch.payment.isSharedPayment);
        }
        if (!proposalNumber && orch?.proposal?.proposalNumber) {
          proposalNumber = orch.proposal.proposalNumber;
        }
        if (!policyNumber && orch?.proposal?.policyNumber) {
          policyNumber = orch.proposal.policyNumber;
        }
      } catch {
        // ignore
      }
    }

    if (!proposalNumber) {
      try {
        const candidateProps = [
          instanceId,
          dbRecord?.orderId,
          dbRecord?.transactionId,
          dbRecord?.instanceKey,
          dbRecord?.entityId,
        ].filter(Boolean);

        for (const cand of candidateProps) {
          const propRes = await firstValueFrom(
            this.insurelogistSvc.GetProposalTransaction({ transactionId: cand }),
          );
          if (propRes?.success && propRes?.id) {
            if (!proposalNumber) proposalNumber = propRes.proposalNumber || null;
            if (!policyNumber) policyNumber = propRes.policyNumber || null;
            break;
          }
        }
      } catch (err: any) {
        this.logger.debug(`Proposal transaction lookup failed: ${err.message}`);
      }
    }

    return {
      status: normalizedStatus,
      paymentStatus: normalizedStatus,
      isSuccess,
      isFailed,
      isPending,
      instanceId,
      orderId:
        dbRecord?.orderId ||
        orchestratorDetails?.payment?.paymentId ||
        null,
      transactionId: dbRecord?.transactionId || null,
      bankRefNo: dbRecord?.bankRefNo || null,
      amount: dbRecord?.amount
        ? Number(dbRecord.amount)
        : orchestratorDetails?.payment?.amount || 0,
      currency: dbRecord?.currency || 'INR',
      paymentDate: dbRecord?.paymentDate || dbRecord?.updatedAt || null,
      isSharedPayment,
      proposalNumber,
      policyNumber,
    };
  }

  /**
   * Broadcast an event when a policy is issued or downloaded
   */
  notifyPolicyIssued(event: {
    type?: string;
    entityId?: string;
    refNo?: string;
    policyNumber?: string;
    policyDocumentUrl?: string;
    amount?: number | string;
    status?: string;
    timestamp?: string;
    userId?: string;
    createdBy?: string;
    gProductId?: string;
  }) {
    const eventType = event.type || 'POLICY_ISSUED';
    const dedupeId = event.entityId || event.refNo || event.policyNumber || '';
    if (dedupeId && eventType === 'POLICY_ISSUED') {
      const now = Date.now();
      const dedupeKey = `${eventType}:${dedupeId}`;
      const prevTs = this.emittedPolicyEvents.get(dedupeKey);
      if (prevTs && now - prevTs < ISSUED_NOTIFY_TTL_MS) {
        this.logger.debug(
          `Skipping duplicate ${eventType} broadcast for ${dedupeId}`,
        );
        return;
      }
      this.emittedPolicyEvents.set(dedupeKey, now);
      if (this.emittedPolicyEvents.size > 500) {
        const oldestKey = this.emittedPolicyEvents.keys().next().value;
        if (oldestKey) this.emittedPolicyEvents.delete(oldestKey);
      }
    }

    this.logger.log(`Broadcasting policy event: ${JSON.stringify(event)}`);
    this.policyIssuedSubject.next({
      type: eventType,
      timestamp: event.timestamp || new Date().toISOString(),
      ...event,
    });
  }

  /**
   * SSE Stream for real-time frontend updates without page refresh.
   * On connection, immediately delivers initial dashboard stats as the first event ('INITIAL_STATS'),
   * followed by continuous real-time updates ('POLICY_ISSUED', etc.) and heartbeat.
   */
  getPolicyStream(query?: { userId?: string; gProductId?: string }): Observable<MessageEvent> {
    const initial$ = defer(async () => {
      try {
        const stats = await this.getProposalDashboardStats(query || {});
        return {
          data: {
            type: 'INITIAL_STATS',
            timestamp: new Date().toISOString(),
            stats,
          },
        } as MessageEvent;
      } catch (err: any) {
        this.logger.warn(`Failed to fetch initial dashboard stats for SSE: ${err.message}`);
        return {
          data: {
            type: 'INITIAL_STATS',
            timestamp: new Date().toISOString(),
            stats: null,
            error: err.message,
          },
        } as MessageEvent;
      }
    });

    const live$ = this.policyIssuedSubject.asObservable().pipe(
      filter((payload: any) => {
        if (query?.userId) {
          const eventUserId = payload.userId || payload.createdBy;
          if (eventUserId && String(eventUserId) !== String(query.userId)) {
            return false;
          }
        }
        if (query?.gProductId) {
          if (payload.gProductId && String(payload.gProductId) !== String(query.gProductId)) {
            return false;
          }
        }
        return true;
      }),
      map(
        (payload) =>
        ({
          data: payload,
        } as MessageEvent),
      ),
    );

    return concat(initial$, live$);
  }

  /**
   * Fetch proposal dashboard stats (downloaded policies count, totals, recent policies)
   */
  async getProposalDashboardStats(query: { userId?: string; gProductId?: string }): Promise<any> {
    try {
      const response = await firstValueFrom(
        this.insurelogistSvc.GetProposalDashboardStats({
          userId: query?.userId || '',
          gProductId: query?.gProductId || '',
        }),
      );

      // Structure rich gProduct & gSubProduct objects and parse metadata
      if (response && Array.isArray(response.recentPolicies)) {
        response.recentPolicies = response.recentPolicies.map((p: any) => this.formatPolicyRecord(p));
      }

      return {
        ...response,
        productWiseCounts: response?.productWiseCounts || [],
        subProductWiseCounts: response?.subProductWiseCounts || [],
      };
    } catch (err: any) {
      this.logger.error(`Error fetching proposal dashboard stats: ${err.message}`);
      return {
        success: false,
        message: err.message,
        successfulPaymentsCount: 0,
        downloadedPoliciesCount: 0,
        pendingDownloadPoliciesCount: 0,
        totalPoliciesCount: 0,
        totalProposalsCount: 0,
        totalPremiumAmount: 0,
        productWiseCounts: [],
        subProductWiseCounts: [],
        recentPolicies: [],
      };
    }
  }

  /**
   * Helper to format a proposal transaction into a rich Policy item
   * Parsing metadata string to JSON object and structuring gProduct/gSubProduct
   */
  private formatPolicyRecord(p: any): any {
    let metadata = p.metadata;
    if (typeof metadata === 'string') {
      try {
        metadata = JSON.parse(metadata);
      } catch {
        // ignore
      }
    }
    const prodId = p.gProductId || p.gProduct?.id || '';
    const prodName = p.gProductName || p.gProduct?.name || '';
    const subProdId = p.gSubProductId || p.gSubProduct?.id || '';
    const subProdName = p.gSubProductName || p.gSubProduct?.name || '';

    const isDownloaded = Boolean(
      p.policyDocumentUrl &&
      String(p.policyDocumentUrl).trim().length > 0 &&
      p.policyDocumentUrl !== '[object Object]',
    );
    const isPaymentSuccess =
      ['SUCCESS', 'CONVERTED_TO_POLICY', 'COMPLETED', 'PAYMENT_SUCCESS'].includes(
        String(p.proposalStatus || '').toUpperCase(),
      ) ||
      Boolean(p.policyNumber) ||
      isDownloaded;

    let uploadResponse = p.policyUploadResponse;
    if (typeof uploadResponse === 'string') {
      try {
        uploadResponse = JSON.parse(uploadResponse);
      } catch {
        // ignore
      }
    }

    return {
      ...p,
      gProductId: prodId,
      gProductName: prodName,
      gSubProductId: subProdId,
      gSubProductName: subProdName,
      metadata,
      policyUploadStatus: p.policyUploadStatus || (isDownloaded ? 'PENDING' : null),
      policyUploadResponse: uploadResponse || null,
      policyUploadError: p.policyUploadError || null,
      policyUploadRetryCount: p.policyUploadRetryCount ? Number(p.policyUploadRetryCount) : 0,
      policyUploadAttemptedAt: p.policyUploadAttemptedAt || null,
      paymentStatus: isPaymentSuccess ? 'SUCCESS' : (p.proposalStatus || 'INITIATED'),
      isPolicyDownloaded: isDownloaded,
      canDownloadPolicy: isPaymentSuccess && !isDownloaded,
      downloadWorkflowCode:
        p.downloadWorkflowCode ||
        (prodName.toUpperCase().includes('HEALTH') ? 'HLTH_POLICY_DOWNLOAD_WF' : 'MTOR_POLICY_DOWNLOAD_WF'),
      gProduct: {
        id: prodId,
        name: prodName,
      },
      gSubProduct: {
        id: subProdId,
        name: subProdName,
      },
    };
  }

  /**
   * Fetch paginated list of all policies with filters and metadata
   */
  async getAllPolicies(query: {
    page?: number;
    limit?: number;
    gProductId?: string;
    gSubProductId?: string;
    userId?: string;
    search?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    isDownloaded?: boolean;
    meta?: any;
  }): Promise<any> {
    try {
      const response = await firstValueFrom(
        this.insurelogistSvc.GetAllPolicies({
          page: Number(query?.page) || 1,
          limit: Number(query?.limit) || 10,
          gProductId: query?.gProductId || '',
          gSubProductId: query?.gSubProductId || '',
          userId: query?.userId || '',
          search: query?.search || '',
          status: query?.status || '',
          startDate: query?.startDate || '',
          endDate: query?.endDate || '',
          isDownloaded: typeof query?.isDownloaded === 'boolean' ? query.isDownloaded : undefined,
          meta: query?.meta,
        }),
      );

      const policies = (response?.policies || []).map((p: any) => this.formatPolicyRecord(p));

      return {
        success: response?.success ?? true,
        message: response?.message || 'Policies fetched successfully',
        totalCount: response?.totalCount || 0,
        page: response?.page || 1,
        limit: response?.limit || 10,
        totalPages: response?.totalPages || 1,
        policies,
      };
    } catch (err: any) {
      this.logger.error(`Error fetching all policies: ${err.message}`);
      return {
        success: false,
        message: err.message,
        totalCount: 0,
        page: Number(query?.page) || 1,
        limit: Number(query?.limit) || 10,
        totalPages: 0,
        policies: [],
      };
    }
  }

  /**
   * Retry OCR Policy Upload on-demand for a specific proposal/policy record
   */
  async retryPolicyOcrUpload(id: string, meta?: any): Promise<any> {
    try {
      const proposal = await firstValueFrom(
        this.insurelogistSvc.GetProposalTransaction({ id, meta }),
      );

      if (!proposal || !proposal.success) {
        return {
          success: false,
          message: proposal?.message || 'Proposal transaction not found',
        };
      }

      const policyUrl = proposal.policyDocumentUrl;
      if (!policyUrl || !policyUrl.startsWith('http')) {
        return {
          success: false,
          message: 'No valid policy document URL found for this proposal to upload',
        };
      }

      // Setting policyUploadStatus = 'PENDING' triggers immediate upload in insurelogist-svc
      const updateResult = await firstValueFrom(
        this.insurelogistSvc.UpdateProposalTransactionStatus({
          id,
          policyUploadStatus: 'PENDING',
          policyDocumentUrl: policyUrl,
          meta,
        }),
      );

      return {
        success: true,
        message: 'Policy OCR upload retry initiated successfully',
        data: this.formatPolicyRecord(updateResult),
      };
    } catch (err: any) {
      this.logger.error(`Failed to retry OCR upload for ${id}: ${err.message}`);
      return {
        success: false,
        message: `Failed to retry OCR upload: ${err.message}`,
      };
    }
  }
}



