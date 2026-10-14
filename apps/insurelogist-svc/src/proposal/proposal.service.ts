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
      policyDocumentUrl: item?.policyDocumentUrl,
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
          gProductId: dto.gProductId || (dto as any).g_product_id,
          gSubProductId: dto.gSubProductId || (dto as any).g_sub_product,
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

      const transaction = await this.repo.getModel('proposalTransaction').findFirst({
        where,
        orderBy: { createdAt: 'desc' },
      });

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
      let existing = await this.repo.getModel('proposalTransaction').findFirst({
        where: { id, isDeleted: false },
        orderBy: { createdAt: 'desc' },
      });

      // Fallback search by transactionId / referenceNo / orderId if id lookup fails
      if (!existing && id) {
        existing = await this.repo.getModel('proposalTransaction').findFirst({
          where: {
            isDeleted: false,
            OR: [
              { transactionId: id },
              { instanceKey: id },
              { orderId: id },
              { proposalNumber: id },
              { policyNumber: id },
              { entityId: id },
            ],
          },
          orderBy: { createdAt: 'desc' },
        });
      }

      if (!existing) {
        return { success: false, message: 'Proposal transaction not found' };
      }

      let existingMetadata: any = {};
      if (existing.metadata) {
        if (typeof existing.metadata === 'string') {
          try {
            existingMetadata = JSON.parse(existing.metadata);
          } catch {
            existingMetadata = { raw: existing.metadata };
          }
        } else if (typeof existing.metadata === 'object') {
          existingMetadata = existing.metadata;
        }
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
          policyDocumentUrl: dto.policyDocumentUrl !== undefined ? dto.policyDocumentUrl : existing.policyDocumentUrl,
          uwDecision: dto.uwDecision || existing.uwDecision,
          uwRemarks: dto.uwRemarks || existing.uwRemarks,
          premiumAmount: dto.premiumAmount !== undefined && dto.premiumAmount !== null ? dto.premiumAmount : existing.premiumAmount,
          loadingAmount: dto.loadingAmount !== undefined && dto.loadingAmount !== null ? dto.loadingAmount : existing.loadingAmount,
          metadata: dto.metadata ? { ...existingMetadata, ...dto.metadata } : existing.metadata,
          gProductId: dto.gProductId || (dto as any).g_product_id || existing.gProductId,
          gSubProductId: dto.gSubProductId || (dto as any).g_sub_product || existing.gSubProductId,
          updatedBy: meta?.updatedBy || meta?.createdBy || 'system',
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

  async getJourneyDomainDetails(entityIds: string[], meta?: any) {
    if (!entityIds || !entityIds.length) {
      return { items: [], success: true, message: 'No entityIds provided' };
    }

    try {
      const [leads, proposals, payments, leadContacts, statuses] = await Promise.all([
        this.repo.findAll<any>('lead', {
          where: { id: { in: entityIds }, isDeleted: false },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            statusId: true,
            gProductId: true,
            gSubProductId: true,
            premiumAmount: true,
            createdBy: true,
          },
        }),
        this.repo.findAll<any>('proposalTransaction', {
          where: {
            OR: [
              { entityId: { in: entityIds } },
              { instanceKey: { in: entityIds } },
              { transactionId: { in: entityIds } },
              { orderId: { in: entityIds } },
            ],
            isDeleted: false,
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.repo.findAll<any>('paymentTransaction', {
          where: {
            OR: [
              { entityId: { in: entityIds } },
              { instanceKey: { in: entityIds } },
              { transactionId: { in: entityIds } },
              { orderId: { in: entityIds } },
            ],
            isDeleted: false,
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.repo.findAll<any>('contact', {
          where: { entityId: { in: entityIds }, isDeleted: false },
        }),
        this.repo.findAll<any>('keyValueStore', {
          where: { isDeleted: false },
          select: { id: true, keyName: true },
        }),
      ]);

      const statusMap = new Map((statuses || []).map((s: any) => [s.id, s.keyName]));

      const items = entityIds.map((entityId) => {
        const lead = (leads || []).find((l: any) => l.id === entityId);
        const entityContacts = (leadContacts || []).filter((c: any) => c.entityId === entityId);
        const mobileContact = entityContacts.find(
          (c: any) => c.contactType === 'mobile' || c.contactType === 'phone',
        );
        const emailContact = entityContacts.find((c: any) => c.contactType === 'email');

        const entityProposals = (proposals || [])
          .filter(
            (p: any) =>
              p.entityId === entityId ||
              p.instanceKey === entityId ||
              p.transactionId === entityId ||
              p.orderId === entityId,
          )
          .map((p: any) => this.mapToResponse(p));

        const entityPayments = (payments || [])
          .filter(
            (pm: any) =>
              pm.entityId === entityId ||
              pm.instanceKey === entityId ||
              pm.transactionId === entityId ||
              pm.orderId === entityId,
          )
          .map((pm: any) => ({
            id: pm.id,
            orderId: pm.orderId || '',
            transactionId: pm.transactionId || undefined,
            amount: pm.amount ? Number(pm.amount) : 0,
            paymentStatus: pm.paymentStatus || 'INITIATED',
            gateway: pm.paymentGateway || undefined,
            metadata: pm.metadata ? JSON.stringify(pm.metadata) : undefined,
            createdAt: pm.createdAt ? pm.createdAt.toISOString() : '',
            updatedAt: pm.updatedAt ? pm.updatedAt.toISOString() : '',
            success: true,
            message: 'Success',
          }));

        return {
          entityId,
          lead: lead
            ? {
                id: lead.id,
                firstName: lead.firstName,
                lastName: lead.lastName,
                mobile: mobileContact?.value || undefined,
                email: emailContact?.value || undefined,
                statusName: lead.statusId ? statusMap.get(lead.statusId) : undefined,
                gProductId: lead.gProductId || undefined,
                gSubProductId: lead.gSubProductId || undefined,
                gSubProductName: lead.gSubProductId ? statusMap.get(lead.gSubProductId) : undefined,
                premiumAmount: lead.premiumAmount ? Number(lead.premiumAmount) : undefined,
                createdBy: lead.createdBy || undefined,
                agentName: lead.createdBy || undefined,
                user_name: lead.createdBy || undefined,
              }
            : undefined,
          proposals: entityProposals,
          payments: entityPayments,
        };
      });

      return { items, success: true, message: 'Journey domain details fetched successfully' };
    } catch (error) {
      this.logger.error(
        { action: 'GET_JOURNEY_DOMAIN_DETAILS_ERROR', error: error.message },
        'Failed to fetch journey domain details',
      );
      return { items: [], success: false, message: error.message };
    }
  }
}
