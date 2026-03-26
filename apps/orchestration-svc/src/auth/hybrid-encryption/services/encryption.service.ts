
import { CryptoTransformService } from '@app/shared/data-transformers/crypto-transform.service';
import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import * as forge from 'node-forge';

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
      const publicKey = forge.pki.publicKeyFromPem(publicKeyPem);
      const encrypted = publicKey.encrypt(plainText, 'RSA-OAEP', {
        md: forge.md.sha256.create(),
        mgf1: { md: forge.md.sha256.create() },
      });
      return forge.util.encode64(encrypted);
    } catch (error) {
      this.logger.error('RSA encryption failed', {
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
      const privateKey = forge.pki.privateKeyFromPem(privateKeyPem);
      const encrypted = forge.util.decode64(encryptedBase64);
      const decrypted = privateKey.decrypt(encrypted, 'RSA-OAEP', {
        md: forge.md.sha256.create(),
        mgf1: { md: forge.md.sha256.create() },
      });
      return decrypted;
    } catch (error) {
      this.logger.error('RSA decryption failed', { error: error.message });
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
    const keyBuffer = Buffer.from(key, 'utf-8');
      const iv = crypto.randomBytes(32);

      const cipher = crypto.createCipheriv('aes-256-gcm', keyBuffer, iv);
      const encrypted = Buffer.concat([
        cipher.update(plainText, 'utf8'),
        cipher.final(),
      ]);
      const authTag = cipher.getAuthTag();

        // GHI's structure: [ivLength(1 byte)][IV(32)][Ciphertext][AuthTag(16)]
    const ivLengthByte = Buffer.from([iv.length]); // Add length byte!
    return Buffer.concat([ivLengthByte, iv, encrypted, authTag]).toString('base64');
    } catch (error) {
      this.logger.error('AES encryption failed', { error: error.message });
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
    const keyBuffer = Buffer.from(key, 'utf-8');
    const combined = Buffer.from(encryptedBase64, 'base64');

    // Read IV length from first byte (GHI's approach!)
    const ivLength = combined[0];
    
    // Extract IV based on the length byte
    const iv = combined.slice(1, 1 + ivLength);
    
    // Remaining bytes = Ciphertext + AuthTag
    const encryptedData = combined.slice(1 + ivLength);
    const authTag = encryptedData.slice(-16);
    const encrypted = encryptedData.slice(0, -16);

    const decipher = crypto.createDecipheriv('aes-256-gcm', keyBuffer, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch (error) {
    this.logger.error('AES decryption failed', { error: error.message });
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
  generateCheckSum(plainApiKey: string, encryptedPayloadBase64: string): string {
    return this.cryptoTransform.hashSHA256(plainApiKey + encryptedPayloadBase64);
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
      clientIp: context.clientIp ?? '',
      lang: context.lang ?? 'EN',
      srcSystemName: context.srcSystemName,
      srcClientId: context.srcClientId ?? 'API',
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
      .split('')
      .map((char) => {
        const code = char.charCodeAt(0);
        return code >= 33 && code <= 126
          ? String.fromCharCode(33 + ((code + 14) % 94))
          : char;
      })
      .join('');
  }

  // ─────────────────────────────────────────────────────────────────────
  // API KEY HELPERS
  // ─────────────────────────────────────────────────────────────────────

/**
 * Generate a random 32-character API key.
 * Format: YYYYMMDDHHM0 (12 chars, rounded to 20-min block) + 20 random chars = 32
 * 
 * Why this works:
 * - Time prefix (rounded to 20-min block) makes key naturally unique per 20-min window
 * - New block = new key automatically — no manual expiry tracking needed
 * - Random suffix ensures no collision within the same 20-min block
 * - After midnight date changes — full reset, keys can be "reused" as GHI allows
 */
generateRandomApiKey(): string {
  const PICKER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ~`@#$%^&*()- _0123456789!+={[]};:"\' <,>.?/\\|abcdefghijklmnopqrstuvwxyz';
  
  // Round current time down to nearest 20-min block
  // e.g. 14:37 → 14:20, 14:55 → 14:40, 15:03 → 15:00
  const now = new Date();
  const minutes = now.getMinutes();
  const roundedMinutes = Math.floor(minutes / 20) * 20; // 0, 20, or 40
  
  const YYYY = now.getFullYear();
  const MM   = String(now.getMonth() + 1).padStart(2, '0');
  const DD   = String(now.getDate()).padStart(2, '0');
  const HH   = String(now.getHours()).padStart(2, '0');
  const mm   = String(roundedMinutes).padStart(2, '0');
  
  const timePrefix = `${YYYY}${MM}${DD}${HH}${mm}`; // 12 chars e.g. 202603151420
  
  // 20 random chars from GHI picker
  const randomBytes = crypto.randomBytes(20);
  let randomSuffix = '';
  for (let i = 0; i < 20; i++) {
    randomSuffix += PICKER[randomBytes[i] % PICKER.length];
  }
  
  return timePrefix + randomSuffix; // 12 + 20 = 32 chars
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
