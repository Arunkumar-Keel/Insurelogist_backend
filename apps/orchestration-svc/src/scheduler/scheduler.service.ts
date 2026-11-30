// apps/orchestration-svc/src/scheduler/scheduler.service.ts

import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { ConfigService } from "@nestjs/config";
import { KeyRotationJob } from "./jobs/key-rotation.job";
import { SessionKeyCleanupJob } from "./jobs/session-key-cleanup.job";
import { PaymentReconciliationJob } from "./jobs/payment-reconciliation.job";
import { ScheduledJobService } from "./services/scheduled-job.service";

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
    private readonly sessionKeyCleanupJob: SessionKeyCleanupJob,
    private readonly paymentReconciliationJob: PaymentReconciliationJob,
    private readonly scheduledJobService: ScheduledJobService,
  ) {
    this.isProduction = this.configService.get("NODE_ENV") === "production";
  }

  async onModuleInit() {
    //  await this.triggerKeyRotationManually('7f3a9d2e-4c81-4a6e-9b72-2e3f8c9d1a54'); // Example authConfigId for testing
    await this.initializeScheduledJobs();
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
  @Cron("* * * * *", {
    name: "check-scheduled-jobs",
    timeZone: "Asia/Kolkata",
  })
  async checkScheduledJobs() {
    try {
      // Get all jobs that are due for execution
      const dueJobs = await this.scheduledJobService.getJobsDueForExecution();

      if (dueJobs.length === 0) {
        this.logger.debug("No jobs due for execution");
        return;
      }

      this.logger.log(`Found ${dueJobs.length} job(s) due for execution`);

      // Execute each due job
      for (const job of dueJobs) {
        await this.executeScheduledJob(job);
      }
    } catch (error) {
      this.logger.error("Error checking scheduled jobs", {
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
        case "key_rotation":
        case "current_key_exchange":
        case "next_key_exchange": {
          let type: "current" | "next" | "full" = "full";
          if (job.jobType === "current_key_exchange") type = "current";
          else if (job.jobType === "next_key_exchange") type = "next";

          await this.keyRotationJob.execute(
            job.targetAuthConfigId,
            job.id,
            type,
          );
          break;
        }

        case "session_key_cleanup": {
          const retentionHours = job.jobConfig?.retentionHours || 24;
          await this.sessionKeyCleanupJob.execute(job.id, retentionHours);
          break;
        }

        case "payment_reconciliation": {
          await this.paymentReconciliationJob.execute(job.id, job.jobConfig);
          break;
        }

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
        lastRunStatus: "failed",
        lastErrorMessage: error.message,
        nextRunAt: this.scheduledJobService.calculateNextRun(
          job.scheduleExpression,
        ),
      });
    }
  }

  // ────────────────────────────────────────────────────────────────────────
  // JOB INITIALIZATION - Loads from database/config
  // ────────────────────────────────────────────────────────────────────────

  /**
   * Initialize scheduled jobs in database
   */
  private async initializeScheduledJobs() {
    try {
      const ghiAuthConfigId = this.configService.get("GHI_AUTH_CONFIG_ID");

      if (ghiAuthConfigId) {
        this.logger.log("Initializing GHI key rotation jobs from environment");

        // Deactivate the old single key rotation job if it exists to prevent conflicts
        const oldJob = await this.scheduledJobService.findJobByName(
          "GHI Daily Key Rotation",
        );
        if (oldJob && oldJob.isActive) {
          this.logger.log(
            "Deactivating old single GHI Daily Key Rotation job to avoid conflict with split jobs",
          );
          await this.scheduledJobService.disableJob(oldJob.id);
        }

        // 1. Current Key Exchange (12:05 AM IST Prod / 05:05 AM IST Non-Prod)
        await this.scheduledJobService.createOrUpdateJob({
          jobName: "GHI Current Key Exchange",
          jobType: "current_key_exchange",
          scheduleExpression: this.isProduction ? "5 0 * * *" : "5 5 * * *",
          targetAuthConfigId: ghiAuthConfigId,
          jobConfig: { insurerName: "GHI", timezone: "Asia/Kolkata" },
          maxRetries: 0,
        });

        // 2. Next Key Exchange (12:08 AM IST Prod / 06:05 AM IST Non-Prod)
        // Running next key exchange 3 mins later in prod (12:08 AM IST)
        await this.scheduledJobService.createOrUpdateJob({
          jobName: "GHI Next Key Exchange",
          jobType: "next_key_exchange",
          scheduleExpression: this.isProduction ? "8 0 * * *" : "5 6 * * *",
          targetAuthConfigId: ghiAuthConfigId,
          jobConfig: { insurerName: "GHI", timezone: "Asia/Kolkata" },
          maxRetries: 0,
        });

        this.logger.log("GHI key rotation jobs initialized");
      }

      // 3. Session Key Cleanup (Midnight Daily)
      await this.scheduledJobService.createOrUpdateJob({
        jobName: "Database Session Key Cleanup",
        jobType: "session_key_cleanup",
        scheduleExpression: "0 0 * * *", // Daily at 00:00 (Midnight)
        jobConfig: { retentionHours: 24 },
        maxRetries: 1,
      });

      this.logger.log("Scheduled jobs initialization complete");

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

      this.logger.log("Scheduled jobs initialization complete");
    } catch (error) {
      this.logger.error("Failed to initialize scheduled jobs", {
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
  async triggerKeyRotationManually(authConfigId: string): Promise<{
    success: boolean;
    message: string;
    result?: any;
  }> {
    this.logger.log("🔧 Manual key rotation triggered", { authConfigId });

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
      this.logger.error("Manual key rotation failed", {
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
        lastStatus: job.lastRunStatus || "never-run",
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
      this.logger.error("Failed to get scheduler health status", {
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
}
