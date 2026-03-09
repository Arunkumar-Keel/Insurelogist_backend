// apps/orchestration-svc/src/scheduler/scheduler.service.ts

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { KeyRotationJob } from './jobs/key-rotation.job';
import { ScheduledJobService } from './services/scheduled-job.service';

/**
 * SchedulerService (GENERIC - Works for ALL insurers)
 * 
 * Central scheduler for all orchestration jobs
 * - Loads job configurations from database
 * - Schedules key rotations for ALL insurers (GHI, HDFC, ICICI, etc.)
 * - No hardcoded insurer names or times
 * - Checks database every minute for due jobs
 */
@Injectable()
export class SchedulerService implements OnModuleInit {
  private readonly logger = new Logger(SchedulerService.name);
  private readonly isProduction: boolean;

  constructor(
    private readonly configService: ConfigService,
    private readonly keyRotationJob: KeyRotationJob,
    private readonly scheduledJobService: ScheduledJobService,
  ) {
    this.isProduction = this.configService.get('NODE_ENV') === 'production';
  }

  async onModuleInit() {
    this.logger.log('═══════════════════════════════════════════════════════');
    this.logger.log('Scheduler initialized', {
      environment: this.isProduction ? 'production' : 'uat',
    });
    this.logger.log('═══════════════════════════════════════════════════════');
     console.log('triggering manually');
     
    // Initialize scheduled jobs in database
    await this.initializeScheduledJobs();
       await this.triggerKeyRotationManually(
      '7f3a9d2e-4c81-4a6e-9b72-2e3f8c9d1a54' // put valid UUID here
    );
  }

  // ────────────────────────────────────────────────────────────────────────
  // GENERIC CRON - Checks database for due jobs every minute
  // ────────────────────────────────────────────────────────────────────────

  /**
   * Check for due jobs every minute
   * 
   * This replaces hardcoded cron jobs for each insurer
   * Jobs are stored in database with their own schedule expressions
   */
  @Cron('* * * * *', {
    name: 'check-scheduled-jobs',
    timeZone: 'UTC',
  })
  async checkScheduledJobs() {
    try {
      // Get all jobs that are due for execution
      const dueJobs = await this.scheduledJobService.getJobsDueForExecution();

      if (dueJobs.length === 0) {
        this.logger.debug('No jobs due for execution');
        return;
      }

      this.logger.log(`Found ${dueJobs.length} job(s) due for execution`);

      // Execute each due job
      for (const job of dueJobs) {
        await this.executeScheduledJob(job);
      }
    } catch (error) {
      this.logger.error('Error checking scheduled jobs', {
        error: error.message,
        stack: error.stack,
      });
    }
  }

  /**
   * Execute a scheduled job based on its type
   */
  private async executeScheduledJob(job: any): Promise<void> {
    try {
      this.logger.log(`Executing scheduled job: ${job.jobName}`, {
        jobId: job.id,
        jobType: job.jobType,
        targetAuthConfigId: job.targetAuthConfigId,
      });

      switch (job.jobType) {
        case 'key_rotation':
          // Execute key rotation for any insurer
          await this.keyRotationJob.execute(
            job.targetAuthConfigId,
            job.id,
          );
          break;

        // Future job types can be added here:
        // case 'policy_sync':
        //   await this.policySyncJob.execute(job.targetApiRegistryId, job.id);
        //   break;
        //
        // case 'daily_report':
        //   await this.reportJob.execute(job.jobConfig, job.id);
        //   break;

        default:
          this.logger.warn(`Unknown job type: ${job.jobType}`, {
            jobId: job.id,
          });
      }
    } catch (error) {
      this.logger.error(`Failed to execute scheduled job: ${job.jobName}`, {
        jobId: job.id,
        error: error.message,
        stack: error.stack,
      });

      // Update job status to failed
      await this.scheduledJobService.updateJobStatus(job.id, {
        lastRunStatus: 'failed',
        lastErrorMessage: error.message,
        nextRunAt: this.calculateNextRun(job.scheduleExpression),
      });
    }
  }

  // ────────────────────────────────────────────────────────────────────────
  // JOB INITIALIZATION - Loads from database/config
  // ────────────────────────────────────────────────────────────────────────

  /**
   * Initialize scheduled jobs in database
   * 
   * This can be called on startup or via admin API
   * Jobs can be added/removed without code changes
   */
  private async initializeScheduledJobs() {
    try {
      // Initialize from environment variable (backward compatibility)
      const ghiAuthConfigId = this.configService.get('GHI_AUTH_CONFIG_ID');

      if (ghiAuthConfigId) {
        this.logger.log('Initializing GHI key rotation job from environment');
        
        await this.scheduledJobService.createOrUpdateJob({
          jobName: 'GHI Daily Key Rotation',
          jobType: 'key_rotation',
          scheduleExpression: this.isProduction ? '5 0 * * *' : '5 5 * * *',
          targetAuthConfigId: ghiAuthConfigId,
          jobConfig: {
            insurerName: 'GHI',
            timezone: 'UTC',
            notifyOnFailure: true,
            notificationChannels: ['email', 'slack'],
          },
          maxRetries: 3,
        });

        this.logger.log('GHI key rotation job initialized');
      }

      // TODO: Load additional jobs from database
      // This allows adding new insurers without code changes:
      //
      // const allAuthConfigs = await this.grpcValidation.execute(
      //   'api_engine',
      //   'ListApiAuthenticationConfigs',
      //   { isActive: true },
      // );
      //
      // for (const authConfig of allAuthConfigs.items) {
      //   if (authConfig.keyRotationConfig?.scheduleExpression) {
      //     await this.scheduledJobService.createOrUpdateJob({
      //       jobName: `${authConfig.insurerName} Key Rotation`,
      //       jobType: 'key_rotation',
      //       scheduleExpression: authConfig.keyRotationConfig.scheduleExpression,
      //       targetAuthConfigId: authConfig.id,
      //       jobConfig: {
      //         insurerName: authConfig.insurerName,
      //         ...authConfig.keyRotationConfig,
      //       },
      //       maxRetries: authConfig.keyRotationConfig.maxRetries || 3,
      //     });
      //   }
      // }

      this.logger.log('Scheduled jobs initialization complete');
    } catch (error) {
      this.logger.error('Failed to initialize scheduled jobs', {
        error: error.message,
        stack: error.stack,
      });
    }
  }

  // ────────────────────────────────────────────────────────────────────────
  // MANUAL TRIGGER (for testing/admin)
  // ────────────────────────────────────────────────────────────────────────

  /**
   * Manually trigger key rotation for ANY insurer
   * 
   * @param authConfigId - UUID from api_authentication_configs table
   */
  async triggerKeyRotationManually(
    authConfigId: string,
  ): Promise<{
    success: boolean;
    message: string;
    result?: any;
  }> {
    this.logger.log('🔧 Manual key rotation triggered', { authConfigId });

    try {
      const result = await this.keyRotationJob.execute(authConfigId);

      return {
        success: result.success,
        message: result.success
          ? `Key rotation completed successfully for ${result.insurerName}`
          : `Key rotation failed for ${result.insurerName}: ${result.error}`,
        result,
      };
    } catch (error) {
      this.logger.error('Manual key rotation failed', {
        authConfigId,
        error: error.message,
        stack: error.stack,
      });

      return {
        success: false,
        message: `Failed to trigger key rotation: ${error.message}`,
      };
    }
  }

  /**
   * Get scheduler health status
   */
  async getHealthStatus(): Promise<{
    schedulerRunning: boolean;
    activeJobs: number;
    nextRun?: Date;
    jobsSummary: Array<{
      jobName: string;
      lastStatus: string;
      nextRun: Date;
    }>;
  }> {
    try {
      const activeJobs = await this.scheduledJobService.getActiveJobs();

      const jobsSummary = activeJobs.map((job) => ({
        jobName: job.jobName,
        lastStatus: job.lastRunStatus || 'never-run',
        nextRun: job.nextRunAt,
      }));

      // Find next run time
      const nextRun = activeJobs
        .map((job) => job.nextRunAt)
        .filter(Boolean)
        .sort((a, b) => a.getTime() - b.getTime())[0];

      return {
        schedulerRunning: true,
        activeJobs: activeJobs.length,
        nextRun,
        jobsSummary,
      };
    } catch (error) {
      this.logger.error('Failed to get scheduler health status', {
        error: error.message,
      });

      return {
        schedulerRunning: false,
        activeJobs: 0,
        jobsSummary: [],
      };
    }
  }

  // ────────────────────────────────────────────────────────────────────────
  // HELPERS
  // ────────────────────────────────────────────────────────────────────────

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
}