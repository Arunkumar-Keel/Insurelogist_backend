// apps/orchestration-svc/src/scheduler/jobs/key-rotation.job.ts

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ScheduledJobService } from '../services/scheduled-job.service';
import { ResponseFactory } from '@app/shared';
import { HybridAuthService } from '../../auth/hybrid-encryption/services/hybrid-auth.service';

/**
 * KeyRotationJob (GENERIC - Works for ANY insurer)
 * 
 * Executes daily key rotation for insurers using hybrid encryption
 * - Works for GHI, HDFC, ICICI, or any insurer
 * - Configuration-driven (no hardcoded insurer names)
 * - Max retries with exponential backoff
 * - Sends alerts on failure
 * - Updates scheduled_jobs table with execution status
 */
@Injectable()
export class KeyRotationJob {
  private readonly logger = new Logger(KeyRotationJob.name);
  private readonly maxRetries: number = 3;
  private readonly retryBackoffMs: number = 60000; // 1 minute

  constructor(
    private readonly configService: ConfigService,
    private readonly hybridAuthService: HybridAuthService, // ← Generic service
    private readonly scheduledJobService: ScheduledJobService,
  ) {}

  /**
   * Execute key rotation for ANY insurer
   * 
   * @param authConfigId - UUID from api_authentication_configs table
   * @param jobId - Optional scheduled job ID for tracking
   */
  async execute(
    authConfigId: string,
    jobId?: string,
  ): Promise<{
    success: boolean;
    currentKeyExchanged: boolean;
    nextKeyExchanged: boolean;
    error?: string;
    retryCount?: number;
    duration?: number;
    insurerName?: string;
  }> {
    const startTime = Date.now();

    // Validate configuration
    if (!authConfigId) {
      const error = 'authConfigId is required';
      this.logger.error(error);

      return {
        success: false,
        currentKeyExchanged: false,
        nextKeyExchanged: false,
        error,
      };
    }

    // Get job record from database (if provided)
    let job: any = null;
    if (jobId) {
      job = await this.scheduledJobService.findJobById(jobId);

      if (!job) {
        this.logger.warn('Scheduled job record not found in database', { jobId });
      } else {
        // Update job status to running
        await this.scheduledJobService.updateJobStatus(job.id, {
          lastRunStatus: 'running',
          lastRunAt: new Date(),
        });
      }
    }

    // Execute with retry logic
    let retryCount = 0;
    let lastError: string = 'Unknown key rotation error';
    let insurerName: string = 'Unknown';

    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      retryCount = attempt;

      try {
        this.logger.log(
          `Executing key rotation (attempt ${attempt + 1}/${this.maxRetries})`,
          { authConfigId },
        );

        // Execute key rotation (works for any insurer)
        const result: any = await this.hybridAuthService.executeDailyKeyRotation(
          authConfigId,
        );

        // Extract insurer name from logs (for reporting)
        insurerName = result.insurerName || insurerName;

        if (result.success) {
          // Success - update job record
          const duration = Date.now() - startTime;

          if (job) {
            await this.scheduledJobService.updateJobStatus(job.id, {
              lastRunStatus: 'success',
              lastRunDurationMs: duration,
              lastErrorMessage: null,
              retryCount: 0,
              nextRunAt: this.calculateNextRun(job.scheduleExpression),
            });
          }

          this.logger.log(
            `✅ Key rotation completed successfully for ${insurerName} in ${duration}ms`,
            {
              attempt: attempt + 1,
              currentKeyExchanged: result.currentKeyExchanged,
              nextKeyExchanged: result.nextKeyExchanged,
              authConfigId,
            },
          );

          return {
            success: true,
            currentKeyExchanged: result.currentKeyExchanged,
            nextKeyExchanged: result.nextKeyExchanged,
            retryCount,
            duration,
            insurerName,
          };
        } else {
          // Rotation reported failure
          lastError = result.error || 'Key rotation failed';
          this.logger.warn(`Key rotation failed: ${lastError}`, {
            attempt: attempt + 1,
            insurerName,
          });

          // Retry if not last attempt
          if (attempt < this.maxRetries - 1) {
            const backoffMs = this.calculateBackoff(attempt);
            this.logger.log(
              `Retrying in ${backoffMs}ms (attempt ${attempt + 2}/${this.maxRetries})`,
            );
            await this.sleep(backoffMs);
            continue;
          }
        }
      } catch (error) {
        lastError = error.message;
        this.logger.error(`Key rotation attempt ${attempt + 1} failed`, {
          authConfigId,
          error: error.message,
          stack: error.stack,
        });

        // Retry if not last attempt
        if (attempt < this.maxRetries - 1) {
          const backoffMs = this.calculateBackoff(attempt);
          this.logger.log(
            `Retrying in ${backoffMs}ms (attempt ${attempt + 2}/${this.maxRetries})`,
          );
          await this.sleep(backoffMs);
          continue;
        }
      }
    }

    // All retries exhausted - mark as failed
    const duration = Date.now() - startTime;

    if (job) {
      await this.scheduledJobService.updateJobStatus(job.id, {
        lastRunStatus: 'failed',
        lastRunDurationMs: duration,
        lastErrorMessage: lastError,
        retryCount: 0, // Reset for next day
        nextRunAt: this.calculateNextRun(job.scheduleExpression),
      });

      // Send failure alert
      await this.sendFailureAlert(job, lastError, insurerName);
    }

    this.logger.error(
      `❌ Key rotation failed for ${insurerName} after ${this.maxRetries} attempts`,
      {
        error: lastError,
        duration,
        authConfigId,
      },
    );

    return {
      success: false,
      currentKeyExchanged: false,
      nextKeyExchanged: false,
      error: lastError,
      retryCount,
      duration,
      insurerName,
    };
  }

  // ────────────────────────────────────────────────────────────────────────
  // HELPERS
  // ────────────────────────────────────────────────────────────────────────

  /**
   * Calculate exponential backoff delay
   */
  private calculateBackoff(attempt: number): number {
    const baseDelay = this.retryBackoffMs;
    const maxDelay = 300000; // 5 minutes max
    const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);

    // Add jitter (±10%)
    const jitter = delay * 0.1 * (Math.random() * 2 - 1);
    return Math.floor(delay + jitter);
  }

  /**
   * Calculate next run time based on cron expression
   */
  private calculateNextRun(cronExpression: string): Date {
    const now = new Date();
    const nextRun = new Date(now);

    // Parse cron expression (assuming format: "minute hour * * *")
    const parts = cronExpression.split(' ');
    if (parts.length < 5) {
      // Invalid cron, default to tomorrow at same time
      nextRun.setDate(nextRun.getDate() + 1);
      return nextRun;
    }

    const [minute, hour] = parts;

    // Set next run to tomorrow at specified time
    nextRun.setDate(nextRun.getDate() + 1);
    nextRun.setUTCHours(parseInt(hour, 10), parseInt(minute, 10), 0, 0);

    return nextRun;
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Send failure alert
   * TODO: Implement actual notification sending (email, Slack, PagerDuty)
   */
  private async sendFailureAlert(
    job: any,
    errorMessage: string,
    insurerName: string,
  ): Promise<void> {
    const notificationChannels =
      job.jobConfig?.notificationChannels || ['email'];

    this.logger.error(`🚨 ALERT: Key rotation failed for ${insurerName}`, {
      jobId: job.id,
      jobName: job.jobName,
      insurerName,
      error: errorMessage,
      retryCount: this.maxRetries,
      lastRunAt: job.lastRunAt,
      environment: this.configService.get('NODE_ENV'),
    });

    // TODO: Implement notification sending
    // Example integrations:
    //
    // Email (SendGrid/AWS SES):
    // if (notificationChannels.includes('email')) {
    //   await this.emailService.send({
    //     to: process.env.ALERT_EMAIL,
    //     subject: `🚨 ${insurerName} Key Rotation Failed`,
    //     body: `Key rotation failed for ${insurerName}: ${errorMessage}`,
    //   });
    // }
    //
    // Slack:
    // if (notificationChannels.includes('slack')) {
    //   await this.slackService.sendMessage({
    //     channel: '#alerts',
    //     text: `🚨 ${insurerName} key rotation failed: ${errorMessage}`,
    //   });
    // }
    //
    // PagerDuty:
    // if (notificationChannels.includes('pagerduty')) {
    //   await this.pagerDutyService.createIncident({
    //     title: `${insurerName} Key Rotation Failed`,
    //     description: errorMessage,
    //   });
    // }
  }
}