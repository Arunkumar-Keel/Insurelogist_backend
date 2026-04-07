import { Injectable, Logger } from '@nestjs/common';
import { HybridAuthService } from '../../auth/hybrid-encryption/services/hybrid-auth.service';
import { ScheduledJobService } from '../services/scheduled-job.service';

/**
 * SessionKeyCleanupJob
 * 
 * Scheduled job to prune old API session keys from the database.
 * Prevents the api_session_keys table from growing indefinitely.
 */
@Injectable()
export class SessionKeyCleanupJob {
  private readonly logger = new Logger(SessionKeyCleanupJob.name);

  constructor(
    private readonly hybridAuthService: HybridAuthService,
    private readonly scheduledJobService: ScheduledJobService,
  ) {}

  /**
   * Execute the cleanup job
   * 
   * @param jobId - ID from the scheduled_jobs table (for status tracking)
   * @param retentionHours - Keys older than this will be deleted (default: 24h)
   */
  async execute(jobId: string, retentionHours: number = 24): Promise<void> {
    const startTime = Date.now();
    this.logger.log(`Starting session key cleanup (retention: ${retentionHours}h)...`);

    // Fetch job details to get schedule expression
    const job = await this.scheduledJobService.findJobById(jobId);

    try {
      // 1. Mark job as running
      await this.scheduledJobService.updateJobStatus(jobId, {
        lastRunStatus: 'running',
        lastRunAt: new Date(),
      });

      // 2. Perform the cleanup
      const deletedCount = await this.hybridAuthService.cleanupOldSessionKeys(retentionHours);

      // 3. Mark job as successful
      await this.scheduledJobService.updateJobStatus(jobId, {
        lastRunStatus: 'success',
        lastRunDurationMs: Date.now() - startTime,
        lastErrorMessage: `Pruned ${deletedCount} session keys.`,
        nextRunAt: job ? this.scheduledJobService.calculateNextRun(job.scheduleExpression) : undefined,
      });

      this.logger.log(`✅ Session key cleanup completed successfully. Removed ${deletedCount} keys.`);
    } catch (error) {
      this.logger.error(`❌ Session key cleanup failed`, { error: error.message });
      
      // Update job status to failed
      await this.scheduledJobService.updateJobStatus(jobId, {
        lastRunStatus: 'failed',
        lastErrorMessage: error.message,
        nextRunAt: job ? this.scheduledJobService.calculateNextRun(job.scheduleExpression) : undefined,
      });

      throw error;
    }
  }
}
