import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import * as forge from 'node-forge';

export const DEFAULT_PBKDF2_SALT = Buffer.from([
  0x26, 0xdc, 0xff, 0x00, 0xad, 0xed, 0x7a, 0xee,
  0xc5, 0xfe, 0x07, 0xaf, 0x4d, 0x08, 0x22, 0x3c,
]);

export interface Pbkdf2AesCbcOptions {
  key?: string;
  salt?: Buffer | string;
  iterations?: number;    // default: 1000 (standard RFC2898)
  digest?: string;        // default: 'sha1' (.NET default)
  keyLength?: number;     // default: 32 (AES-256)
  ivLength?: number;      // default: 16 (AES block size)
}



@Injectable()
export class CryptoTransformService {
  constructor(private readonly jwtService: JwtService) {}

  // ════════════════════════════════════════════════════════════════════════
  // EXISTING CRYPTO METHODS (Original implementation)
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Hash string using SHA-256
   */
  hashSHA256(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Hash string using MD5
   * Note: MD5 is not cryptographically secure. Use for non-security purposes only
   */
  hashMD5(data: string): string {
    return crypto.createHash('md5').update(data).digest('hex');
  }

  /**
   * Encrypt data using AES-256-CBC
   */
  encryptAES(data: string, secretKey: string): string {
    try {
      // Ensure key is 32 bytes for AES-256
      const key = crypto.scryptSync(secretKey, 'salt', 32);
      const iv = crypto.randomBytes(16);

      const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
      let encrypted = cipher.update(data, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      // Return IV + encrypted data (IV needed for decryption)
      return iv.toString('hex') + ':' + encrypted;
    } catch (error) {
      throw new Error(`Encryption failed: ${error.message}`);
    }
  }

  /**
   * Decrypt data using AES-256-CBC
   */
  decryptAES(encryptedData: string, secretKey: string): string {
    try {
      const parts = encryptedData.split(':');
      if (parts.length !== 2) {
        throw new Error('Invalid encrypted data format');
      }

      const iv = Buffer.from(parts[0], 'hex');
      const encrypted = parts[1];

      const key = crypto.scryptSync(secretKey, 'salt', 32);
      const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);

      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      throw new Error(`Decryption failed: ${error.message}`);
    }
  }

  /**
   * Sign JWT token
   * Make sure to inject JwtModule in your module with proper configuration
   */
  jwtSign(payload: object, options?: JwtSignOptions): string {
    return this.jwtService.sign(payload, options);
  }

  /**
   * Verify JWT token
   */
  jwtVerify<T extends Record<string, any> = any>(token: string, secret: string): T {
    try {
      return this.jwtService.verify<T>(token, { secret });
    } catch (error: any) {
      throw new Error(`JWT verification failed: ${error.message}`);
    }
  }

  /**
   * Decode JWT without verification (use with caution)
   */
  jwtDecode<T = any>(token: string): T {
    return this.jwtService.decode(token) as T;
  }

  /**
   * Generate HMAC-SHA256 signature
   */
  HMAC_SHA256(data: string, secret: string): string {
    return crypto
      .createHmac('sha256', secret)
      .update(data)
      .digest('hex');
  }

  /**
   * Generate signature for API requests
   */
  generateSignature(
    data: string | object,
    secret: string,
    algorithm: 'sha256' | 'sha512' = 'sha256',
  ): string {
    const payload = typeof data === 'string' ? data : JSON.stringify(data);
    return crypto
      .createHmac(algorithm, secret)
      .update(payload)
      .digest('hex');
  }

  /**
   * Verify signature
   */
  verifySignature(
    data: string | object,
    signature: string,
    secret: string,
    algorithm: 'sha256' | 'sha512' = 'sha256',
  ): boolean {
    const expectedSignature = this.generateSignature(data, secret, algorithm);
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature),
    );
  }

  /**
   * Generate random token
   */
  generateRandomToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Hash password using bcrypt-style approach
   * Note: For production, use bcrypt library instead
   */
  hashPassword(password: string, salt?: string): string {
    const actualSalt = salt || crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, actualSalt, 10000, 64, 'sha512');
    return `${actualSalt}:${hash.toString('hex')}`;
  }

  /**
   * Verify password against hash
   */
  verifyPassword(password: string, hashedPassword: string): boolean {
    try {
      const [salt, originalHash] = hashedPassword.split(':');
      const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512');
      return crypto.timingSafeEqual(
        Buffer.from(originalHash, 'hex'),
        hash,
      );
    } catch {
      return false;
    }
  }

  /**
   * Generate UUID v4
   */
  generateUUID(): string {
    return crypto.randomUUID();
  }

  /**
   * Base64 encode
   */
  base64Encode(data: string): string {
    return Buffer.from(data).toString('base64');
  }

  /**
   * Base64 decode
   */
  base64Decode(data: string): string {
    return Buffer.from(data, 'base64').toString('utf8');
  }

  /**
   * URL-safe Base64 encode
   */
  base64UrlEncode(data: string): string {
    return Buffer.from(data)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  /**
   * URL-safe Base64 decode
   */
  base64UrlDecode(data: string): string {
    const base64 = data
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    return Buffer.from(base64, 'base64').toString('utf8');
  }

  // ════════════════════════════════════════════════════════════════════════
  // GHI-SPECIFIC CRYPTO METHODS (Added for GHI authentication)
  // ════════════════════════════════════════════════════════════════════════

  /**
   * AES-256-GCM Encryption (GHI-specific)
   * 
   * Used for encrypting GHI API request/response payloads
   * Returns Base64-encoded: IV(12 bytes) + encrypted + authTag(16 bytes)
   * 
   * @param plainText - JSON string to encrypt
   * @param key - 32-character random key (plain apiKey)
   * @returns Base64-encoded encrypted data
   */
  encryptAES_GCM(plainText: string, key: string): string {
    try {
      // Ensure key is exactly 32 bytes (256 bits)
      const keyBuffer = Buffer.from(key.padEnd(32, '0').slice(0, 32), 'utf-8');

      // Generate random IV (12 bytes for GCM)
      const iv = crypto.randomBytes(12);

      // Create cipher
      const cipher = crypto.createCipheriv('aes-256-gcm', keyBuffer, iv);

      // Encrypt
      let encrypted = cipher.update(plainText, 'utf8');
      encrypted = Buffer.concat([encrypted, cipher.final()]);

      // Get auth tag
      const authTag = cipher.getAuthTag();

      // Combine: IV + encrypted + authTag
      const combined = Buffer.concat([iv, encrypted, authTag]);

      return combined.toString('base64');
    } catch (error) {
      throw new Error(`AES-GCM encryption failed: ${error.message}`);
    }
  }

  /**
   * AES-256-GCM Decryption (GHI-specific)
   * 
   * Used for decrypting GHI API responses
   * 
   * @param encryptedBase64 - Base64-encoded encrypted data
   * @param key - 32-character random key (plain apiKey)
   * @returns Decrypted plaintext
   */
  decryptAES_GCM(encryptedBase64: string, key: string): string {
    try {
      // Ensure key is exactly 32 bytes
      const keyBuffer = Buffer.from(key.padEnd(32, '0').slice(0, 32), 'utf-8');

      // Decode from base64
      const combined = Buffer.from(encryptedBase64, 'base64');

      // Extract components
      const iv = combined.slice(0, 12);
      const authTag = combined.slice(-16);
      const encrypted = combined.slice(12, -16);

      // Create decipher
      const decipher = crypto.createDecipheriv('aes-256-gcm', keyBuffer, iv);
      decipher.setAuthTag(authTag);

      // Decrypt
      let decrypted = decipher.update(encrypted);
      decrypted = Buffer.concat([decrypted, decipher.final()]);

      return decrypted.toString('utf8');
    } catch (error) {
      throw new Error(`AES-GCM decryption failed: ${error.message}`);
    }
  }

  /**
   * RSA-OAEP Encryption with SHA-256 (GHI-specific)
   * 
   * Used for encrypting GHI API keys in request/response headers
   * Uses node-forge because native crypto doesn't support OAEP with SHA-256
   * in the exact way GHI expects
   * 
   * @param plainText - Text to encrypt (usually the 32-char apiKey)
   * @param publicKeyPem - RSA public key in PEM format
   * @returns Base64-encoded encrypted text
   */
  rsaEncryptOAEP(plainText: string, publicKeyPem: string): string {
    try {
      const publicKey = forge.pki.publicKeyFromPem(publicKeyPem);
      const encrypted = publicKey.encrypt(plainText, 'RSA-OAEP', {
        md: forge.md.sha256.create(),
        mgf1: {
          md: forge.md.sha256.create(),
        },
      });
      return forge.util.encode64(encrypted);
    } catch (error) {
      throw new Error(`RSA-OAEP encryption failed: ${error.message}`);
    }
  }

  /**
   * RSA-OAEP Decryption with SHA-256 (GHI-specific)
   * 
   * Used for decrypting GHI API keys in response headers
   * 
   * @param encryptedBase64 - Base64-encoded encrypted text
   * @param privateKeyPem - RSA private key in PEM format
   * @returns Decrypted plaintext
   */
  rsaDecryptOAEP(encryptedBase64: string, privateKeyPem: string): string {
    try {
      const privateKey = forge.pki.privateKeyFromPem(privateKeyPem);
      const encrypted = forge.util.decode64(encryptedBase64);
      const decrypted = privateKey.decrypt(encrypted, 'RSA-OAEP', {
        md: forge.md.sha256.create(),
        mgf1: {
          md: forge.md.sha256.create(),
        },
      });
      return decrypted;
    } catch (error) {
      throw new Error(`RSA-OAEP decryption failed: ${error.message}`);
    }
  }

  /**
   * ROT47 Cipher (GHI-specific)
   * 
   * Used in gh-client-context encoding: JSON → Base64 → ROT47 → Base64
   * ROT47 is self-inverse: rot47(rot47(x)) = x
   * Shifts ASCII 33-126 by 47
   * 
   * @param input - String to encode/decode
   * @returns ROT47-encoded/decoded string
   */
  rot47(input: string): string {
    return input
      .split('')
      .map((char) => {
        const code = char.charCodeAt(0);
        if (code >= 33 && code <= 126) {
          return String.fromCharCode(33 + ((code + 14) % 94));
        }
        return char;
      })
      .join('');
  }

  /**
   * Build GHI gh-client-context header (GHI-specific)
   * 
   * Transformation: JSON → Base64 → ROT47 → Base64
   * 
   * @param context - Context object with requestUID, country, channelID, etc.
   * @returns Encoded gh-client-context header value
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
      clientIp: context.clientIp || '',
      lang: context.lang || 'EN',
      srcSystemName: context.srcSystemName,
      srcClientId: context.srcClientId || 'API',
    });

    // Step 1: Base64 encode
    const base64Step1 = this.base64Encode(json);

    // Step 2: Apply ROT47 cipher
    const rot47 = this.rot47(base64Step1);

    // Step 3: Base64 encode again
    const base64Step2 = this.base64Encode(rot47);

    return base64Step2;
  }

  /**
   * Decode GHI gh-client-context header (GHI-specific)
   * 
   * Reverse transformation: Base64 → ROT47 → Base64 → JSON
   * Useful for debugging/testing
   * 
   * @param encoded - Encoded gh-client-context header value
   * @returns Decoded context object
   */
  decodeGhClientContext(encoded: string): any {
    const base64Step1 = this.base64Decode(encoded);
    const unrot47 = this.rot47(base64Step1); // ROT47 is self-inverse
    const json = this.base64Decode(unrot47);
    return JSON.parse(json);
  }

  /**
   * Generate GHI checkSum (GHI-specific)
   * 
   * Formula: SHA256(plainApiKey + encryptedPayloadBase64)
   * 
   * @param plainApiKey - Unencrypted 32-character apiKey
   * @param encryptedPayloadBase64 - Base64-encoded encrypted payload
   * @returns Hex-encoded SHA-256 checkSum
   */
  generateGhiCheckSum(
    plainApiKey: string,
    encryptedPayloadBase64: string,
  ): string {
    const combined = plainApiKey + encryptedPayloadBase64;
    return this.hashSHA256(combined);
  }

  /**
   * Generate RSA key pair (2048-bit) (GHI-specific)
   * 
   * Used for daily key rotation
   * 
   * @returns Promise with publicKey and privateKey in PEM format
   */
  async generateRsaKeyPair(): Promise<{
    publicKey: string;
    privateKey: string;
  }> {
    return new Promise((resolve, reject) => {
      crypto.generateKeyPair(
        'rsa',
        {
          modulusLength: 2048,
          publicKeyEncoding: {
            type: 'spki',
            format: 'pem',
          },
          privateKeyEncoding: {
            type: 'pkcs8',
            format: 'pem',
          },
        },
        (err, publicKey, privateKey) => {
          if (err) {
            reject(new Error(`RSA key generation failed: ${err.message}`));
          } else {
            resolve({ publicKey, privateKey });
          }
        },
      );
    });
  }

  /**
   * Convert PEM public key to Base64 (GHI-specific)
   * 
   * Removes PEM headers and newlines for sending to GHI
   * 
   * @param publicKeyPem - Public key in PEM format
   * @returns Base64-encoded public key (no headers)
   */
  publicKeyPemToBase64(publicKeyPem: string): string {
    return publicKeyPem
      .replace(/-----BEGIN PUBLIC KEY-----/g, '')
      .replace(/-----END PUBLIC KEY-----/g, '')
      .replace(/\n/g, '')
      .trim();
  }

  /**
   * Convert Base64 public key to PEM format (GHI-specific)
   * 
   * Adds PEM headers and formats into 64-char lines
   * 
   * @param base64Key - Base64-encoded public key (no headers)
   * @returns Public key in PEM format
   */
  base64ToPublicKeyPem(base64Key: string): string {
    const formatted = base64Key.match(/.{1,64}/g)?.join('\n') || base64Key;
    return `-----BEGIN PUBLIC KEY-----\n${formatted}\n-----END PUBLIC KEY-----`;
  }


    // ════════════════════════════════════════════════════════════════════════
  // GENERIC AES-CBC WITH PBKDF2 (RFC 2898)
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Generic AES-256-CBC Encryption with PBKDF2 key derivation (RFC 2898)
   * Compatible with .NET RijndaelManaged / Rfc2898DeriveBytes
   */
  encryptAES_CBC_PBKDF2(plainText: string, options: Pbkdf2AesCbcOptions = {}): string {
    const {
      key = process.env.PAYMENT_SECRET_KEY || process.env.NIVABUPA_PAYMENT_SECRET_KEY || "nivabupauat@(!!*()@",
      salt = DEFAULT_PBKDF2_SALT,
      iterations = 1000,
      digest = 'sha1',
      keyLength = 32,
      ivLength = 16,
    } = options;

    const saltBuffer = Buffer.isBuffer(salt) ? salt : Buffer.from(salt, 'utf-8');
    const totalBytes = keyLength + ivLength;

    const derived = crypto.pbkdf2Sync(key, saltBuffer, iterations, totalBytes, digest);
    const keyBuffer = derived.subarray(0, keyLength);
    const ivBuffer = derived.subarray(keyLength, totalBytes);

    const cipher = crypto.createCipheriv('aes-256-cbc', keyBuffer, ivBuffer);
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    return encrypted.toString('base64');
  }

  /**
   * Generic AES-256-CBC Decryption with PBKDF2 key derivation (RFC 2898)
   * Compatible with .NET RijndaelManaged / Rfc2898DeriveBytes
   */
  decryptAES_CBC_PBKDF2(cipherText: string, options: Pbkdf2AesCbcOptions = {}): string {
    const {
      key = process.env.PAYMENT_SECRET_KEY || process.env.NIVABUPA_PAYMENT_SECRET_KEY || "nivabupauat@(!!*()@",
      salt = DEFAULT_PBKDF2_SALT,
      iterations = 1000,
      digest = 'sha1',
      keyLength = 32,
      ivLength = 16,
    } = options;

    const cleanCipherText = cipherText.trim().replace(/^["']|["']$/g, '');
    const saltBuffer = Buffer.isBuffer(salt) ? salt : Buffer.from(salt, 'utf-8');
    const totalBytes = keyLength + ivLength;

    const derived = crypto.pbkdf2Sync(key, saltBuffer, iterations, totalBytes, digest);
    const keyBuffer = derived.subarray(0, keyLength);
    const ivBuffer = derived.subarray(keyLength, totalBytes);

    const decipher = crypto.createDecipheriv('aes-256-cbc', keyBuffer, ivBuffer);
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(cleanCipherText, 'base64')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }
  /**
   * Generic Delimited String Parser (Pipes, commas, tabs, etc.)
   * Maps an array of tokens to specified field names.
   */
  parseDelimitedString<T = Record<string, string>>(
    rawString: string,
    fieldNames: (keyof T | string)[],
    delimiter: string = '|',
  ): Partial<T> {
    const parts = rawString.split(delimiter).map((p) => p.trim());
    const result: any = {};

    fieldNames.forEach((field, index) => {
      if (field) {
        result[field] = parts[index] ?? '';
      }
    });

    return result;
  }


}


