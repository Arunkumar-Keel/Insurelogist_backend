import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { ResponseFactory } from "@app/shared";
import axios from "axios";

import { CryptoKeyService } from "./crypto-key.service";
import { EncryptionService } from "./encryption.service";
import { RedisService } from "@app/shared/redis/redis.service";

interface AuthHeaders {
  headers: Record<string, string>;
  encryptedPayload: string;
}

interface KeyRotationResult {
  success: boolean;
  currentKeyExchanged: boolean;
  nextKeyExchanged: boolean;
  error?: string;
}

interface KeyExchangeResult {
  success: boolean;
  error?: string;
}

interface AuthConfig {
  id: string;
  insurerName: string;
  staticCredentials: Record<string, any>;
  encryptionConfig: Record<string, any>;
  keyRotationConfig: Record<string, any>;
  baseUrl: string;
  environmentCode: string;
}

/**
 * HybridAuthService (GENERIC - Works for ANY insurer)
 *
 * Handles RSA/AES hybrid encryption for multiple insurers (GHI, HDFC, ICICI, etc.)
 * Configuration-driven: All insurer-specific details loaded from API Engine via gRPC
 *
 * Supports:
 * - GHI (gh-client-context headers, checkSum verification)
 * - HDFC (standard headers, optional checkSum)
 * - ICICI (custom headers, different endpoints)
 * - ANY future insurer (just add config in database)
 */
@Injectable()
export class HybridAuthService {
  private readonly logger = new Logger(HybridAuthService.name);

  constructor(
    private readonly repo: RepositoryService,
    private readonly grpcValidation: DynamicGrpcValidationService,
    private readonly cryptoKeyService: CryptoKeyService,
    private readonly encryptionService: EncryptionService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────
  // CONFIGURATION LOADER - Uses gRPC to fetch from API Engine
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Load authentication configuration from API Engine via gRPC
   *
   * This makes the service work for ANY insurer (GHI, HDFC, ICICI, etc.)
   * All insurer-specific details are stored in api_authentication_configs table
   */
  private async loadAuthConfig(authConfigId: string): Promise<AuthConfig> {
    try {
      this.logger.debug("Loading auth config via gRPC", { authConfigId });

      const authConfigResponse = await this.grpcValidation.execute(
        "api_engine",
        "GetApiAuthenticationConfig",
        { id: authConfigId },
      );

      if (!authConfigResponse || !authConfigResponse.id) {
        throw ResponseFactory.notFound(
          `Authentication configuration not found: ${authConfigId}`,
        );
      }
      console.log("authConfigResponseauthConfigResponse", authConfigResponse);

      // Direct assignment
      const staticCredentials = this.parseJsonField(
        authConfigResponse.staticCredentials,
      );
      const encryptionConfig = this.parseJsonField(
        authConfigResponse.encryptionConfig,
      );
      const keyRotationConfig = this.parseJsonField(
        authConfigResponse.keyRotationConfig,
      );

      console.log("Parsed staticCredentials:", staticCredentials);
      console.log("Parsed encryptionConfig:", encryptionConfig);
      console.log("Parsed keyRotationConfig:", keyRotationConfig);

      const apiRegistry = await this.grpcValidation.execute(
        "api_engine",
        "GetApiRegistry",
        { id: authConfigResponse.apiRegistryId },
      );

      const environment = await this.grpcValidation.execute(
        "api_engine",
        "GetApiEngineKeyValueStore",
        { id: authConfigResponse.environmentId },
      );

      const config: AuthConfig = {
        id: authConfigResponse.id,
        insurerName: apiRegistry?.name || "Unknown Insurer",
        staticCredentials,
        encryptionConfig,
        keyRotationConfig,
        baseUrl: "",
        environmentCode: environment?.code?.toUpperCase() || "UAT",
      };

      console.log("=== FINAL CONFIG ===");
      console.log("Full config:", JSON.stringify(config, null, 2));
      console.log("===================");

      return config;
    } catch (error) {
      if (error.name === "RpcException") {
        throw error;
      }

      this.logger.error("Failed to load auth config", {
        authConfigId,
        error: error.message,
      });

      throw ResponseFactory.internalError(
        `Failed to load authentication configuration: ${error.message}`,
      );
    }
  }
  /**
   * Safely parse JSON fields from gRPC responses
   * Handles both string (JSONB from DB) and object (already parsed)
   */
  private parseJsonField(field: any, defaultValue: any = {}): any {
    if (!field) return defaultValue;

    if (typeof field === "string") {
      try {
        return JSON.parse(field);
      } catch {
        this.logger.warn("Failed to parse JSON field", { field });
        return defaultValue;
      }
    }

    if (typeof field === "object") {
      return field;
    }

    return defaultValue;
  }


  private getMidnightTtlSeconds(): number {
  const now = new Date();
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0, 0, 0, 0,
  );
  return Math.floor((midnight.getTime() - now.getTime()) / 1000);
}

  // ─────────────────────────────────────────────────────────────────────
  // PUBLIC API - Configuration-driven (works for any insurer)
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Build authentication headers for ANY insurer
   *
   * Used by HttpClientService before making API calls
   * Automatically handles insurer-specific encryption requirements
   *
   * @param authConfigId - UUID from api_authentication_configs table
   * @param payload - Request payload to encrypt
   * @returns Encrypted headers and payload
   */
  async getAuthHeaders(
    authConfigId: string,
    payload: Record<string, unknown>,
  ): Promise<AuthHeaders> {
    try {
      this.logger.debug("Generating hybrid auth headers", { authConfigId });

      // Step 1: Load configuration from API Engine (via gRPC)
      const authConfig = await this.loadAuthConfig(authConfigId);

      this.logger.debug(`Using auth config for ${authConfig.insurerName}`);

      // Step 2: Get or generate API key (configuration-driven)
      const apiKeyData = await this.getApiKey(authConfig);

      // Step 3: Get insurer's current public key from crypto_key_store
      const insurerPublicKey = await this.cryptoKeyService.getKey(
        authConfigId,
        "provider",
        "current",
        "rsa_public",
      );

      if (!insurerPublicKey) {
        throw ResponseFactory.internalError(
          `${authConfig.insurerName} current public key not found. Key rotation may be required.`,
        );
      }

      // Step 4: RSA-OAEP encrypt apiKey with insurer's public key
      const encryptedApiKey = this.encryptionService.rsaEncrypt(
        apiKeyData.plainApiKey,
        (insurerPublicKey as any).keyMaterial,
      );

      // Step 5: AES-256-GCM encrypt request payload
      const encryptedPayload = this.encryptionService.aesEncrypt(
        JSON.stringify(payload),
        apiKeyData.plainApiKey,
      );

       console.log('encryptedPayload', encryptedPayload);

      // Step 6: Generate checkSum (if required by insurer)
      const checkSum =
        authConfig.encryptionConfig?.requiresCheckSum !== false
          ? this.encryptionService.generateCheckSum(
              apiKeyData.plainApiKey,
              encryptedPayload,
            )
          : null;

      // Step 7: Build headers (configuration-driven, different for each insurer)
      const headers = this.buildCustomHeaders(
        authConfig,
        encryptedApiKey,
        checkSum,
        apiKeyData.apiKeyHash,
      );

      this.logger.debug("Hybrid auth headers generated successfully", {
        authConfigId,
        insurerName: authConfig.insurerName,
        hasCheckSum: !!checkSum,
        headerCount: Object.keys(headers).length,
      });

      return {
        headers,
        encryptedPayload,
      };
    } catch (error) {
      this.logger.error("Failed to generate hybrid auth headers", {
        authConfigId,
        error: error.message,
        stack: error.stack,
      });

      if (error?.name === "RpcException") throw error;

      throw ResponseFactory.internalError(
        `Failed to generate authentication headers: ${error.message}`,
      );
    }
  }

  /**
   * Decrypt response from ANY insurer
   *
   * Used by HttpClientService after receiving API response
   * Automatically handles insurer-specific decryption requirements
   *
   * @param authConfigId - UUID from api_authentication_configs table
   * @param encryptedApiKey - Encrypted API key from response headers
   * @param encryptedPayload - Encrypted payload from response body
   * @param checkSum - Optional checkSum from response headers
   * @returns Decrypted response data
   */
  async decryptResponse(
    authConfigId: string,
    encryptedApiKey: string,
    encryptedPayload: string,
    checkSum?: string,
  ): Promise<Record<string, unknown>> {
    try {
      this.logger.debug("Decrypting hybrid auth response", { authConfigId });

      // Step 1: Load configuration
      const authConfig = await this.loadAuthConfig(authConfigId);

      // Step 2: Get YOUR current private key
      const yourPrivateKey = await this.cryptoKeyService.getKey(
        authConfigId,
        "self",
        "current",
        "rsa_private",
      );

      if (!yourPrivateKey) {
        throw ResponseFactory.internalError(
          "Your current private key not found. Key rotation may be required.",
        );
      }

      // Step 3: Decrypt response apiKey using YOUR private key (RSA)
      const plainResponseApiKey = this.encryptionService.rsaDecrypt(
        encryptedApiKey,
        (yourPrivateKey as any).keyMaterial,
      );

      // Step 4: Verify checkSum (if required by insurer)
      if (authConfig.encryptionConfig?.requiresCheckSum !== false && checkSum) {
        const expectedCheckSum = this.encryptionService.generateCheckSum(
          plainResponseApiKey,
          encryptedPayload,
        );

        if (checkSum !== expectedCheckSum) {
          throw ResponseFactory.validationError(
            [
              {
                code: "CHECKSUM_MISMATCH",
                message: `Response checkSum verification failed for ${authConfig.insurerName}`,
              },
            ],
            "Invalid response checkSum",
          );
        }
        this.logger.debug("CheckSum verified successfully");
      }

      // Step 5: Decrypt response payload (AES)
      const decryptedPayload = this.encryptionService.aesDecrypt(
        encryptedPayload,
        plainResponseApiKey,
      );

      this.logger.debug("Response decrypted successfully", {
        authConfigId,
        insurerName: authConfig.insurerName,
      });

      return JSON.parse(decryptedPayload);
    } catch (error) {
      this.logger.error("Failed to decrypt response", {
        authConfigId,
        error: error.message,
        stack: error.stack,
      });

      if (error?.name === "RpcException") throw error;

      throw ResponseFactory.internalError(
        `Failed to decrypt response: ${error.message}`,
      );
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // CUSTOM HEADER BUILDER - Configuration-driven
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Build custom headers based on insurer configuration
   *
   * Different insurers have different header requirements:
   * - GHI: gh-client-context (complex encoded header)
   * - HDFC: X-Partner-ID (simple header)
   * - ICICI: X-Client-ID, X-Request-ID
   * - Others: Configured in database
   */
  private buildCustomHeaders(
    authConfig: AuthConfig,
    encryptedApiKey: string,
    checkSum: string | null,
    apiKeyHash: string,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      apiKey: encryptedApiKey,
    };

    if (authConfig.staticCredentials?.appKey) {
      headers["Authorization"] = authConfig.staticCredentials.appKey; // ← ADDED
    }

    // Add checkSum if required
    if (checkSum) {
      headers["checkSum"] = checkSum;
    }

    // Build custom headers based on insurer type
    const customHeaderConfig = authConfig.encryptionConfig?.customHeaders;

    if (!customHeaderConfig) {
      this.logger.debug(
        "No custom headers configured, using standard headers only",
      );
      return headers;
    }

    const headerType = customHeaderConfig.type;

    // GHI-specific: gh-client-context header
    if (headerType === "gh-client-context") {
      this.logger.debug("Building GHI-style gh-client-context header");

      const requestUid = this.generateRequestId(
        authConfig.staticCredentials.channelID,
      );

      const context = {
        requestUID: requestUid,
        country: customHeaderConfig.country || "IN",
        channelID: authConfig.staticCredentials.channelID,
        srcSystemName: authConfig.staticCredentials.srcSystemName,
        clientIp: customHeaderConfig.clientIp || "",
        lang: customHeaderConfig.lang || "EN",
        srcClientId: customHeaderConfig.srcClientId || "API",
      };

      headers["GH-CLIENT-CONTEXT"] =
        this.encryptionService.buildGhClientContext(context);
      headers["requestUID"] = requestUid;
    }

    // HDFC-specific: standard headers
    else if (headerType === "standard") {
      this.logger.debug("Building HDFC-style standard headers");

      if (authConfig.staticCredentials.partnerId) {
        headers["X-Partner-ID"] = authConfig.staticCredentials.partnerId;
      }
      if (authConfig.staticCredentials.partnerName) {
        headers["X-Partner-Name"] = authConfig.staticCredentials.partnerName;
      }
    }

    // ICICI-specific: custom headers
    else if (headerType === "icici-custom") {
      this.logger.debug("Building ICICI-style custom headers");

      if (authConfig.staticCredentials.clientId) {
        headers["X-Client-ID"] = authConfig.staticCredentials.clientId;
      }
      headers["X-Request-ID"] = this.encryptionService.generateUUID();
    }

    // Unknown header type
    else {
      this.logger.warn(`Unknown header type: ${headerType}`, {
        insurerName: authConfig.insurerName,
      });
    }

    // Add any additional headers from config
    if (customHeaderConfig.additionalHeaders) {
      Object.assign(headers, customHeaderConfig.additionalHeaders);
      this.logger.debug("Added additional headers from config");
    }

    return headers;
  }

private getCurrentTimeBlock(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const block = String(Math.floor(now.getMinutes() / 20) * 20).padStart(2, '0');
  return `${yyyy}${mm}${dd}-${hh}${block}`;
}

// Seconds remaining in current 20-min block
private getTimeBlockTtlSeconds(): number {
  const now = new Date();
  const minutesIntoBlock = now.getMinutes() % 20;
  const secondsIntoBlock = minutesIntoBlock * 60 + now.getSeconds();
  return 20 * 60 - secondsIntoBlock; // remaining seconds in this block
}


private async getApiKey(
  authConfig: AuthConfig,
): Promise<{ plainApiKey: string; apiKeyHash: string }> {

  const today      = new Date().toISOString().slice(0, 10).replace(/-/g, ''); // "20260405"
  const timeBlock  = this.getCurrentTimeBlock(); // "20260405-0920"

  // Active key for THIS 20-min block — auto-expires when block ends
  const activeKey     = `hybrid_api_key:active:${authConfig.id}:${timeBlock}`;

  // Set of ALL keys used today — expires at midnight, prevents repeats
  const usedKeysSetKey = `hybrid_api_key:used:${authConfig.id}:${today}`;

  const blockTtl    = this.getTimeBlockTtlSeconds();   // TTL for active key
  const midnightTtl = this.getMidnightTtlSeconds();    // TTL for used-keys set

  // ── 1. Return cached key for this time block if present ─────────────
  const cached = await this.redisService.get(activeKey);
  if (cached) {
    const parsed = JSON.parse(cached);
    this.logger.debug('Reusing active apiKey for current 20-min block', {
      insurerName: authConfig.insurerName,
      timeBlock,
      expiresInSeconds: blockTtl,
    });
    return { plainApiKey: parsed.plainApiKey, apiKeyHash: parsed.apiKeyHash };
  }

  // ── 2. Generate a key not used today ────────────────────────────────
  let plainApiKey: string;
  let attempts = 0;
  const maxAttempts = 10;

  do {
    plainApiKey = this.encryptionService.generateRandomApiKey();
    attempts++;

    const alreadyUsed = await this.redisService.sismember(usedKeysSetKey, plainApiKey);
    if (!alreadyUsed) break;

    this.logger.warn(
      `Generated duplicate apiKey on attempt ${attempts}, retrying...`,
      { insurerName: authConfig.insurerName },
    );

    if (attempts >= maxAttempts) {
      throw new Error('Failed to generate unique apiKey after max attempts');
    }
  } while (true);

  const apiKeyHash  = this.encryptionService.hashApiKey(plainApiKey);
  const generatedAt = new Date().toISOString();

  // ── 3. Cache as active for this block only (expires when block ends) ─
  await this.redisService.set(
    activeKey,
    JSON.stringify({ plainApiKey, apiKeyHash, generatedAt, timeBlock }),
    blockTtl,
  );

  // ── 4. Track in used-keys Set till midnight (no repeats today) ───────
  await this.redisService.sadd(usedKeysSetKey, plainApiKey, midnightTtl);

  this.logger.log('New apiKey generated for 20-min block', {
    insurerName: authConfig.insurerName,
    timeBlock,
    generatedAt,
    blockTtlSeconds: blockTtl,
    attempts,
  });

  return { plainApiKey, apiKeyHash };
}

// Invalidate only the CURRENT block's key (e.g. on auth failure)
// Used-keys Set is untouched → old key will never repeat
async invalidateApiKey(authConfigId: string): Promise<void> {
  const timeBlock  = this.getCurrentTimeBlock();
  const activeKey  = `hybrid_api_key:active:${authConfigId}:${timeBlock}`;
  await this.redisService.del(activeKey);
  this.logger.log(
    `Active apiKey invalidated for block ${timeBlock} (${authConfigId}) — next request generates fresh unique key`,
  );
}


  // ─────────────────────────────────────────────────────────────────────
  // DAILY KEY ROTATION - Generic for any insurer
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Execute daily key rotation for ANY insurer
   *
   * Scheduled automatically by SchedulerService
   * Works for GHI, HDFC, ICICI, or any insurer with key rotation
   *
   * Flow:
   * 1. Load configuration from API Engine (via gRPC)
   * 2. Generate new key pairs (B and C)
   * 3. Exchange current keys with insurer (B ↔ Y)
   * 4. Wait configured delay
   * 5. Exchange next keys with insurer (C ↔ Z)
   * 6. Rotate keys in database
   */
  async executeDailyKeyRotation(
    authConfigId: string,
  ): Promise<KeyRotationResult> {
    this.logger.log("═══════════════════════════════════════════════════════");
    this.logger.log("Starting daily key rotation", { authConfigId });
    this.logger.log("═══════════════════════════════════════════════════════");

    try {
      // Step 1: Load configuration from API Engine
      const authConfig = await this.loadAuthConfig(authConfigId);

      this.logger.log(`🔄 Rotating keys for: ${authConfig.insurerName}`);
      this.logger.log(`📍 Environment: ${authConfig.environmentCode}`);

      // Step 2: Generate new key pairs
      const [keyPairB, keyPairC] = await Promise.all([
        this.cryptoKeyService.generateRsaKeyPair(),
        this.cryptoKeyService.generateRsaKeyPair(),
      ]);
      this.logger.log("✅ Generated new RSA key pairs (B and C)");

      // Step 3: Store new keys temporarily
      const now = new Date();
      await Promise.all([
        this.cryptoKeyService.storeKey({
          authConfigId,
          keyOwner: "self",
          keyType: "rsa_public",
          keyRole: "pending_current",
          keyMaterial: keyPairB.publicKey,
          validFrom: now,
          metadata: { description: "New current key (B) — pending rotation" },
        }),
        this.cryptoKeyService.storeKey({
          authConfigId,
          keyOwner: "self",
          keyType: "rsa_private",
          keyRole: "pending_current",
          keyMaterial: keyPairB.privateKey,
          validFrom: now,
          metadata: { description: "Private key for B" },
        }),
        this.cryptoKeyService.storeKey({
          authConfigId,
          keyOwner: "self",
          keyType: "rsa_public",
          keyRole: "pending_next",
          keyMaterial: keyPairC.publicKey,
          validFrom: now,
          metadata: { description: "New next key (C) — pending rotation" },
        }),
        this.cryptoKeyService.storeKey({
          authConfigId,
          keyOwner: "self",
          keyType: "rsa_private",
          keyRole: "pending_next",
          keyMaterial: keyPairC.privateKey,
          validFrom: now,
          metadata: { description: "Private key for C" },
        }),
      ]);
      this.logger.log("✅ Stored new keys as pending");

      // Step 4: Exchange current keys
      this.logger.log(
        `📞 Calling ${authConfig.insurerName} getCurrentPubKey API…`,
      );
      const currentResult = await this.exchangeCurrentPublicKey(
        authConfig,
        keyPairB.publicKey,
      );
      if (!currentResult.success) {
        throw new Error(`getCurrentPubKey failed: ${currentResult.error}`);
      }
      this.logger.log("✅ Current key exchange completed");

      // Step 5: Wait configured time
      const delayMs = authConfig.keyRotationConfig?.delayBetweenCallsMs || 3000;
      this.logger.log(`Waiting ${delayMs}ms before next key exchange...`);
      await this.sleep(delayMs);

      // Step 6: Exchange next keys
      this.logger.log(
        `Calling ${authConfig.insurerName} getNextPubKey API…`,
      );
      const nextResult = await this.exchangeNextPublicKey(
        authConfig,
        keyPairC.publicKey,
      );
      if (!nextResult.success) {
        throw new Error(`getNextPubKey failed: ${nextResult.error}`);
      }
      this.logger.log("Next key exchange completed");

      // Step 7: Rotate keys in database
      this.logger.log("Rotating keys in database...");
      await Promise.all([
        this.cryptoKeyService.rotateKeys(authConfigId, "self"),
        this.cryptoKeyService.rotateKeys(authConfigId, "provider"),
      ]);

      this.logger.log(
        "═══════════════════════════════════════════════════════",
      );
      this.logger.log(
        `Daily key rotation completed for ${authConfig.insurerName}`,
      );
      this.logger.log(
        "═══════════════════════════════════════════════════════",
      );

      return {
        success: true,
        currentKeyExchanged: true,
        nextKeyExchanged: true,
      };
    } catch (error) {
      this.logger.error(
        "═══════════════════════════════════════════════════════",
      );
      this.logger.error("Daily key rotation failed", {
        authConfigId,
        error: error.message,
        stack: error.stack,
      });
      this.logger.error(
        "═══════════════════════════════════════════════════════",
      );

      return {
        success: false,
        currentKeyExchanged: false,
        nextKeyExchanged: false,
        error: error.message,
      };
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // PRIVATE — Key Exchange APIs (Configuration-driven)
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Exchange current keys with insurer (B ↔ Y)
   */
  private async exchangeCurrentPublicKey(
    authConfig: AuthConfig,
    yourNewPublicKey: string,
  ): Promise<KeyExchangeResult> {
    try {
      console.log("authConfigauthConfig", authConfig);
      const endpoint = authConfig.keyRotationConfig.getCurrentKeyUrl;
      console.log("endpointendpoint", endpoint);

      // if(!endpoint) {
      //   throw new Error('getCurrentKeyUrl not configured for this insurer');
      // }
      return await this.exchangePublicKey({
        authConfig,
        yourNewPublicKey,
        endpoint,
        storeKey: (pem) =>
          this.cryptoKeyService.storeInsurerCurrentKey(authConfig.id, pem),
        logLabel: "getCurrentPubKey",
      });
    } catch (error) {
      this.logger.error("getCurrentPubKey failed", {
        error: error.message,
        stack: error.stack,
      });
      return { success: false, error: error.message };
    }
  }

  /**
   * Exchange next keys with insurer (C ↔ Z)
   */
  private async exchangeNextPublicKey(
    authConfig: AuthConfig,
    yourNextPublicKey: string,
  ): Promise<KeyExchangeResult> {
    try {
      const endpoint = authConfig.keyRotationConfig.getNextKeyUrl;
      if (!endpoint) {
        throw new Error("getNextKeyUrl not configured for this insurer");
      }

      return await this.exchangePublicKey({
        authConfig,
        yourNewPublicKey: yourNextPublicKey,
        endpoint,
        storeKey: (pem) =>
          this.cryptoKeyService.storeInsurerNextKey(authConfig.id, pem),
        logLabel: "getNextPubKey",
      });
    } catch (error) {
      this.logger.error("getNextPubKey failed", {
        error: error.message,
        stack: error.stack,
      });
      return { success: false, error: error.message };
    }
  }

  /**
   * Generic key exchange logic (works for any insurer)
   *
   * Used by both getCurrentPubKey and getNextPubKey
   */
  private async exchangePublicKey(options: {
    authConfig: AuthConfig;
    yourNewPublicKey: string;
    endpoint: string;
    storeKey: (pem: string) => Promise<unknown>;
    logLabel: string;
  }): Promise<KeyExchangeResult> {
    const { authConfig, yourNewPublicKey, endpoint, storeKey, logLabel } =
      options;

    // Get old keys for encryption
    const [insurerOldKey, yourOldPrivateKey] = await Promise.all([
      this.cryptoKeyService.getKey(
        authConfig.id,
        "provider",
        "previous",
        "rsa_public",
      ),
      this.cryptoKeyService.getKey(
        authConfig.id,
        "self",
        "previous",
        "rsa_private",
      ),
    ]);

    if (!insurerOldKey || !yourOldPrivateKey) {
      throw new Error(
        `Required previous keys not found for ${authConfig.insurerName} key exchange.`,
      );
    }

    // Build and encrypt request
    const plainApiKey = this.encryptionService.generateRandomApiKey();
    console.log("plainApiKeyplainApiKey", plainApiKey);

    console.log("insurerOldKeyinsurerOldKey", insurerOldKey);

    const encryptedApiKey = this.encryptionService.rsaEncrypt(
      plainApiKey,
      (insurerOldKey as any).keyMaterial,
    );
    console.log(
      "encryptedApiKeyencryptedApiKeyencryptedApiKey",
      encryptedApiKey,
    );

    const publicKeyBase64 =
      this.cryptoKeyService.getPublicKeyBase64(yourNewPublicKey);
    const encryptedPayload = this.encryptionService.aesEncrypt(
      JSON.stringify({ publicKey: publicKeyBase64 }),
      plainApiKey,
    );
    console.log('=== KEY ROTATION REQUEST ===');
console.log('plainApiKey:', plainApiKey);
console.log('encryptedPayload:', encryptedPayload);
console.log('request body:', JSON.stringify({
  requestData: { encryptedData: encryptedPayload }
}, null, 2));
console.log('============================');
    const checkSum = this.encryptionService.generateCheckSum(
      plainApiKey,
      encryptedPayload,
    );

    // Build headers (configuration-driven)
    const headers = this.buildCustomHeaders(
      authConfig,
      encryptedApiKey,
      checkSum,
      "",
    );

    // Call insurer's API
    this.logger.debug(`Calling ${logLabel} API`, {
      endpoint,
      insurerName: authConfig.insurerName,
    });

console.log(`=== FULL CURL ===
curl -X POST '${endpoint}' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: ${headers['Authorization']}' \\
  -H 'apiKey: ${headers['apiKey']}' \\
  -H 'checkSum: ${headers['checkSum']}' \\
  -H 'GH-CLIENT-CONTEXT: ${headers['GH-CLIENT-CONTEXT']}' \\
  -H 'requestUID: ${headers['requestUID']}' \\
  -d '${JSON.stringify({ requestData: { encryptedData: encryptedPayload } })}'
=================`);

    let response: any;
    try {
      response = await axios.post(
        endpoint,
        { requestData: { encryptedData: encryptedPayload } },
        { headers },
      );
    } catch (error) {
      this.logger.error(`Failed to call ${logLabel}`, {
        endpoint,
        errorCode: error.code,
        errorMessage: error.message,
        errorCause: error.cause?.message,
        response: error.response?.status,
      responseBody: error.response?.data,      
      responseHeaders: error.response?.headers, 
      });
      throw error;
    }

    // Extract and decrypt response
    const responseApiKey: string = response.headers["apikey"];
    const responseCheckSum: string = response.headers["checksum"];
    const responseEncryptedData: string =
      response.data.results?.[0]?.encryptedData ??
      response.data.responseData?.encryptedData;

    const plainResponseApiKey = this.encryptionService.rsaDecrypt(
      responseApiKey,
      (yourOldPrivateKey as any).keyMaterial,
    );

    // Verify checkSum (if required)
    if (authConfig.encryptionConfig?.requiresCheckSum !== false) {
      const expectedCheckSum = this.encryptionService.generateCheckSum(
        plainResponseApiKey,
        responseEncryptedData,
      );
      if (responseCheckSum !== expectedCheckSum) {
        throw new Error(`${logLabel} response checkSum verification failed.`);
      }
    }

    // Store insurer's new public key
    const responsePayload = JSON.parse(
      this.encryptionService.aesDecrypt(
        responseEncryptedData,
        plainResponseApiKey,
      ),
    );
    const insurerNewPublicKeyPem = this.cryptoKeyService.base64ToPublicKeyPem(
      responsePayload.publicKey,
    );
    await storeKey(insurerNewPublicKeyPem);

    this.logger.log(`✅ ${logLabel} completed for ${authConfig.insurerName}`);
    return { success: true };
  }

  // ─────────────────────────────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────────────────────────────

  private generateRequestId(channelId: string): string {
    return `${channelId}-${this.encryptionService.generateUUID()}`;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
