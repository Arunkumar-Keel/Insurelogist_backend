import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import * as crypto from "crypto";
import { CryptoTransformService } from "@app/shared/data-transformers/crypto-transform.service";

type KeyOwner = "self" | "provider";
type KeyRole =
  | "current"
  | "previous"
  | "next"
  | "pending_current"
  | "pending_next";
type KeyType = "rsa_public" | "rsa_private" | "aes_symmetric" | "signing_key";

interface StoreKeyParams {
  authConfigId: string;
  keyOwner: KeyOwner;
  keyType: KeyType;
  keyRole: KeyRole;
  keyMaterial: string;
  validFrom: Date;
  validUntil?: Date;
  metadata?: Record<string, unknown>;
}

/**
 * CryptoKeyService
 *
 * Manages the 6-key rotation system for hybrid encryption insurers:
 * - Your keys:       A (previous), B (current), C (next)
 * - Provider's keys: X (previous), Y (current), Z (next)
 *
 * Works for ANY insurer (GHI, HDFC, ICICI, etc.)
 */
@Injectable()
export class CryptoKeyService {
  private readonly logger = new Logger(CryptoKeyService.name);

  constructor(
    private readonly repo: RepositoryService,
    private readonly cryptoTransform: CryptoTransformService,
    private readonly configService: ConfigService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────
  // KEY GENERATION
  // ─────────────────────────────────────────────────────────────────────

  /** Generate a new 2048-bit RSA key pair. */
  generateRsaKeyPair(): Promise<{ publicKey: string; privateKey: string }> {
    return new Promise((resolve, reject) => {
      crypto.generateKeyPair(
        "rsa",
        {
          modulusLength: 2048,
          publicKeyEncoding: { type: "spki", format: "pem" },
          privateKeyEncoding: { type: "pkcs8", format: "pem" },
        },
        (err, publicKey, privateKey) => {
          if (err) {
            this.logger.error("RSA key generation failed", {
              error: err.message,
            });
            return reject(err);
          }
          this.logger.debug("RSA key pair generated successfully");
          resolve({ publicKey, privateKey });
        },
      );
    });
  }

  // ─────────────────────────────────────────────────────────────────────
  // KEY STORAGE & RETRIEVAL
  // ─────────────────────────────────────────────────────────────────────

  /** Store a key in the vault. */
  async storeKey(params: StoreKeyParams): Promise<unknown> {
    try {
      const secret = this.configService.get("CRYPTO_KEY_ENCRYPTION_SECRET");

      const shouldEncrypt = secret && params.keyType !== "rsa_public";

      const keyMaterialToStore = shouldEncrypt
        ? this.cryptoTransform.encryptAES(params.keyMaterial, secret)
        : params.keyMaterial;

      const key = await this.repo.create("cryptoKeyStore", {
        authConfigId: params.authConfigId,
        keyOwner: params.keyOwner,
        keyType: params.keyType,
        keyRole: params.keyRole,
        keyMaterial: keyMaterialToStore,
        validFrom: params.validFrom,
        validUntil: params.validUntil,
        metadata: params.metadata ?? {},
        isActive: true,
        isDeleted: false,
      });

      this.logger.debug("Key stored successfully", {
        keyId: (key as any).id,
        keyOwner: params.keyOwner,
        keyRole: params.keyRole,
        encrypted: !!secret,
      });

      return key;
    } catch (error) {
      this.logger.error("Failed to store key", {
        keyOwner: params.keyOwner,
        keyRole: params.keyRole,
        error: error.message,
      });
      throw ResponseFactory.internalError(
        `Failed to store cryptographic key: ${error.message}`,
      );
    }
  }

  /**
   * Get the current valid key by owner, role, and type.
   * Returns `null` if no matching key is found.
   */
  async getKey(
    authConfigId: string,
    keyOwner: KeyOwner,
    keyRole: KeyRole,
    keyType: KeyType,
  ): Promise<unknown | null> {
    try {
      console.log("\n🔑 --- [DEBUG: getKey called] ---");
      console.log(`- authConfigId: "${authConfigId}"`);
      console.log(`- keyOwner:     "${keyOwner}"`);
      console.log(`- keyRole:      "${keyRole}"`);
      console.log(`- keyType:      "${keyType}"`);

      const key: any = await this.repo.findFirst(
        "cryptoKeyStore",
        {
          authConfigId,
          keyOwner,
          keyRole,
          keyType,
          isActive: true,
          isDeleted: false,
        },
        {
          orderBy: { createdAt: "desc" },
        },
      );

      console.log(`- Database key found: ${!!key}`);
      if (key) {
        console.log(`- Key ID:       "${key.id}"`);
        console.log(
          `- Key Material: "${key.keyMaterial ? key.keyMaterial.slice(0, 40) + "..." : "null"}"`,
        );
      }

      if (!key) {
        this.logger.warn("Key not found", {
          authConfigId,
          keyOwner,
          keyRole,
          keyType,
        });
        return null;
      }

      const secret = this.configService.get("CRYPTO_KEY_ENCRYPTION_SECRET");
      console.log(
        `- CRYPTO_KEY_ENCRYPTION_SECRET loaded: ${!!secret} (${secret ? secret.slice(0, 4) + "..." : "undefined"})`,
      );

      if (secret && key.keyMaterial.includes(":")) {
        try {
          console.log("- Attempting AES decryption of keyMaterial...");
          key.keyMaterial = this.cryptoTransform.decryptAES(
            key.keyMaterial,
            secret,
          );
          console.log(
            `- AES Decryption Success. Decrypted Key Material length: ${key.keyMaterial.length}`,
          );
        } catch (error) {
          console.error(`- AES Decryption Failed: ${error.message}`);
          this.logger.error("Failed to decrypt key material", {
            keyId: key.id,
            error: error.message,
          });
          return null;
        }
      } else {
        console.log(
          "- Skipping AES decryption (no ':' inside keyMaterial or secret is missing)",
        );
      }

      if (key && typeof key.keyMaterial === "string") {
        key.keyMaterial = key.keyMaterial.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").trim();
      }

      this.logger.debug("Key retrieved successfully", {
        keyId: (key as any).id,
        keyOwner,
        keyRole,
      });

      return key;
    } catch (error) {
      this.logger.error("Failed to retrieve key", {
        authConfigId,
        keyOwner,
        keyRole,
        error: error.message,
      });
      throw ResponseFactory.internalError(
        `Failed to retrieve cryptographic key: ${error.message}`,
      );
    }
  }

  /** Get all active keys for an auth config (admin / debugging). */
  async getAllKeys(authConfigId: string): Promise<unknown[]> {
    try {
      return await this.repo.findAll("cryptoKeyStore", {
        where: {
          authConfigId,
          isActive: true,
          isDeleted: false,
        },
      });
    } catch (error) {
      this.logger.error("Failed to retrieve all keys", {
        authConfigId,
        error: error.message,
      });
      throw ResponseFactory.internalError(
        `Failed to retrieve keys: ${error.message}`,
      );
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // KEY ROTATION - FIXED: Now rotates both public AND private keys
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Rotate keys for a given owner (self or provider):
   *   previous → archived (validUntil = now)
   *   current  → previous
   *   next     → current
   *
   * IMPORTANT: For 'self', rotates BOTH public AND private keys
   * IMPORTANT: For 'provider', rotates only public keys (we don't have their private keys)
   *
   * Call AFTER a successful key exchange with insurer.
   */

  async rotateKeys(authConfigId: string, keyOwner: KeyOwner): Promise<void> {
    this.logger.log(
      `Starting key rotation — authConfigId=${authConfigId}, keyOwner=${keyOwner}`,
    );

    const now = new Date();

    try {
      // Determine which key types to rotate
      const keyTypes: KeyType[] =
        keyOwner === "self"
          ? ["rsa_public", "rsa_private"] // Rotate both for self
          : ["rsa_public"]; // Only public for provider

      // Rotate each key type
      for (const keyType of keyTypes) {
        await this.rotateKeysForType(authConfigId, keyOwner, keyType, now);
      }

      this.logger.log(`✅ Key rotation complete for ${keyOwner}`);
    } catch (error) {
      this.logger.error("❌ Key rotation failed", {
        authConfigId,
        keyOwner,
        error: error.message,
        stack: error.stack,
      });
      throw ResponseFactory.internalError(
        `Key rotation failed: ${error.message}`,
      );
    }
  }

  /**
   * Rotate keys for a specific key type
   */
  private async rotateKeysForType(
    authConfigId: string,
    keyOwner: KeyOwner,
    keyType: KeyType,
    now: Date,
  ): Promise<void> {
    this.logger.debug(`Rotating ${keyType} for ${keyOwner}`);

    // Get all three keys: previous, current, next
    const [previousKey, currentKey, nextKey] = await Promise.all([
      this.getKey(authConfigId, keyOwner, "previous", keyType),
      this.getKey(authConfigId, keyOwner, "current", keyType),
      this.getKey(authConfigId, keyOwner, "next", keyType),
    ]);

    // Also check for pending keys (used during rotation)
    const [pendingCurrentKey, pendingNextKey] = await Promise.all([
      this.getKey(authConfigId, keyOwner, "pending_current", keyType),
      this.getKey(authConfigId, keyOwner, "pending_next", keyType),
    ]);

    // Archive the previous key (A/X)
    if (previousKey) {
      await this.repo.update(
        "cryptoKeyStore",
        { id: (previousKey as any).id },
        {
          validUntil: now,
          isActive: false,
          metadata: {
            ...(previousKey as any).metadata,
            archivedAt: now.toISOString(),
          },
        },
      );
      this.logger.debug(
        `Archived previous ${keyType}: ${(previousKey as any).id}`,
      );
    }

    // Current → Previous (B→A or Y→X)
    if (currentKey) {
      await this.repo.update(
        "cryptoKeyStore",
        { id: (currentKey as any).id },
        {
          keyRole: "previous",
        },
      );
      this.logger.debug(
        `Rotated current → previous ${keyType}: ${(currentKey as any).id}`,
      );
    }

    // Next → Current (C→B or Z→Y)
    // Use pending_current if it exists (from key exchange), otherwise use next
    const newCurrentKey = pendingCurrentKey || nextKey;
    if (newCurrentKey) {
      await this.repo.update(
        "cryptoKeyStore",
        { id: (newCurrentKey as any).id },
        {
          keyRole: "current",
        },
      );
      this.logger.debug(
        `Rotated next → current ${keyType}: ${(newCurrentKey as any).id}`,
      );
    }

    // Pending_next → Next (if exists)
    if (pendingNextKey) {
      await this.repo.update(
        "cryptoKeyStore",
        { id: (pendingNextKey as any).id },
        {
          keyRole: "next",
        },
      );
      this.logger.debug(
        `Rotated pending_next → next ${keyType}: ${(pendingNextKey as any).id}`,
      );
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // INSURER KEY STORAGE (Generic - works for any insurer)
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Store insurer's current public key received from getCurrentPubKey API
   * (Previously: storeGhiCurrentKey - now generic)
   */
  async storeInsurerCurrentKey(
    authConfigId: string,
    publicKeyPem: string,
  ): Promise<unknown> {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return this.storeKey({
      authConfigId,
      keyOwner: "provider",
      keyType: "rsa_public",
      keyRole: "pending_current", // Will be promoted to 'current' after rotation
      keyMaterial: publicKeyPem,
      validFrom: now,
      validUntil: tomorrow,
      metadata: { source: "getCurrentPubKey", receivedAt: now.toISOString() },
    });
  }

  /**
   * Store insurer's next public key received from getNextPubKey API
   * (Previously: storeGhiNextKey - now generic)
   */
  async storeInsurerNextKey(
    authConfigId: string,
    publicKeyPem: string,
  ): Promise<unknown> {
    const now = new Date();
    const dayAfterTomorrow = new Date(now);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);

    return this.storeKey({
      authConfigId,
      keyOwner: "provider",
      keyType: "rsa_public",
      keyRole: "pending_next", // Will be promoted to 'next' after rotation
      keyMaterial: publicKeyPem,
      validFrom: now,
      validUntil: dayAfterTomorrow,
      metadata: { source: "getNextPubKey", receivedAt: now.toISOString() },
    });
  }

  // Keep backward compatibility (aliases)
  async storeGhiCurrentKey(
    authConfigId: string,
    publicKeyPem: string,
  ): Promise<unknown> {
    return this.storeInsurerCurrentKey(authConfigId, publicKeyPem);
  }

  async storeGhiNextKey(
    authConfigId: string,
    publicKeyPem: string,
  ): Promise<unknown> {
    return this.storeInsurerNextKey(authConfigId, publicKeyPem);
  }

  // ─────────────────────────────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────────────────────────────

  /** Check whether a key exists and is currently valid. */
  async isKeyValid(
    authConfigId: string,
    keyOwner: KeyOwner,
    keyRole: KeyRole,
  ): Promise<boolean> {
    const key = await this.getKey(
      authConfigId,
      keyOwner,
      keyRole,
      "rsa_public",
    );
    return key !== null;
  }

  /**
   * Strip PEM headers / newlines and return the raw Base64 DER bytes.
   * Suitable for sending a public key to insurer.
   */
  getPublicKeyBase64(publicKeyPem: string): string {
    return publicKeyPem
      .replace(/-----BEGIN PUBLIC KEY-----/g, "")
      .replace(/-----END PUBLIC KEY-----/g, "")
      .replace(/\n/g, "")
      .trim();
  }

  /** Wrap raw Base64 DER bytes back into a PEM-formatted public key. */
  base64ToPublicKeyPem(base64Key: string): string {
    const formatted = base64Key.match(/.{1,64}/g)?.join("\n") ?? base64Key;
    return `-----BEGIN PUBLIC KEY-----\n${formatted}\n-----END PUBLIC KEY-----`;
  }

  /**
   * Get key statistics for monitoring/debugging
   */
  async getKeyStats(authConfigId: string): Promise<{
    self: { previous: boolean; current: boolean; next: boolean };
    provider: { previous: boolean; current: boolean; next: boolean };
  }> {
    const stats = {
      self: {
        previous: await this.isKeyValid(authConfigId, "self", "previous"),
        current: await this.isKeyValid(authConfigId, "self", "current"),
        next: await this.isKeyValid(authConfigId, "self", "next"),
      },
      provider: {
        previous: await this.isKeyValid(authConfigId, "provider", "previous"),
        current: await this.isKeyValid(authConfigId, "provider", "current"),
        next: await this.isKeyValid(authConfigId, "provider", "next"),
      },
    };

    this.logger.debug("Key stats retrieved", { authConfigId, stats });
    return stats;
  }
}
