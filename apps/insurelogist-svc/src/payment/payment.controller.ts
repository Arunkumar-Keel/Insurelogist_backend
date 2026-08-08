import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { PaymentService } from './payment.service';
import { CreatePaymentTransactionDto, UpdatePaymentTransactionStatusDto } from './dto/payment.dto';

@Controller()
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @GrpcMethod('InsurelogistService', 'CreatePaymentTransaction')
  async createPaymentTransaction(data: any) {
    const { meta, ...dto } = data;
    // Map proto double/string to DTO types if needed
    const createDto: CreatePaymentTransactionDto = {
      ...dto,
      amount: data.amount,
      metadata: data.metadata ? JSON.parse(data.metadata) : undefined,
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
    const updateDto: UpdatePaymentTransactionStatusDto = {
      paymentStatus: data.paymentStatus,
      bankRefNo: data.bankRefNo,
      transactionId: data.transactionId,
      orderId: data.orderId,
      amount: data.amount ? Number(data.amount) : undefined,
      paymentDate: data.paymentDate,
      metadata: data.metadata ? JSON.parse(data.metadata) : undefined,
    };
    return this.paymentService.updateStatus(data.id, updateDto, meta);
  }
}
