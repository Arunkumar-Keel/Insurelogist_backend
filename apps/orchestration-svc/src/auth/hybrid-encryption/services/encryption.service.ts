import { CryptoTransformService } from "@app/shared/data-transformers/crypto-transform.service";
import { Injectable, Logger } from "@nestjs/common";
import * as crypto from "crypto";
import * as forge from "node-forge";

/**
 * EncryptionService for GHI API
 *
 * Handles GHI-specific encryption:
 * - RSA-OAEP for apiKey (uses node-forge)
 * - AES-256-GCM for payload (uses crypto)
 * - SHA256 checkSum (delegates to CryptoTransformService)
 * - gh-client-context encoding (Base64 + ROT47)
 */
@Injectable()
export class EncryptionService {
  private readonly logger = new Logger(EncryptionService.name);

  constructor(private readonly cryptoTransform: CryptoTransformService) {}

  // ─────────────────────────────────────────────────────────────────────
  // RSA ENCRYPTION (GHI-specific: OAEP padding for apiKey)
  // ─────────────────────────────────────────────────────────────────────

  /**
   * RSA encrypt using public key with OAEP padding.
   * Used for: Encrypting apiKey in request/response headers.
   *
   * Note: Uses node-forge because native crypto.publicEncrypt doesn't
   * support OAEP with SHA-256 in the same way GHI expects.
   */
  rsaEncrypt(plainText: string, publicKeyPem: string): string {
    try {
      const cleanKey = (publicKeyPem || "").replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").trim();
      const publicKey = forge.pki.publicKeyFromPem(cleanKey);
      const encrypted = publicKey.encrypt(plainText, "RSA-OAEP", {
        md: forge.md.sha256.create(),
        mgf1: { md: forge.md.sha256.create() },
      });
      return forge.util.encode64(encrypted);
    } catch (error) {
      this.logger.error("RSA encryption failed", {
        error: error.message,
        keyPreview: publicKeyPem.substring(0, 50),
      });
      throw new Error(`RSA encryption failed: ${error.message}`);
    }
  }

  /**
   * RSA decrypt using private key with OAEP padding.
   * Used for: Decrypting apiKey in response headers.
   */
  rsaDecrypt(encryptedBase64: string, privateKeyPem: string): string {
    try {
      const cleanKey = (privateKeyPem || "").replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").trim();
      const privateKey = forge.pki.privateKeyFromPem(cleanKey);
      const encrypted = forge.util.decode64(encryptedBase64);
      const decrypted = privateKey.decrypt(encrypted, "RSA-OAEP", {
        md: forge.md.sha256.create(),
        mgf1: { md: forge.md.sha256.create() },
      });
      return decrypted;
    } catch (error) {
      this.logger.error("RSA decryption failed", { error: error.message });
      throw new Error(`RSA decryption failed: ${error.message}`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // AES ENCRYPTION (GHI-specific: GCM mode for payload)
  // ─────────────────────────────────────────────────────────────────────

  /**
   * AES-256-GCM encryption.
   * Used for: Encrypting request/response payloads.
   *
   * @param plainText - JSON string to encrypt
   * @param key       - 32-character random key (plain apiKey)
   * @returns Base64-encoded: IV(12 bytes) + ciphertext + authTag(16 bytes)
   */
  aesEncrypt(plainText: string, key: string): string {
    try {
      const keyBuffer = Buffer.from(key, "utf-8");
      const iv = crypto.randomBytes(32);

      const cipher = crypto.createCipheriv("aes-256-gcm", keyBuffer, iv);
      const encrypted = Buffer.concat([
        cipher.update(plainText, "utf8"),
        cipher.final(),
      ]);
      const authTag = cipher.getAuthTag();

      // GHI's structure: [ivLength(1 byte)][IV(32)][Ciphertext][AuthTag(16)]
      const ivLengthByte = Buffer.from([iv.length]); // Add length byte!
      return Buffer.concat([ivLengthByte, iv, encrypted, authTag]).toString(
        "base64",
      );
    } catch (error) {
      this.logger.error("AES encryption failed", { error: error.message });
      throw new Error(`AES encryption failed: ${error.message}`);
    }
  }

  /**
   * AES-256-GCM decryption.
   *
   * @param encryptedBase64 - Base64-encoded: IV(12) + ciphertext + authTag(16)
   * @param key             - 32-character key (plain apiKey)
   */
  aesDecrypt(encryptedBase64: string, key: string): string {
    try {
      // Use key directly (no padding)
      const keyBuffer = Buffer.from(key, "utf-8");
      const combined = Buffer.from(encryptedBase64, "base64");

      // Read IV length from first byte (GHI's approach!)
      const ivLength = combined[0];

      // Extract IV based on the length byte
      const iv = combined.slice(1, 1 + ivLength);

      // Remaining bytes = Ciphertext + AuthTag
      const encryptedData = combined.slice(1 + ivLength);
      const authTag = encryptedData.slice(-16);
      const encrypted = encryptedData.slice(0, -16);

      const decipher = crypto.createDecipheriv("aes-256-gcm", keyBuffer, iv);
      decipher.setAuthTag(authTag);

      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final(),
      ]);
      return decrypted.toString("utf8");
    } catch (error) {
      this.logger.error("AES decryption failed", { error: error.message });
      throw new Error(`AES decryption failed: ${error.message}`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // CHECKSUM
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Generate SHA256 checkSum for GHI API.
   * Formula: SHA256(plainApiKey + encryptedPayloadBase64)
   */
  generateCheckSum(
    plainApiKey: string,
    encryptedPayloadBase64: string,
  ): string {
    return this.cryptoTransform.hashSHA256(
      plainApiKey + encryptedPayloadBase64,
    );
  }

  // ─────────────────────────────────────────────────────────────────────
  // GH-CLIENT-CONTEXT ENCODING (Base64 → ROT47 → Base64)
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Build the gh-client-context header value.
   * Transformation: JSON → Base64 → ROT47 → Base64
   */
  buildGhClientContext(context: {
    requestUID: string;
    country: string;
    channelID: string;
    clientIp?: string;
    lang?: string;
    srcSystemName: string;
    srcClientId?: string;
  }): string {
    const json = JSON.stringify({
      requestUID: context.requestUID,
      country: context.country,
      channelID: context.channelID,
      clientIp: context.clientIp ?? "",
      lang: context.lang ?? "EN",
      srcSystemName: context.srcSystemName,
      srcClientId: context.srcClientId ?? "API",
    });

    const base64Step1 = this.cryptoTransform.base64Encode(json);
    const rot47 = this.rot47(base64Step1);
    return this.cryptoTransform.base64Encode(rot47);
  }

  /**
   * Decode gh-client-context header (for testing/debugging).
   * Reverse: Base64 → ROT47 → Base64 → JSON
   */
  decodeGhClientContext(encoded: string): Record<string, unknown> {
    const base64Step1 = this.cryptoTransform.base64Decode(encoded);
    const unrot47 = this.rot47(base64Step1); // ROT47 is self-inverse
    const json = this.cryptoTransform.base64Decode(unrot47);
    return JSON.parse(json);
  }

  /**
   * ROT47 cipher — shifts printable ASCII (33–126) by 47 positions.
   * Self-inverse: rot47(rot47(x)) === x
   */
  private rot47(input: string): string {
    return input
      .split("")
      .map((char) => {
        const code = char.charCodeAt(0);
        return code >= 33 && code <= 126
          ? String.fromCharCode(33 + ((code + 14) % 94))
          : char;
      })
      .join("");
  }

  // ─────────────────────────────────────────────────────────────────────
  // API KEY HELPERS
  // ─────────────────────────────────────────────────────────────────────
  generateRandomApiKey(): string {
    // 1. Timestamp component (Base36) - Guaranteed unique per millisecond
    // Typically 8-9 characters: "lnl3a4bd"
    const timestamp = Date.now().toString(36);

    // 2. High-entropy random component
    const randomLength = 32 - timestamp.length;
    const randomBytes = crypto.randomBytes(randomLength);

    // Use a clean but high-entropy character set
    const PICKER =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

    let randomPart = "";
    for (let i = 0; i < randomLength; i++) {
      randomPart += PICKER[randomBytes[i] % PICKER.length];
    }

    // Result is exactly 32 characters, unique and efficient
    return timestamp + randomPart;
  }

  /** SHA256 hash of an API key (for storage). */
  hashApiKey(apiKey: string): string {
    return this.cryptoTransform.hashSHA256(apiKey);
  }

  // ─────────────────────────────────────────────────────────────────────
  // UUID
  // ─────────────────────────────────────────────────────────────────────

  /** Generate a UUID (delegates to CryptoTransformService). */
  generateUUID(): string {
    return this.cryptoTransform.generateUUID();
  }
}
