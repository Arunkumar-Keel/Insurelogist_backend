import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';

@Injectable()
export class CryptoTransformService {
  constructor(private readonly jwtService: JwtService) {}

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
}