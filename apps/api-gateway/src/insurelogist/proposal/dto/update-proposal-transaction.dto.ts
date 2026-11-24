import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber } from 'class-validator';

export class UpdateProposalTransactionDto {
  @ApiPropertyOptional({ description: 'Entity ID (Journey ID / Lead ID)', example: 'ENT-12345' })
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional({ description: 'Proposal status', example: 'SUCCESS' })
  @IsOptional()
  @IsString()
  proposalStatus?: string;

  @ApiPropertyOptional({ description: 'Policy number', example: 'POL-2026-001' })
  @IsOptional()
  @IsString()
  policyNumber?: string;

  @ApiPropertyOptional({ description: 'Proposal number', example: 'PROP-2026-001' })
  @IsOptional()
  @IsString()
  proposalNumber?: string;

  @ApiPropertyOptional({ description: 'Transaction ID' })
  @IsOptional()
  @IsString()
  transactionId?: string;

  @ApiPropertyOptional({ description: 'Order ID' })
  @IsOptional()
  @IsString()
  orderId?: string;

  @ApiPropertyOptional({ description: 'Policy document URL' })
  @IsOptional()
  @IsString()
  policyDocumentUrl?: string;

  @ApiPropertyOptional({ description: 'Underwriting decision' })
  @IsOptional()
  @IsString()
  uwDecision?: string;

  @ApiPropertyOptional({ description: 'Underwriting remarks' })
  @IsOptional()
  @IsString()
  uwRemarks?: string;

  @ApiPropertyOptional({ description: 'Premium amount' })
  @IsOptional()
  @IsNumber()
  premiumAmount?: number;

  @ApiPropertyOptional({ description: 'Loading amount' })
  @IsOptional()
  @IsNumber()
  loadingAmount?: number;

  @ApiPropertyOptional({ description: 'Metadata' })
  @IsOptional()
  metadata?: any;
}
