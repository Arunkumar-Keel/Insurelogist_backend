import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma-service/prisma.service';
import { PolicyUploadService } from './policy-upload.service';

@Injectable()
export class PolicyUploadProcessor {
  private readonly logger = new Logger(PolicyUploadProcessor.name);
  private isProcessing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly policyUploadService: PolicyUploadService,
  ) {}

  /**
   * Cron job running every 5 minutes to retry failed policy uploads
   */
  @Cron('*/5 * * * *')
  async handleFailedPolicyUploads() {
    if (this.isProcessing) {
      this.logger.debug('[PolicyUploadProcessor] Previous cron execution still running, skipping this tick');
      return;
    }

    this.isProcessing = true;

    try {
      let failedRecords: any[] = [];

      // 1. Query failed records using PostgreSQL JSON operators on metadata
      try {
        failedRecords = await this.prisma.$queryRawUnsafe<any[]>(`
          SELECT id,
                 proposal_number AS "proposalNumber",
                 policy_number AS "policyNumber",
                 policy_document_url AS "policyDocumentUrl",
                 metadata
          FROM proposal_transactions
          WHERE is_deleted = false
            AND policy_document_url IS NOT NULL
            AND metadata->'policyUpload'->>'status' = 'FAILED'
            AND COALESCE((metadata->'policyUpload'->>'retryCount')::int, 0) < 5
          ORDER BY (metadata->'policyUpload'->>'attemptedAt') ASC NULLS FIRST
          LIMIT 20;
        `);
      } catch (rawError: any) {
        this.logger.debug(`[PolicyUploadProcessor] Raw SQL query error: ${rawError.message}`);
      }

      // 2. Fallback to direct column query if database columns were migrated
      if (!failedRecords || !failedRecords.length) {
        try {
          const directRecords = await (this.prisma.proposalTransaction as any).findMany({
            where: {
              policyUploadStatus: 'FAILED',
              policyUploadRetryCount: { lt: 5 },
              isDeleted: false,
              policyDocumentUrl: {
                not: null,
              },
            },
            select: {
              id: true,
              proposalNumber: true,
              policyNumber: true,
              policyDocumentUrl: true,
              policyUploadRetryCount: true,
              metadata: true,
            },
            orderBy: {
              policyUploadAttemptedAt: 'asc',
            },
            take: 20,
          });

          if (directRecords && directRecords.length > 0) {
            failedRecords = directRecords;
          }
        } catch {
          // Direct columns not yet registered in Prisma runtime, ignore
        }
      }

      if (!failedRecords || !failedRecords.length) {
        return;
      }

      this.logger.log(
        `[PolicyUploadProcessor] Found ${failedRecords.length} failed policy upload(s) to retry`,
      );

      for (const item of failedRecords) {
        if (
          !item.policyDocumentUrl ||
          item.policyDocumentUrl === '[object Object]' ||
          !item.policyDocumentUrl.startsWith('http')
        ) {
          continue;
        }

        let savedToken: string | undefined = undefined;
        let metaObj: any = null;
        if (item.metadata) {
          try {
            metaObj =
              typeof item.metadata === 'string'
                ? JSON.parse(item.metadata)
                : item.metadata;
            savedToken =
              metaObj?.authToken ||
              metaObj?.token ||
              metaObj?.authorization;
          } catch {
            // ignore
          }
        }

        const currentRetryCount =
          metaObj?.policyUpload?.retryCount ??
          item.policyUploadRetryCount ??
          0;
        const nextAttempt = Number(currentRetryCount) + 1;
        this.logger.log(
          `[PolicyUploadProcessor] Retrying upload for ProposalTransaction ${item.id} (Proposal: ${item.proposalNumber}, Attempt: ${nextAttempt}/5, hasSavedToken: ${Boolean(savedToken)})`,
        );

        try {
          const result = await this.policyUploadService.triggerPolicyUpload(
            item.id,
            item.policyDocumentUrl,
            savedToken,
          );

          if (result.success) {
            this.logger.log(
              `[PolicyUploadProcessor] Successfully retried and uploaded ProposalTransaction ${item.id}`,
            );
          } else {
            this.logger.warn(
              `[PolicyUploadProcessor] Retry failed for ProposalTransaction ${item.id}: ${result.error}`,
            );
          }
        } catch (itemError: any) {
          this.logger.error(
            `[PolicyUploadProcessor] Unexpected error retrying ${item.id}: ${itemError.message}`,
          );
        }
      }
    } catch (error: any) {
      this.logger.error(
        `[PolicyUploadProcessor] Error running policy upload retry cron: ${error.message}`,
        { stack: error.stack },
      );
    } finally {
      this.isProcessing = false;
    }
  }
}
