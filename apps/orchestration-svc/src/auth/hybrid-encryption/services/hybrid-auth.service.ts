import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { ResponseFactory } from "@app/shared";
import axios from "axios";

import { CryptoKeyService } from "./crypto-key.service";
import { EncryptionService } from "./encryption.service";
import { DeclarativeHybridEngine } from "./declarative-hybrid.engine";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";

interface AuthHeaders {
  headers: Record<string, string>;
  encryptedPayload: string;
  requestBody?: any;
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
    private readonly auditHelper: AuditPublisher,
    private readonly declarativeEngine: DeclarativeHybridEngine,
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
      console.log("authConfigIdauthConfigId", authConfigId);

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
      0,
      0,
      0,
      0,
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

      // ── UNIVERSAL DECLARATIVE HYBRID ENGINE CHECK ────────────────
      // WHY: If the insurer's authConfig specifies engine: "DECLARATIVE" or defines declarative body packaging,
      // route encryption through the DeclarativeHybridEngine (supporting configurable AES-GCM, AES-CBC, RSA-OAEP,
      // and HMAC-SHA256 headers like Care's x-request-id) without requiring bespoke insurer encryption services
      if (
        authConfig.encryptionConfig?.engine === "DECLARATIVE" ||
        authConfig.encryptionConfig?.packaging?.body
      ) {
        this.logger.debug(
          `Executing Universal Declarative Hybrid Engine for ${authConfig.insurerName}`,
        );

        const insurerPublicKey = await this.cryptoKeyService.getKey(
          authConfigId,
          "provider",
          "current",
          "rsa_public",
        );

        if (!insurerPublicKey) {
          throw ResponseFactory.internalError(
            `${authConfig.insurerName} current public key not found. Key rotation or exchange may be required.`,
          );
        }

        const declarativeResult = this.declarativeEngine.encrypt(
          payload,
          authConfig,
          (insurerPublicKey as any).keyMaterial,
        );

        return {
          headers: declarativeResult.headers,
          encryptedPayload:
            typeof declarativeResult.body === "string"
              ? declarativeResult.body
              : JSON.stringify(declarativeResult.body),
          requestBody: declarativeResult.body,
        };
      }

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

      console.log("\n=======================================================");
      console.log(
        `📤 [OUTBOUND PAYLOAD BEFORE ENCRYPTION] (${authConfig.insurerName}):`,
      );
      console.log(JSON.stringify(payload, null, 2));
      console.log("=======================================================\n");

      // Step 5: AES-256-GCM encrypt request payload
      const encryptedPayload = this.encryptionService.aesEncrypt(
        JSON.stringify(payload),
        apiKeyData.plainApiKey,
      );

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
   * Main entrypoint for Declarative Hybrid Encryption
   * Returns resolved headers and the packaged request body
   */
  async getAuthPayload(
    authConfigId: string,
    payload: Record<string, any>,
  ): Promise<{ headers: Record<string, string>; requestBody: any }> {
    const authHeaders = await this.getAuthHeaders(authConfigId, payload);
    return {
      headers: authHeaders.headers,
      requestBody:
        authHeaders.requestBody ?? {
          requestData: {
            encryptedData: authHeaders.encryptedPayload,
          },
        },
    };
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
    encryptedApiKey?: string,
    encryptedPayload?: string,
    checkSum?: string,
  ): Promise<any> {
    try {
      this.logger.debug("Decrypting hybrid auth response", { authConfigId });

      let effectivePayload = encryptedPayload;
      let effectiveApiKey = encryptedApiKey;
      if (!effectivePayload && typeof effectiveApiKey === "string" && (effectiveApiKey.includes(":") || effectiveApiKey.length > 60)) {
        effectivePayload = effectiveApiKey;
        effectiveApiKey = undefined;
      }

      // Step 1: Load configuration
      const authConfig = await this.loadAuthConfig(authConfigId);

      // Step 2: Get YOUR current private key
      const yourPrivateKey = await this.cryptoKeyService.getKey(
        authConfigId,
        "self",
        "current",
        "rsa_private",
      );

      // ── DECLARATIVE DECRYPTION CHECK ────────────────────────────
      // WHY: Insurers like Care Health Insurance return responses formatted as "iv:ciphertext".
      // Declarative decryption splits iv and ciphertext, uses the configured cipher mode (e.g. aes-256-gcm/cbc),
      // and logs the decrypted JSON clearly to facilitate troubleshooting during development and testing
      if (
        effectivePayload &&
        (authConfig.encryptionConfig?.engine === "DECLARATIVE" ||
        effectivePayload.includes(":"))
      ) {
        try {
          const decrypted = this.declarativeEngine.decrypt(
            effectivePayload,
            authConfig,
            (yourPrivateKey as any)?.keyMaterial,
            effectiveApiKey,
          );

          let parsed: any;
          try {
            parsed = typeof decrypted === "string" ? JSON.parse(decrypted) : decrypted;
          } catch {
            parsed = decrypted;
          }

          console.log("\n=======================================================");
          console.log(
            `🔓 [HYBRID-AUTH DECRYPTED RESPONSE] (${authConfig.insurerName || authConfigId}):`,
          );
          if (typeof parsed === "object" && parsed !== null) {
            console.log(JSON.stringify(parsed, null, 2));
          } else {
            console.log(parsed);
          }
          console.log("=======================================================\n");

          this.logger.log("Response decrypted successfully via Declarative Engine", {
            authConfigId,
            insurerName: authConfig.insurerName,
          });

          return parsed;
        } catch (decErr) {
          this.logger.warn(
            `Declarative decryption attempted: ${decErr.message}. Attempting fallback...`,
          );
        }
      }

      if (!yourPrivateKey) {
        throw ResponseFactory.internalError(
          "Your current private key not found. Key rotation may be required.",
        );
      }

      if (!effectiveApiKey || !effectivePayload) {
        throw ResponseFactory.validationError(
          [
            {
              code: "MISSING_DECRYPT_PARAMS",
              message: "Missing encryptedApiKey or encryptedPayload for standard hybrid decryption",
            },
          ],
          "Invalid decryption parameters",
        );
      }

      // Step 3: Decrypt response apiKey using YOUR private key (RSA)
      const plainResponseApiKey = this.encryptionService.rsaDecrypt(
        effectiveApiKey,
        (yourPrivateKey as any).keyMaterial,
      );

      // Step 4: Verify checkSum (if required by insurer)
      if (authConfig.encryptionConfig?.requiresCheckSum !== false && checkSum) {
        const expectedCheckSum = this.encryptionService.generateCheckSum(
          plainResponseApiKey,
          effectivePayload,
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
        effectivePayload,
        plainResponseApiKey,
      );

      console.log("\n=======================================================");
      console.log(
        `🔓 [HYBRID-AUTH SERVICE DECRYPTED PAYLOAD] (${authConfig.insurerName}):`,
      );
      try {
        const parsed =
          typeof decryptedPayload === "string"
            ? JSON.parse(decryptedPayload)
            : decryptedPayload;
        console.log(JSON.stringify(parsed, null, 2));
      } catch {
        console.dir(decryptedPayload, { depth: null, colors: true });
      }
      console.log("=======================================================\n");

      debugger;

      this.logger.log("Response decrypted successfully", {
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
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const block = String(Math.floor(now.getMinutes() / 20) * 20).padStart(
      2,
      "0",
    );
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
    // 1. Generate a brand-new, guaranteed unique key (Request-Level Uniqueness)
    // Our generateRandomApiKey() uses a timestamp prefix + randomness.
    const plainApiKey = this.encryptionService.generateRandomApiKey();
    const apiKeyHash = this.encryptionService.hashApiKey(plainApiKey);

    const generatedAt = new Date();
    // Retention: Keep track of used keys until midnight to prevent any daily repeats
    const expiresAt = new Date(
      generatedAt.getTime() + this.getMidnightTtlSeconds() * 1000,
    );

    // 2. Store in database (Tracking & Audit)
    // The @unique constraint on apiKeyHash in the DB ensures 100% daily uniqueness.
    await this.repo.create("apiSessionKey", {
      authConfigId: authConfig.id,
      plainApiKey,
      apiKeyHash,
      createdAt: generatedAt,
      expiresAt: expiresAt,
      timeBlock: "PER_REQUEST", // Marked as per-request instead of 20-min block
    });

    this.logger.log(
      "Fresh per-request apiKey generated and stored in database",
      {
        insurerName: authConfig.insurerName,
        generatedAt,
      },
    );

    return { plainApiKey, apiKeyHash };
  }

  // Invalidate only the CURRENT block's key (e.g. on auth failure)
  // Used-keys Set is untouched → old key will never repeat
  // Invalidate only the CURRENT block's key from the database
  async invalidateApiKey(authConfigId: string): Promise<void> {
    const timeBlock = this.getCurrentTimeBlock();

    // We remove the record so the next request generates a fresh one
    // Alternatively, you could update a flag 'isExpired' = true
    await this.repo.deleteMany("apiSessionKey", {
      authConfigId: authConfigId,
      timeBlock: timeBlock,
    });

    this.logger.log(
      `Active apiKey invalidated for block ${timeBlock} (${authConfigId}) in database.`,
    );
  }

  /**
   * Prune old session keys from the database to prevent infinite growth.
   *
   * Typically called by a scheduled job.
   * @param retentionHours - How many hours of keys to keep (default: 24h)
   */
  async cleanupOldSessionKeys(retentionHours: number = 24): Promise<number> {
    const cutoff = new Date(Date.now() - retentionHours * 60 * 60 * 1000);

    try {
      this.logger.log(
        `Cleaning session keys older than ${cutoff.toISOString()} (${retentionHours}h retention)`,
      );
      const result: any = await this.repo.deleteMany("apiSessionKey", {
        createdAt: { lt: cutoff },
      });

      const count = result?.count ?? 0;
      this.logger.log(`Session key cleanup complete. Removed ${count} keys.`);
      return count;
    } catch (error) {
      this.logger.error("Failed to cleanup old session keys", {
        error: error.message,
      });
      throw error;
    }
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
  /**
   * Execute current key exchange (Y ↔ B)
   * Should be called after 05:05 AM
   */
  async executeCurrentKeyExchange(
    authConfigId: string,
  ): Promise<KeyExchangeResult & { insurerName: string }> {
    const authConfig = await this.loadAuthConfig(authConfigId);
    this.logger.log(
      `🔄 Starting current key exchange for: ${authConfig.insurerName}`,
    );

    // Check if we already have a pending key from a previous retry today
    const existingPublicKey = await this.cryptoKeyService.getKey(
      authConfigId,
      "self",
      "pending_current",
      "rsa_public",
    );

    let publicKeyToExchange = (existingPublicKey as any)?.keyMaterial;

    if (!publicKeyToExchange) {
      this.logger.log(
        `No existing pending_current key found. Generating fresh key pair B.`,
      );
      // Generate fresh key pair B
      const keyPairB = await this.cryptoKeyService.generateRsaKeyPair();
      const now = new Date();

      // Store pending keys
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
      ]);
      publicKeyToExchange = keyPairB.publicKey;
    } else {
      this.logger.log(
        `Found existing pending_current key. Reusing it for retry.`,
      );
    }

    const result = await this.exchangeCurrentPublicKey(
      authConfig,
      publicKeyToExchange,
    );

    if (result.success) {
      this.logger.log(
        `✅ Current key exchange completed for ${authConfig.insurerName}`,
      );
    }

    return { ...result, insurerName: authConfig.insurerName };
  }

  /**
   * Execute next key exchange (Z ↔ C)
   * Should be called after 06:05 AM
   */
  async executeNextKeyExchange(
    authConfigId: string,
  ): Promise<KeyExchangeResult & { insurerName: string }> {
    const authConfig = await this.loadAuthConfig(authConfigId);
    this.logger.log(
      `🔄 Starting next key exchange for: ${authConfig.insurerName}`,
    );

    // Check if we already have a pending key from a previous retry today
    const existingPublicKey = await this.cryptoKeyService.getKey(
      authConfigId,
      "self",
      "pending_next",
      "rsa_public",
    );

    let publicKeyToExchange = (existingPublicKey as any)?.keyMaterial;

    if (!publicKeyToExchange) {
      this.logger.log(
        `No existing pending_next key found. Generating fresh key pair C.`,
      );
      // Generate fresh key pair C
      const keyPairC = await this.cryptoKeyService.generateRsaKeyPair();
      const now = new Date();

      // Store pending keys
      await Promise.all([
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
      publicKeyToExchange = keyPairC.publicKey;
    } else {
      this.logger.log(`Found existing pending_next key. Reusing it for retry.`);
    }

    const result = await this.exchangeNextPublicKey(
      authConfig,
      publicKeyToExchange,
    );

    if (result.success) {
      this.logger.log(
        `✅ Next key exchange completed for ${authConfig.insurerName}`,
      );
    }

    return { ...result, insurerName: authConfig.insurerName };
  }

  /**
   * Execute final rotation in database
   * Call after successful current AND next exchanges
   */
  async finalizeKeyRotation(authConfigId: string): Promise<void> {
    this.logger.log(`Rotating keys in database for config ${authConfigId}...`);
    await Promise.all([
      this.cryptoKeyService.rotateKeys(authConfigId, "self"),
      this.cryptoKeyService.rotateKeys(authConfigId, "provider"),
    ]);
    this.logger.log(`✅ Database rotation complete.`);
  }

  /**
   * Execute daily key rotation for ANY insurer
   *
   * NOTE: For GHI, this should ideally be split into two calls at 5 AM and 6 AM.
   * This wrapper remains for insurers who don't have strict time window requirements.
   */
  async executeDailyKeyRotation(
    authConfigId: string,
  ): Promise<KeyRotationResult> {
    try {
      const currentResult = await this.executeCurrentKeyExchange(authConfigId);
      if (!currentResult.success) throw new Error(currentResult.error);

      const authConfig = await this.loadAuthConfig(authConfigId);
      const delayMs = authConfig.keyRotationConfig?.delayBetweenCallsMs || 3000;
      await this.sleep(delayMs);

      const nextResult = await this.executeNextKeyExchange(authConfigId);
      if (!nextResult.success) throw new Error(nextResult.error);

      await this.finalizeKeyRotation(authConfigId);

      return {
        success: true,
        currentKeyExchanged: true,
        nextKeyExchanged: true,
      };
    } catch (error) {
      this.logger.error("Daily key rotation failed", {
        authConfigId,
        error: error.message,
      });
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
      const endpoint = authConfig.keyRotationConfig.getCurrentKeyUrl;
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

    // FIX: Use 'current' roles instead of 'previous'
    // Before rotation, the "previously generated" key is in the 'current' slot.
    const [insurerOldKey, yourOldPrivateKey] = await Promise.all([
      this.cryptoKeyService.getKey(
        authConfig.id,
        "provider",
        "current",
        "rsa_public",
      ),
      this.cryptoKeyService.getKey(
        authConfig.id,
        "self",
        "current",
        "rsa_private",
      ),
    ]);

    if (!insurerOldKey || !yourOldPrivateKey) {
      throw new Error(
        `Required current keys not found for ${authConfig.insurerName} key exchange.`,
      );
    }

    // Build and encrypt request
    const plainApiKey = this.encryptionService.generateRandomApiKey();
    const encryptedApiKey = this.encryptionService.rsaEncrypt(
      plainApiKey,
      (insurerOldKey as any).keyMaterial,
    );

    const publicKeyBase64 =
      this.cryptoKeyService.getPublicKeyBase64(yourNewPublicKey);
    const encryptedPayload = this.encryptionService.aesEncrypt(
      publicKeyBase64,
      plainApiKey,
    );

    const checkSum = this.encryptionService.generateCheckSum(
      plainApiKey,
      encryptedPayload,
    );

    // Build headers
    const headers = this.buildCustomHeaders(
      authConfig,
      encryptedApiKey,
      checkSum,
      "",
    );

    // Call insurer's API
    let response: any;
    const startTime = Date.now();
    const requestPayload = {
      requestData: { encryptedData: encryptedPayload },
    };
    try {
      this.logger.debug(`[${logLabel}] Full request:`, {
        endpoint,
        headers,
        payload: requestPayload,
      });

      response = await axios.post(endpoint, requestPayload, { headers });
    } catch (error) {
      this.logger.error(`Failed to call ${logLabel}`, {
        endpoint,
        errorCode: error.code,
        errorMessage: error.message,
        response: error.response?.status,
        responseBody: error.response?.data,
      });

      await this.auditHelper.logThirdparty({
        partner: authConfig.insurerName,
        partnerEndpoint: endpoint,
        sourceService: "orchestration-svc",
        method: "POST",
        statusCode: error.response?.status ?? 500,
        status: "FAILED",
        durationMs: Date.now() - startTime,
        requestHeaders: headers,
        requestPayload: JSON.stringify(requestPayload),
        responseHeaders: error.response?.headers,
        responsePayload: error.response?.data
          ? JSON.stringify(error.response.data)
          : undefined,
        errorMessage: error.message,
      });

      throw error;
    }

    // Extract and decrypt response
    const responseApiKey: string = response.headers["apikey"];
    const responseCheckSum: string = response.headers["checksum"];
    const responseEncryptedData: string =
      response.data.results?.[0]?.encryptedData ??
      response.data.responseData?.encryptedData;

    await this.auditHelper.logThirdparty({
      partner: authConfig.insurerName,
      partnerEndpoint: endpoint,
      sourceService: "orchestration-svc",
      method: "POST",
      statusCode: response.status,
      status: "SUCCESS",
      durationMs: Date.now() - startTime,
      requestHeaders: headers,
      requestPayload: JSON.stringify(requestPayload),
      responseHeaders: response.headers,
      responsePayload: JSON.stringify(response.data),
    });

    let plainResponseApiKey: string | null = null;
    try {
      plainResponseApiKey = this.encryptionService.rsaDecrypt(
        responseApiKey,
        (yourOldPrivateKey as any).keyMaterial,
      );
    } catch (decryptErr) {
      this.logger.warn(
        `[${logLabel}] Could not decrypt response API key using current private key (${decryptErr.message}). ` +
          `Proceeding with rotation since provider successfully accepted our new public key.`,
      );
    }

    if (plainResponseApiKey) {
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
      const decryptedResponse = this.encryptionService.aesDecrypt(
        responseEncryptedData,
        plainResponseApiKey,
      );

      let insurerNewPublicKeyPem: string;
      try {
        const responsePayload = JSON.parse(decryptedResponse);
        insurerNewPublicKeyPem = this.cryptoKeyService.base64ToPublicKeyPem(
          responsePayload.publicKey,
        );
      } catch (e) {
        // If it's not JSON, assume they returned the raw base64 string
        insurerNewPublicKeyPem =
          this.cryptoKeyService.base64ToPublicKeyPem(decryptedResponse);
      }
      await storeKey(insurerNewPublicKeyPem);
    }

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
