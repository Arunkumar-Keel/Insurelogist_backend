import { IsOptional, IsString, IsNumber, IsObject, IsDateString } from 'class-validator';

export class CreateProposalTransactionDto {
  @IsOptional() @IsString() id?: string;
  @IsOptional() @IsString() entityId?: string;
  @IsOptional() @IsString() instanceKey?: string;
  @IsOptional() @IsString() transactionId?: string;
  @IsOptional() @IsString() orderId?: string;
  @IsOptional() @IsString() proposalNumber?: string;
  @IsOptional() @IsString() policyNumber?: string;
  @IsOptional() @IsString() proposalStatus?: string;
  @IsOptional() @IsString() insurerCode?: string;
  @IsOptional() @IsString() gProductId?: string;
  @IsOptional() @IsString() gSubProductId?: string;
  @IsOptional() @IsString() variantId?: string;
  @IsOptional() @IsString() policyDocumentUrl?: string;
  @IsOptional() @IsString() policyUploadStatus?: string;
  @IsOptional() policyUploadResponse?: any;
  @IsOptional() @IsString() policyUploadError?: string;
  @IsOptional() @IsNumber() policyUploadRetryCount?: number;
  @IsOptional() policyUploadAttemptedAt?: Date;
  @IsOptional() @IsString() uwDecision?: string;
  @IsOptional() @IsString() uwRemarks?: string;
  @IsOptional() @IsNumber() premiumAmount?: number;
  @IsOptional() @IsNumber() loadingAmount?: number;
  @IsOptional() @IsObject() metadata?: any;
}

export class UpdateProposalTransactionStatusDto {
  @IsOptional() @IsString() entityId?: string;
  @IsOptional() @IsString() proposalStatus?: string;
  @IsOptional() @IsString() policyNumber?: string;
  @IsOptional() @IsString() proposalNumber?: string;
  @IsOptional() @IsString() transactionId?: string;
  @IsOptional() @IsString() orderId?: string;
  @IsOptional() @IsString() insurerCode?: string;
  @IsOptional() @IsString() policyDocumentUrl?: string;
  @IsOptional() @IsString() policyUploadStatus?: string;
  @IsOptional() policyUploadResponse?: any;
  @IsOptional() @IsString() policyUploadError?: string;
  @IsOptional() @IsNumber() policyUploadRetryCount?: number;
  @IsOptional() policyUploadAttemptedAt?: Date;
  @IsOptional() @IsString() uwDecision?: string;
  @IsOptional() @IsString() uwRemarks?: string;
  @IsOptional() @IsNumber() premiumAmount?: number;
  @IsOptional() @IsNumber() loadingAmount?: number;
  @IsOptional() @IsObject() metadata?: any;
  @IsOptional() @IsString() gProductId?: string;
  @IsOptional() @IsString() gSubProductId?: string;
}

export class GetAllPoliciesDto {
  @IsOptional() page?: number;
  @IsOptional() limit?: number;
  @IsOptional() @IsString() gProductId?: string;
  @IsOptional() @IsString() gSubProductId?: string;
  @IsOptional() @IsString() userId?: string;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() status?: string;
  @IsOptional() @IsString() startDate?: string;
  @IsOptional() @IsString() endDate?: string;
  @IsOptional() isDownloaded?: boolean;
  @IsOptional() meta?: any;
}
