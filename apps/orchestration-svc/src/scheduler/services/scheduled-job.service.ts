// apps/orchestration-svc/src/scheduler/services/scheduled-job.service.ts

import { Injectable, Logger } from "@nestjs/common";
import { ResponseFactory } from "@app/shared";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";

/**
 * ScheduledJobService
 *
 * Manages scheduled_jobs table
 * - Create/update job records
 * - Track job execution status
 * - Handle retry logic
 *
 * Uses your RepositoryService (Prisma) pattern
 */
@Injectable()
export class ScheduledJobService {
  private readonly logger = new Logger(ScheduledJobService.name);

  constructor(private readonly repo: RepositoryService) {}

  /**
   * Create or update a scheduled job
   */
  async createOrUpdateJob(params: {
    jobName: string;
    jobType: string;
    scheduleExpression: string;
    targetAuthConfigId?: string;
    targetApiRegistryId?: string;
    jobConfig?: Record<string, any>;
    maxRetries?: number;
  }): Promise<any> {
    try {
      // Check if job already exists
      const existing: any = await this.repo.findFirst("scheduledJob", {
        jobName: params.jobName,
        jobType: params.jobType,
        isDeleted: false,
      });

      if (existing) {
        const updateData: any = {
          scheduleExpression: params.scheduleExpression,
          targetAuthConfigId: params.targetAuthConfigId,
          targetApiRegistryId: params.targetApiRegistryId,
          jobConfig: params.jobConfig,
          maxRetries: params.maxRetries || 3,
        };

        // Only update nextRunAt if the schedule expression changed
        if (existing.scheduleExpression !== params.scheduleExpression) {
          updateData.nextRunAt = this.calculateNextRun(
            params.scheduleExpression,
          );
        }

        // Update existing job
        return await this.repo.update(
          "scheduledJob",
          { id: existing.id },
          updateData,
        );
      } else {
        // Create new job
        return await this.repo.create("scheduledJob", {
          jobName: params.jobName,
          jobType: params.jobType,
          scheduleExpression: params.scheduleExpression,
          targetAuthConfigId: params.targetAuthConfigId,
          targetApiRegistryId: params.targetApiRegistryId,
          jobConfig: params.jobConfig || {},
          maxRetries: params.maxRetries || 3,
          retryCount: 0,
          retryBackoffMs: 60000, // 1 minute default
          nextRunAt: this.calculateNextRun(params.scheduleExpression),
          isActive: true,
          isDeleted: false,
        });
      }
    } catch (error) {
      this.logger.error("Failed to create/update scheduled job", {
        jobName: params.jobName,
        error: error.message,
      });

      throw ResponseFactory.internalError(
        `Failed to manage scheduled job: ${error.message}`,
      );
    }
  }

  /**
   * Find job by ID
   */
  async findJobById(jobId: string): Promise<any> {
    try {
      return await this.repo.findUnique("scheduledJob", {
        where: { id: jobId },
      });
    } catch (error) {
      this.logger.error("Failed to find scheduled job", {
        jobId,
        error: error.message,
      });
      return null;
    }
  }

  /**
   * Find job by type
   */
  async findJobByType(jobType: string): Promise<any> {
    try {
      return await this.repo.findFirst("scheduledJob", {
        jobType,
        isActive: true,
        isDeleted: false,
      });
    } catch (error) {
      this.logger.error("Failed to find scheduled job", {
        jobType,
        error: error.message,
      });
      return null;
    }
  }

  /**
   * Find job by name
   */
  async findJobByName(jobName: string): Promise<any> {
    try {
      return await this.repo.findFirst("scheduledJob", {
        jobName,
        isActive: true,
        isDeleted: false,
      });
    } catch (error) {
      this.logger.error("Failed to find scheduled job", {
        jobName,
        error: error.message,
      });
      return null;
    }
  }

  /**
   * Update job execution status
   */
  async updateJobStatus(
    jobId: string,
    status: {
      lastRunStatus?: "success" | "failed" | "running" | "skipped";
      lastRunAt?: Date;
      lastRunDurationMs?: number;
      lastErrorMessage?: string | null;
      retryCount?: number;
      nextRunAt?: Date;
    },
  ): Promise<void> {
    try {
      await this.repo.update("scheduledJob", { id: jobId }, status);

      this.logger.debug("Job status updated", {
        jobId,
        status: status.lastRunStatus,
      });
    } catch (error) {
      this.logger.error("Failed to update job status", {
        jobId,
        error: error.message,
      });
      // Don't throw - status update failure shouldn't break job execution
    }
  }

  /**
   * Get all active scheduled jobs
   */
  async getActiveJobs(): Promise<any[]> {
    try {
      return await this.repo.findAll("scheduledJob", {
        where: {
          isActive: true,
          isDeleted: false,
        },
      });
    } catch (error) {
      this.logger.error("Failed to get active jobs", {
        error: error.message,
      });
      return [];
    }
  }

  /**
   * Get jobs due for execution
   */
  async getJobsDueForExecution(): Promise<any[]> {
    try {
      const now = new Date();

      return await this.repo.findAll("scheduledJob", {
        where: {
          isActive: true,
          isDeleted: false,
          nextRunAt: { lte: now },
        },
      });
    } catch (error) {
      this.logger.error("Failed to get jobs due for execution", {
        error: error.message,
      });
      return [];
    }
  }

  /**
   * Get job execution history
   */
  async getJobHistory(
    jobId: string,
    limit: number = 10,
  ): Promise<{
    jobName: string;
    executions: Array<{
      status: string;
      runAt: Date;
      duration: number;
      error?: string;
    }>;
  }> {
    try {
      const job: any = await this.repo.findUnique("scheduledJob", {
        where: { id: jobId },
      });

      if (!job) {
        throw ResponseFactory.notFound(`Scheduled job not found: ${jobId}`);
      }

      // Get recent execution logs
      // Note: You may want to create a separate table for execution history
      // For now, we just return the last execution details
      return {
        jobName: job.jobName,
        executions: [
          {
            status: job.lastRunStatus,
            runAt: job.lastRunAt,
            duration: job.lastRunDurationMs,
            error: job.lastErrorMessage,
          },
        ].filter((e) => e.runAt), // Filter out if no run yet
      };
    } catch (error) {
      if (error.name === "RpcException") {
        throw error;
      }

      this.logger.error("Failed to get job history", {
        jobId,
        error: error.message,
      });

      throw ResponseFactory.internalError(
        `Failed to get job history: ${error.message}`,
      );
    }
  }

  /**
   * Disable a scheduled job
   */
  async disableJob(jobId: string): Promise<void> {
    try {
      await this.repo.update(
        "scheduledJob",
        { id: jobId },
        {
          isActive: false,
        },
      );

      this.logger.log("Job disabled", { jobId });
    } catch (error) {
      this.logger.error("Failed to disable job", {
        jobId,
        error: error.message,
      });

      throw ResponseFactory.internalError(
        `Failed to disable job: ${error.message}`,
      );
    }
  }

  /**
   * Enable a scheduled job
   */
  async enableJob(jobId: string): Promise<void> {
    try {
      await this.repo.update(
        "scheduledJob",
        { id: jobId },
        {
          isActive: true,
        },
      );

      this.logger.log("Job enabled", { jobId });
    } catch (error) {
      this.logger.error("Failed to enable job", {
        jobId,
        error: error.message,
      });

      throw ResponseFactory.internalError(
        `Failed to enable job: ${error.message}`,
      );
    }
  }

  /**
   * Delete a scheduled job (soft delete)
   */
  async deleteJob(jobId: string): Promise<void> {
    try {
      await this.repo.update(
        "scheduledJob",
        { id: jobId },
        {
          isActive: false,
          isDeleted: true,
          deletedAt: new Date(),
        },
      );

      this.logger.log("Job deleted", { jobId });
    } catch (error) {
      this.logger.error("Failed to delete job", {
        jobId,
        error: error.message,
      });

      throw ResponseFactory.internalError(
        `Failed to delete job: ${error.message}`,
      );
    }
  }

  // ────────────────────────────────────────────────────────────────────────
  // HELPERS
  // ────────────────────────────────────────────────────────────────────────

  /**
   * Calculate next run time from cron expression
   * Simple implementation for daily jobs
   */
  public calculateNextRun(cronExpression: string): Date {
    const now = new Date();
    // Parse cron expression (assuming format: "minute hour * * *")
    const parts = cronExpression.split(" ");
    if (parts.length < 5) {
      // Invalid cron, default to tomorrow at same time
      const nextRun = new Date(now);
      nextRun.setDate(nextRun.getDate() + 1);
      return nextRun;
    }

    const [minute, hour] = parts;
    const hourNum = parseInt(hour, 10);
    const minuteNum = parseInt(minute, 10);

    // 1. Convert current UTC to IST by adding 5.5 hours
    const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
    const nowIST = new Date(now.getTime() + istOffsetMs);
    
    // 2. Construct the target IST time for *today* 
    const targetIST = new Date(nowIST);
    targetIST.setUTCHours(hourNum, minuteNum, 0, 0);
    
    // 3. Convert target IST back to UTC
    let nextRun = new Date(targetIST.getTime() - istOffsetMs);
    
    // 4. If that time has already passed today, schedule for tomorrow
    if (nextRun.getTime() <= now.getTime()) {
      nextRun = new Date(nextRun.getTime() + 24 * 60 * 60 * 1000);
    }
    
    return nextRun;
  }
}
