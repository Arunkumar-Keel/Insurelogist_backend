import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber } from 'class-validator';

export class CreateProposalTransactionDto {
  @ApiPropertyOptional({ description: 'ID if updating an existing record', example: '' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiPropertyOptional({ description: 'Entity ID (e.g. Lead ID / Journey ID)', example: 'ENT-12345' })
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional({ description: 'Workflow Instance Key', example: 'INST-001' })
  @IsOptional()
  @IsString()
  instanceKey?: string;

  @ApiPropertyOptional({ description: 'Unique transaction ID', example: 'TXN-98765' })
  @IsOptional()
  @IsString()
  transactionId?: string;

  @ApiPropertyOptional({ description: 'Order ID associated with transaction', example: 'ORD-111' })
  @IsOptional()
  @IsString()
  orderId?: string;

  @ApiPropertyOptional({ description: 'Proposal Number from Insurer', example: 'PROP-2026-001' })
  @IsOptional()
  @IsString()
  proposalNumber?: string;

  @ApiPropertyOptional({ description: 'Alias for proposalNumber', example: 'PROP-2026-001' })
  @IsOptional()
  @IsString()
  proposalNo?: string;

  @ApiPropertyOptional({ description: 'Alias for proposalNumber', example: 'PROP-2026-001' })
  @IsOptional()
  @IsString()
  proposalId?: string;

  @ApiPropertyOptional({ description: 'Policy Number if already issued', example: 'POL-2026-001' })
  @IsOptional()
  @IsString()
  policyNumber?: string;

  @ApiPropertyOptional({ description: 'Proposal status', example: 'PENDING' })
  @IsOptional()
  @IsString()
  proposalStatus?: string;

  @ApiPropertyOptional({ description: 'Insurer code (e.g. LIBERTY, HDFC)', example: 'LIBERTY' })
  @IsOptional()
  @IsString()
  insurerCode?: string;

  @ApiPropertyOptional({ description: 'General Product ID / Code', example: 'MOTOR_PRIVATE_CAR' })
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiPropertyOptional({ description: 'General Sub-Product ID / Code', example: 'COMPREHENSIVE' })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional({ description: 'Variant ID', example: 'VAR-101' })
  @IsOptional()
  @IsString()
  variantId?: string;

  @ApiPropertyOptional({ description: 'Policy document download URL', example: 'https://example.com/policy.pdf' })
  @IsOptional()
  @IsString()
  policyDocumentUrl?: string;

  @ApiPropertyOptional({ description: 'Policy upload status', example: 'PENDING' })
  @IsOptional()
  @IsString()
  policyUploadStatus?: string;

  @ApiPropertyOptional({ description: 'Policy upload response' })
  @IsOptional()
  policyUploadResponse?: any;

  @ApiPropertyOptional({ description: 'Policy upload error message' })
  @IsOptional()
  @IsString()
  policyUploadError?: string;

  @ApiPropertyOptional({ description: 'Policy upload retry count', example: 0 })
  @IsOptional()
  @IsNumber()
  policyUploadRetryCount?: number;

  @ApiPropertyOptional({ description: 'Underwriting decision', example: 'ACCEPTED' })
  @IsOptional()
  @IsString()
  uwDecision?: string;

  @ApiPropertyOptional({ description: 'Underwriting remarks', example: 'Standard acceptance' })
  @IsOptional()
  @IsString()
  uwRemarks?: string;

  @ApiPropertyOptional({ description: 'Premium amount', example: 12500.5 })
  @IsOptional()
  @IsNumber()
  premiumAmount?: number;

  @ApiPropertyOptional({ description: 'Loading amount', example: 0 })
  @IsOptional()
  @IsNumber()
  loadingAmount?: number;

  @ApiPropertyOptional({ description: 'Custom metadata payload (object or JSON string)' })
  @IsOptional()
  metadata?: any;
}

