import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { PaymentService } from './payment.service';
import { CreatePaymentTransactionDto, PaymentStatus, UpdatePaymentTransactionStatusDto } from './dto/payment.dto';

@Controller()
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @GrpcMethod('InsurelogistService', 'CreatePaymentTransaction')
  async createPaymentTransaction(data: any) {
    const { meta, ...dto } = data;
    // Map proto double/string to DTO types if needed
    let parsedMetadata: any = undefined;
    if (data.metadata) {
      try {
        parsedMetadata = typeof data.metadata === 'string' ? JSON.parse(data.metadata) : data.metadata;
      } catch (e) {
        parsedMetadata = { raw: data.metadata };
      }
    }
    let paymentStatus = data.paymentStatus;
    if (paymentStatus === 'FAILED') {
      paymentStatus = PaymentStatus.FAILURE;
    }
    const createDto: CreatePaymentTransactionDto = {
      ...dto,
      ...(paymentStatus ? { paymentStatus } : {}),
      amount: data.amount ? Number(data.amount) : undefined,
      metadata: parsedMetadata,
    };
    return this.paymentService.createTransaction({ ...createDto, meta });
  }

  @GrpcMethod('InsurelogistService', 'GetPaymentTransaction')
  async getPaymentTransaction(data: any) {
    return this.paymentService.getTransaction(data.id, data.transactionId, data.meta);
  }

  @GrpcMethod('InsurelogistService', 'UpdatePaymentTransactionStatus')
  async updatePaymentTransactionStatus(data: any) {
    const { meta, ...dto } = data;
    let parsedMetadata: any = undefined;
    if (data.metadata) {
      try {
        parsedMetadata = typeof data.metadata === 'string' ? JSON.parse(data.metadata) : data.metadata;
      } catch (e) {
        parsedMetadata = { raw: data.metadata };
      }
    }
    let paymentStatus = data.paymentStatus;
    if (paymentStatus === 'FAILED') {
      paymentStatus = PaymentStatus.FAILURE;
    }
    const updateDto: UpdatePaymentTransactionStatusDto = {
      paymentStatus: paymentStatus,
      bankRefNo: data.bankRefNo,
      transactionId: data.transactionId,
      orderId: data.orderId,
      amount: data.amount ? Number(data.amount) : undefined,
      paymentDate: data.paymentDate,
      metadata: parsedMetadata,
    };
    return this.paymentService.updateStatus(data.id, updateDto, meta);
  }

  @GrpcMethod('InsurelogistService', 'GetPendingPaymentTransactions')
  async getPendingPaymentTransactions(data: any) {
    return this.paymentService.getPendingTransactions({
      limit: data?.limit ? Number(data.limit) : 20,
      lookbackMinutes: data?.lookbackMinutes ? Number(data.lookbackMinutes) : 1440,
      graceMinutes: data?.graceMinutes ? Number(data.graceMinutes) : 5,
    });
  }
}
