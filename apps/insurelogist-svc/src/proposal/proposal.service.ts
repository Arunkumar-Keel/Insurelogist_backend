import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { CreateProposalTransactionDto, UpdateProposalTransactionStatusDto } from './dto/proposal.dto';
import type { Logger } from 'pino';

@Injectable()
export class ProposalService {
  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {}

  private mapToResponse(item: any, success = true, message = 'Success'): any {
    return {
      id: item?.id,
      entityId: item?.entityId,
      instanceKey: item?.instanceKey,
      transactionId: item?.transactionId,
      orderId: item?.orderId,
      proposalNumber: item?.proposalNumber,
      policyNumber: item?.policyNumber,
      proposalStatus: item?.proposalStatus,
      insurerCode: item?.insurerCode,
      gProductId: item?.gProductId,
      gSubProductId: item?.gSubProductId,
      variantId: item?.variantId,
      uwDecision: item?.uwDecision,
      uwRemarks: item?.uwRemarks,
      premiumAmount: item?.premiumAmount ? Number(item.premiumAmount) : 0,
      loadingAmount: item?.loadingAmount ? Number(item.loadingAmount) : 0,
      metadata: item?.metadata ? JSON.stringify(item.metadata) : null,
      createdAt: item?.createdAt ? item.createdAt.toISOString() : null,
      updatedAt: item?.updatedAt ? item.updatedAt.toISOString() : null,
      success,
      message,
    };
  }

  async createTransaction(payload: { meta?: any } & CreateProposalTransactionDto) {
    const { meta, ...dto } = payload;
    try {
      const transaction = await this.repo.create<any, any>(
        'proposalTransaction',
        {
          ...dto,
          createdBy: meta?.createdBy || 'system',
        },
      );

      return this.mapToResponse(transaction);
    } catch (error) {
      this.logger.error(
        { action: 'CREATE_PROPOSAL_TRANSACTION_ERROR', error: error.message, stack: error.stack },
        'Failed to create proposal transaction',
      );

      await this.auditHelper.log({
        entityTypeId: 'ProposalTransaction',
        actionDesc: 'CREATE',
        sourceService: 'insurelogist-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack, payload: dto },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch((err) => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }

  async getTransaction(id?: string, transactionId?: string, meta?: any) {
    try {
      const where: any = { isDeleted: false };
      if (id) {
        where.id = id;
      } else if (transactionId) {
        where.OR = [
          { transactionId },
          { instanceKey: transactionId },
          { entityId: transactionId },
          { orderId: transactionId },
          { proposalNumber: transactionId },
          { policyNumber: transactionId },
        ];
      }

      const transaction = await this.repo.findFirst<any>('proposalTransaction', where);

      if (!transaction) {
        return { success: false, message: 'Proposal transaction not found' };
      }

      return this.mapToResponse(transaction);
    } catch (error) {
      this.logger.error(
        { action: 'GET_PROPOSAL_TRANSACTION_ERROR', error: error.message },
        'Error fetching proposal transaction',
      );
      throw error;
    }
  }

  async updateStatus(id: string, dto: UpdateProposalTransactionStatusDto, meta?: any) {
    try {
      let existing = await this.repo.findFirst<any>('proposalTransaction', {
        id,
        isDeleted: false,
      });

      // Fallback search by transactionId / referenceNo / orderId if id lookup fails
      if (!existing && id) {
        existing = await this.repo.findFirst<any>('proposalTransaction', {
          isDeleted: false,
          OR: [
            { transactionId: id },
            { instanceKey: id },
            { orderId: id },
            { proposalNumber: id },
            { entityId: id },
          ],
        });
      }

      if (!existing) {
        return { success: false, message: 'Proposal transaction not found' };
      }

      const updated = await this.repo.update<any, any>(
        'proposalTransaction',
        { id: existing.id },
        {
          proposalStatus: dto.proposalStatus || existing.proposalStatus,
          policyNumber: dto.policyNumber || existing.policyNumber,
          proposalNumber: dto.proposalNumber || existing.proposalNumber,
          orderId: dto.orderId || existing.orderId,
          transactionId: dto.transactionId || existing.transactionId,
          uwDecision: dto.uwDecision || existing.uwDecision,
          uwRemarks: dto.uwRemarks || existing.uwRemarks,
          premiumAmount: dto.premiumAmount !== undefined && dto.premiumAmount !== null ? dto.premiumAmount : existing.premiumAmount,
          loadingAmount: dto.loadingAmount !== undefined && dto.loadingAmount !== null ? dto.loadingAmount : existing.loadingAmount,
          metadata: dto.metadata ? { ...existing.metadata, ...dto.metadata } : existing.metadata,
          updatedBy: meta?.createdBy || 'system_webhook',
        },
      );

      return this.mapToResponse(updated);
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_PROPOSAL_STATUS_ERROR', error: error.message },
        'Failed to update proposal status',
      );
      throw error;
    }
  }
}
