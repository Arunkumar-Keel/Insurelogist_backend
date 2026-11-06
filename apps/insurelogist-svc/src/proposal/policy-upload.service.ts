import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma-service/prisma.service';
import { lastValueFrom } from 'rxjs';

export interface PolicyUploadResult {
  success: boolean;
  status?: number;
  data?: any;
  error?: string;
}

@Injectable()
export class PolicyUploadService {
  private readonly logger = new Logger(PolicyUploadService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Hit POST api/v1/common/policy-upload/ with file_urls and token
   */
  async uploadPolicyUrls(fileUrls: string[], token?: string): Promise<PolicyUploadResult> {
    const rawBaseUrl =
      this.configService.get<string>('POLICY_UPLOAD_BASE_URL') ||
      'https://www.soucientidentitydevbk.athithishala.com';
    const baseUrl = rawBaseUrl.replace(/\/+$/, '');
    const uploadEndpoint = `${baseUrl}/api/v1/common/policy-upload/`;

    // Resolve Authorization Token: incoming user token -> fallback from env
    const resolvedToken =
      token || this.configService.get<string>('POLICY_UPLOAD_TOKEN');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    if (resolvedToken && resolvedToken.trim().length > 0) {
      headers['Authorization'] = resolvedToken.startsWith('Bearer ')
        ? resolvedToken.trim()
        : `Bearer ${resolvedToken.trim()}`;
    }

    const payload = {
      file_urls: fileUrls,
    };

    this.logger.log(`[PolicyUploadService] Calling OCR upload at ${uploadEndpoint}`, {
      fileUrlsCount: fileUrls.length,
      hasToken: Boolean(resolvedToken),
    });

    try {
      const response = await lastValueFrom(
        this.httpService.post(uploadEndpoint, payload, {
          headers,
          timeout: 30000, // 30s timeout
        }),
      );

      this.logger.log(`[PolicyUploadService] OCR upload succeeded with status ${response.status}`);

      return {
        success: true,
        status: response.status,
        data: response.data,
      };
    } catch (err: any) {
      const status = err?.response?.status || 500;
      const responseData = err?.response?.data || null;
      const errorMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Unknown error uploading policy to OCR API';

      this.logger.error(
        `[PolicyUploadService] OCR upload failed [Status: ${status}]: ${errorMessage}`,
        {
          response: responseData,
          url: uploadEndpoint,
        },
      );

      return {
        success: false,
        status,
        data: responseData,
        error: errorMessage,
      };
    }
  }

  /**
   * Resiliently update ProposalTransaction with policy upload status and full response
   * Stores data both in metadata.policyUpload (guaranteed to succeed without migration)
   * and in direct columns if available.
   */
  private async updateProposalUploadStatus(
    proposalTxId: string,
    status: 'PENDING' | 'SUCCESS' | 'FAILED',
    responseObj?: any,
    errorMsg?: string | null,
    isFailure?: boolean,
  ) {
    try {
      const current = await this.prisma.proposalTransaction.findUnique({
        where: { id: proposalTxId },
        select: { id: true, metadata: true },
      });

      if (!current) {
        return;
      }

      let metaObj: any = {};
      if (current.metadata) {
        metaObj =
          typeof current.metadata === 'string'
            ? (() => {
                try {
                  return JSON.parse(current.metadata as string);
                } catch {
                  return {};
                }
              })()
            : { ...(current.metadata as any) };
      }

      const prevRetryCount = Number(metaObj?.policyUpload?.retryCount || 0);
      const newRetryCount = isFailure ? prevRetryCount + 1 : prevRetryCount;

      metaObj.policyUpload = {
        status,
        response: responseObj !== undefined ? responseObj : (metaObj?.policyUpload?.response || null),
        error: errorMsg !== undefined ? errorMsg : (metaObj?.policyUpload?.error || null),
        retryCount: newRetryCount,
        attemptedAt: new Date().toISOString(),
      };

      // Try updating direct fields + metadata first
      try {
        await (this.prisma.proposalTransaction as any).update({
          where: { id: proposalTxId },
          data: {
            metadata: metaObj,
            policyUploadStatus: status,
            policyUploadResponse: responseObj || null,
            policyUploadError: errorMsg || null,
            ...(isFailure ? { policyUploadRetryCount: { increment: 1 } } : {}),
            policyUploadAttemptedAt: new Date(),
          },
        });
      } catch {
        // Fallback: update ONLY metadata (always valid in Prisma)
        await this.prisma.proposalTransaction.update({
          where: { id: proposalTxId },
          data: {
            metadata: metaObj,
          },
        });
      }
    } catch (err: any) {
      this.logger.warn(
        `[PolicyUploadService] Failed to persist policy upload status for ${proposalTxId}: ${err.message}`,
      );
    }
  }

  /**
   * Process upload for a specific ProposalTransaction record and persist full response/error
   */
  async triggerPolicyUpload(
    proposalTxId: string,
    policyUrl: string,
    token?: string,
  ): Promise<PolicyUploadResult> {
    if (!proposalTxId || !policyUrl || typeof policyUrl !== 'string' || !policyUrl.startsWith('http')) {
      this.logger.warn(
        `[PolicyUploadService] Invalid proposalTxId or policyUrl provided: txId=${proposalTxId}, url=${policyUrl}`,
      );
      return {
        success: false,
        error: 'Invalid proposalTxId or policyUrl',
      };
    }

    // Set status to PENDING before sending
    await this.updateProposalUploadStatus(proposalTxId, 'PENDING');

    const result = await this.uploadPolicyUrls([policyUrl], token);

    if (result.success) {
      await this.updateProposalUploadStatus(
        proposalTxId,
        'SUCCESS',
        result.data || { status: result.status, message: 'Upload succeeded' },
        null,
        false,
      );
    } else {
      await this.updateProposalUploadStatus(
        proposalTxId,
        'FAILED',
        result.data || { status: result.status, error: result.error },
        result.error || 'Failed to upload policy document to OCR endpoint',
        true,
      );
    }

    return result;
  }
}
