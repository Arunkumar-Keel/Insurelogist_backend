// apps/orchestration-svc/src/modules/ghi-auth/services/api-key-manager.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { EncryptionService } from './encryption.service';

interface ApiKeyResult {
  plainApiKey: string;
  apiKeyHash: string;
  isNew: boolean;
}

/**
 * ApiKeyManagerService
 *
 * Manages GHI API key lifecycle:
 * - Generate a random 32-char apiKey
 * - Track usage (20-minute window OR 60-hit limit)
 * - Auto-generate a new key when the current one expires
 *
 * NOTE: Plain API keys cannot currently be recovered from stored hashes.
 * The service always generates a fresh key per request until encrypted
 * storage is enabled (see TODO below).
 */
@Injectable()
export class ApiKeyManagerService {
  private readonly logger = new Logger(ApiKeyManagerService.name);

  private readonly API_KEY_VALIDITY_MINUTES = 20;
  private readonly API_KEY_MAX_HITS = 60;

  constructor(
    private readonly repo: RepositoryService,
    private readonly encryptionService: EncryptionService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────
  // PUBLIC API
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Return a valid API key for the given authConfig, generating a new one
   * if the current key has expired or exceeded its hit limit.
   */
  async getOrGenerateApiKey(authConfigId: string): Promise<ApiKeyResult> {
    try {
      const current = await this.getCurrentValidApiKey(authConfigId);

      if (current) {
        this.logger.debug('Reusing existing API key', {
          apiKeyHash: current.apiKeyHash,
          hitCount: current.hitCount,
        });
        return { plainApiKey: current.plainApiKey, apiKeyHash: current.apiKeyHash, isNew: false };
      }

      // Generate a fresh key — log entry is created lazily via trackApiKeyUsage
      this.logger.debug('Generating new API key');
      const plainApiKey = this.encryptionService.generateRandomApiKey();
      const apiKeyHash = this.encryptionService.hashApiKey(plainApiKey);

      return { plainApiKey, apiKeyHash, isNew: true };
    } catch (error) {
      this.logger.error('Failed to get/generate API key', {
        authConfigId,
        error: error.message,
      });
      throw ResponseFactory.internalError(
        `Failed to manage API key: ${error.message}`,
      );
    }
  }

  /**
   * Record API key usage.
   * Creates a new log entry on first use; increments hit count on subsequent calls.
   * Failures are swallowed so that tracking never blocks the main request.
   */
  async trackApiKeyUsage(
    authConfigId: string,
    apiKeyHash: string,
    requestUid: string,
  ): Promise<void> {
    try {
      const now = new Date();
      const validSince = new Date(
        now.getTime() - this.API_KEY_VALIDITY_MINUTES * 60 * 1000,
      );
      const expiresAt = new Date(
        now.getTime() + this.API_KEY_VALIDITY_MINUTES * 60 * 1000,
      );

      const existing : any = await this.repo.findFirst('apiRequestLog', {
        authConfigId,
        apiKeyHash,
        apiKeyGeneratedAt: { gte: validSince },
        isActive: true,
        isDeleted: false,
      });

      if (existing) {
        await this.repo.update('apiRequestLog', existing.id, {
          hitCount: existing.hitCount + 1,
          requestUid,
        });
        this.logger.debug('API key usage tracked', {
          apiKeyHash,
          hitCount: existing.hitCount + 1,
        });
      } else {
        await this.repo.create('apiRequestLog', {
          authConfigId,
          apiKeyHash,
          requestUid,
          apiKeyGeneratedAt: now,
          apiKeyExpiresAt: expiresAt,
          hitCount: 1,
          isActive: true,
          isDeleted: false,
        });
        this.logger.debug('New API key log created', { apiKeyHash, expiresAt });
      }
    } catch (error) {
      // Non-fatal: log but don't rethrow
      this.logger.error('Failed to track API key usage', {
        authConfigId,
        apiKeyHash,
        error: error.message,
      });
    }
  }

  /**
   * Delete log entries for keys that have already expired.
   * Returns the number of entries cleaned up.
   */
  async cleanupExpiredApiKeys(authConfigId: string): Promise<number> {
    try {
      const expired : any = await this.repo.findAll('apiRequestLog', {
        where: {
          authConfigId,
          apiKeyExpiresAt: { lt: new Date() },
          isActive: true,
          isDeleted: false,
        }
      });

      for (const log of expired) {
        await this.repo.update('apiRequestLog', log.id, {
          isActive: false,
          isDeleted: true,
        });
      }

      this.logger.debug('Cleaned up expired API keys', { count: expired.length });
      return expired.length;
    } catch (error) {
      this.logger.error('Failed to cleanup expired API keys', {
        authConfigId,
        error: error.message,
      });
      return 0;
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // PRIVATE HELPERS
  // ─────────────────────────────────────────────────────────────────────

  /**
   * Attempt to find a currently valid API key log entry.
   *
   * Always returns `null` until encrypted key storage is implemented,
   * because we cannot recover the plaintext key from a SHA-256 hash.
   *
   * TODO: Replace hash storage with encrypted storage so the plain key
   * can be retrieved and reused within its validity window:
   *
   *   const plainApiKey = this.cryptoTransform.decryptAES(
   *     latestLog.apiKeyEncrypted,
   *     process.env.API_KEY_ENCRYPTION_SECRET,
   *   );
   */
  private async getCurrentValidApiKey(
    authConfigId: string,
  ): Promise<{ plainApiKey: string; apiKeyHash: string; hitCount: number; apiKeyGeneratedAt: Date } | null> {
    try {
      const now = new Date();
      const validSince = new Date(
        now.getTime() - this.API_KEY_VALIDITY_MINUTES * 60 * 1000,
      );

      const logs : any = await this.repo.findAll('apiRequestLog', {
       where:{
             authConfigId,
        apiKeyGeneratedAt: { gte: validSince },
        apiKeyExpiresAt: { gt: now },
        isActive: true,
        isDeleted: false,
       }
      });

      if (!logs?.length) return null;

      const latest : any = [...logs].sort(
        (a, b) => b.apiKeyGeneratedAt.getTime() - a.apiKeyGeneratedAt.getTime(),
      )[0];

      if (latest.hitCount >= this.API_KEY_MAX_HITS) {
        this.logger.debug('API key hit limit reached', {
          apiKeyHash: latest.apiKeyHash,
          hitCount: latest.hitCount,
        });
        return null;
      }

      // Cannot recover plaintext from hash — always regenerate for now
      this.logger.warn(
        'Plain API key cannot be recovered from hash — generating a new key. ' +
        'Enable encrypted key storage to allow key reuse within the validity window.',
      );
      return null;
    } catch (error) {
      this.logger.error('Failed to get current valid API key', {
        authConfigId,
        error: error.message,
      });
      return null;
    }
  }
}