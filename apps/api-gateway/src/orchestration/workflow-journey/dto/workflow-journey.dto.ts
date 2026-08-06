import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsBoolean,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class GetNextWorkflowQueryDto {
  @ApiProperty({ description: 'Product ID (Health / Motor)', example: '286e0c4f-47b5-41e6-a841-d780cf7c1edd' })
  @IsString()
  @IsNotEmpty()
  gProductId: string;

  @ApiProperty({ description: 'Current Workflow Code', example: 'HLTH_QUOTE_WF' })
  @IsString()
  @IsNotEmpty()
  currentWorkflowCode: string;

  @ApiPropertyOptional({ description: 'Insurer Master ID (gInsurerId)', example: 'eba73a84-bfb1-4fee-9c00-8e67d14b35dc' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({ description: 'Sub Product ID', example: '6d2f9c4e-1b7a-4c90-8e53-2f6a1d9b7b99' })
  @IsOptional()
  @IsString()
  gSubProductId?: string;
}

export class ListWorkflowJourneyQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 20;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  currentWorkflowCode?: string;
}

export class CreateWorkflowJourneyDto {
  @ApiProperty({ description: 'Product ID', example: '286e0c4f-47b5-41e6-a841-d780cf7c1edd' })
  @IsString()
  @IsNotEmpty()
  gProductId: string;

  @ApiPropertyOptional({ description: 'Sub-Product ID' })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional({ description: 'Insurer Master ID (gInsurerId)' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiProperty({ description: 'Current Workflow Code', example: 'HLTH_QUOTE_WF' })
  @IsString()
  @IsNotEmpty()
  currentWorkflowCode: string;

  @ApiProperty({ description: 'Next Workflow Code', example: 'HLTH_PROPOSAL_WF' })
  @IsString()
  @IsNotEmpty()
  nextWorkflowCode: string;

  @ApiProperty({ description: 'Stage Sequence (1=Quote, 2=Proposal, 3=Payment...)', example: 1 })
  @IsNumber()
  stageSequence: number;

  @ApiPropertyOptional({ description: 'JSON string of transition condition' })
  @IsOptional()
  @IsString()
  transitionConditionJson?: string;

  @ApiPropertyOptional({ description: 'Description of the journey transition' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateWorkflowJourneyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  currentWorkflowCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nextWorkflowCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  stageSequence?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  transitionConditionJson?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class DeleteWorkflowJourneyDto {
  @ApiProperty({ description: 'ID of workflow journey entry to delete' })
  @IsString()
  @IsNotEmpty()
  id: string;
}
