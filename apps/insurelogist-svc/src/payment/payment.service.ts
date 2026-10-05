import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { CreatePaymentTransactionDto, UpdatePaymentTransactionStatusDto } from './dto/payment.dto';
import type { Logger } from 'pino';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@Injectable()
export class PaymentService {
  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) { }

  private MapToResponse(item: any, success = true, message = 'Success'): any {
    return {
      id: item?.id,
      entityId: item?.entityId,
      instanceKey: item?.instanceKey,
      transactionId: item?.transactionId,
      orderId: item?.orderId,
      bankRefNo: item?.bankRefNo,
      workflowInstanceId: item?.workflowInstanceId,
      paymentGateway: item?.paymentGateway,
      paymentMode: item?.paymentMode,
      amount: item?.amount ? Number(item?.amount) : 0,
      currency: item?.currency,
      paymentStatus: item?.paymentStatus,
      paymentDate: item?.paymentDate ? item.paymentDate.toISOString() : null,
      metadata: item?.metadata ? JSON.stringify(item.metadata) : null,
      createdAt: item?.createdAt ? item.createdAt.toISOString() : null,
      updatedAt: item?.updatedAt ? item.updatedAt.toISOString() : null,
      success,
      message
    };
  }

  async createTransaction(payload: { meta?: any } & CreatePaymentTransactionDto) {
    const { meta, ...dto } = payload;
    try {      

      const transaction = await this.repo.create<any, any>(
        'paymentTransaction',
        {
          ...dto,
          paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : undefined,
          createdBy: meta?.createdBy
        }
      );

      return this.MapToResponse(transaction);
    } catch (error) {
      this.logger.error({ action: 'CREATE_PAYMENT_TRANSACTION_ERROR', error: error.message, stack: error.stack }, 'Failed to create payment transaction');

      await this.auditHelper.log({
        entityTypeId: 'PaymentTransaction',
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
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }

  async getTransaction(id: string, transactionId?: string, meta?: any) {
    try {
      const where: any = { isDeleted: false };
      if (id) {
        where.id = id;
      } else if (transactionId) {
        where.OR = [
          { transactionId },
          { instanceKey: transactionId },
          { entityId: transactionId },
          { orderId: transactionId }
        ];
      }

let transaction = await this.repo.getModel('paymentTransaction').findFirst({
  where,
  orderBy: { createdAt: 'desc' },
});

      // Fallback: if not found by transactionId, try looking up by orderId
      // (BillDesk callback uses the PY reference number which may be stored as orderId)
      if (!transaction && !id && transactionId) {
        transaction = await this.repo.findFirst<any>('paymentTransaction', {
          isDeleted: false,
          orderId: transactionId,
        });
      }

      if (!transaction) {
        return { success: false, message: 'Transaction not found' };
      }

      return this.MapToResponse(transaction);
    } catch (error) {
      this.logger.error({ action: 'GET_PAYMENT_TRANSACTION_ERROR', error: error.message }, 'Error fetching transaction');
      throw error;
    }
  }


  async updateStatus(id: string, dto: UpdatePaymentTransactionStatusDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<any>('paymentTransaction', {
        id: id,
        isDeleted: false
      });

      if (!existing) {
        return { success: false, message: 'Transaction not found' };
      }

      const updated = await this.repo.update<any, any>(
        'paymentTransaction',
        { id },
        {
          paymentStatus: dto.paymentStatus,
          bankRefNo: dto.bankRefNo || existing.bankRefNo,
          orderId: dto.orderId || existing.orderId,
          transactionId: dto.transactionId || existing.transactionId,
          amount: dto.amount !== undefined && dto.amount !== null ? dto.amount : existing.amount,
          paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : existing.paymentDate,
          metadata: dto.metadata ? { ...existing.metadata, ...dto.metadata } : existing.metadata,
          updatedBy: meta?.createdBy
        }
      );

      return this.MapToResponse(updated);
    } catch (error) {
      this.logger.error({ action: 'UPDATE_PAYMENT_STATUS_ERROR', error: error.message }, 'Failed to update payment status');
      throw error;
    }
  }
}
