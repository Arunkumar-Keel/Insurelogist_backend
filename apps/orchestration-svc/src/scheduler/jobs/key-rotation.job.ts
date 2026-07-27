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
   * Execute key rotation (Generic)
   */
  async execute(
    authConfigId: string,
    jobId?: string,
    type: 'current' | 'next' | 'full' = 'full',
  ): Promise<any> {
    const startTime = Date.now();

    if (!authConfigId) return { success: false, error: 'authConfigId is required' };

    let job: any = null;
    if (jobId) {
      job = await this.scheduledJobService.findJobById(jobId);
      if (job) {
        await this.scheduledJobService.updateJobStatus(job.id, {
          lastRunStatus: 'running',
          lastRunAt: new Date(),
        });
      }
    }

    let retryCount = 0;
    let lastError: string = 'Unknown error';
    let insurerName: string = 'Unknown';
    const maxRetries = job ? (job.maxRetries ?? 2) : 1;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      retryCount = attempt;

      try {
        this.logger.log(
          `Executing ${type} key rotation (attempt ${attempt + 1}/${maxRetries})`,
          { authConfigId, type },
        );

        let result: any;
        if (type === 'current') {
          result = await this.hybridAuthService.executeCurrentKeyExchange(authConfigId);
        } else if (type === 'next') {
          result = await this.hybridAuthService.executeNextKeyExchange(authConfigId);
          if (result.success) {
            await this.hybridAuthService.finalizeKeyRotation(authConfigId);
          }
        } else {
          result = await this.hybridAuthService.executeDailyKeyRotation(authConfigId);
        }

        insurerName = result.insurerName || insurerName;

        if (result.success) {
          const duration = Date.now() - startTime;
          if (job) {
            await this.scheduledJobService.updateJobStatus(job.id, {
              lastRunStatus: 'success',
              lastRunDurationMs: duration,
              lastErrorMessage: null,
              retryCount: 0,
              nextRunAt: this.scheduledJobService.calculateNextRun(job.scheduleExpression),
            });
          }

          this.logger.log(
            `✅ ${type} key rotation completed for ${insurerName} in ${duration}ms`,
          );

          return { success: true, insurerName, duration };
        } else {
          lastError = result.error || 'Failed';
          if (attempt < maxRetries - 1) {
            await this.sleep(this.calculateBackoff(attempt));
            continue;
          }
        }
      } catch (error) {
        lastError = error.message;
        if (attempt < maxRetries - 1) {
          await this.sleep(this.calculateBackoff(attempt));
          continue;
        }
      }
    }

    // Failure
    const duration = Date.now() - startTime;
    if (job) {
      await this.scheduledJobService.updateJobStatus(job.id, {
        lastRunStatus: 'failed',
        lastRunDurationMs: duration,
        lastErrorMessage: lastError,
        nextRunAt: this.scheduledJobService.calculateNextRun(job.scheduleExpression),
      });
      await this.sendFailureAlert(job, lastError, insurerName, maxRetries);
    }

    return { success: false, error: lastError, insurerName };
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
    maxRetries: number,
  ): Promise<void> {
    const notificationChannels =
      job.jobConfig?.notificationChannels || ['email'];

    this.logger.error(`🚨 ALERT: Key rotation failed for ${insurerName}`, {
      jobId: job.id,
      jobName: job.jobName,
      insurerName,
      error: errorMessage,
      retryCount: maxRetries,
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