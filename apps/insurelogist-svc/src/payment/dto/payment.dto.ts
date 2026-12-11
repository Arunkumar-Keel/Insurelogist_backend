import { IsOptional, IsString, IsNumber, IsBoolean, IsObject, IsEnum, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum PaymentStatus {
  INITIATED = 'INITIATED',
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
  CANCELLED = 'CANCELLED',
}

export enum PaymentGateway {
  EXTERNAL = 'EXTERNAL',
  INTERNAL = 'INTERNAL',
  PHONEPE = 'PHONEPE',
  RAZORPAY = 'RAZORPAY',
  CASHFREE = 'CASHFREE',
  GHI = 'GHI',
}

export enum PaymentMode {
  UPI = 'UPI',
  NET_BANKING = 'NET_BANKING',
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD',
  WALLET = 'WALLET',
  EMI = 'EMI',
  NEFT_RTGS = 'NEFT_RTGS',
  CASH = 'CASH',
  CHEQUE = 'CHEQUE',
}

export class CreatePaymentTransactionDto {
  @IsOptional() @IsString() entityId?: string;
  @IsOptional() @IsString() instanceKey?: string;
  @IsOptional() @IsString() transactionId?: string;
  @IsOptional() @IsString() orderId?: string;
  @IsOptional() @IsString() bankRefNo?: string;
  @IsOptional() @IsString() workflowInstanceId?: string;
  @IsOptional() @IsEnum(PaymentGateway) paymentGateway?: PaymentGateway;
  @IsOptional() @IsEnum(PaymentMode) paymentMode?: PaymentMode;
  @IsOptional() @IsNumber() amount?: number;
  @IsOptional() @IsString() currency?: string;
  @IsOptional() @IsEnum(PaymentStatus) paymentStatus?: PaymentStatus;
  @IsOptional() @IsDateString() paymentDate?: string;
  @IsOptional() @IsObject() metadata?: any;
}

export class UpdatePaymentTransactionStatusDto {
  @IsEnum(PaymentStatus) paymentStatus: PaymentStatus;
  @IsOptional() @IsString() bankRefNo?: string;
  @IsOptional() @IsString() transactionId?: string;
  @IsOptional() @IsString() orderId?: string;
  @IsOptional() @IsNumber() amount?: number;
  @IsOptional() @IsDateString() paymentDate?: string;
  @IsOptional() @IsObject() metadata?: any;
}
