import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsNumber, IsInt, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateInsurerMedicalQuestionDto {
  @ApiProperty({ example: 'a4464c5a-5b57-44a7-af3c-74beb2ac49e2', description: 'Insurer UUID (e.g. Niva Bupa)' })
  @IsString()
  gInsurerId: string;

  @ApiPropertyOptional({ example: 'b1010000-0000-0000-0000-000000000001', description: 'Primary General Medical Question UUID' })
  @IsOptional()
  @IsString()
  gQuestionId?: string;

  @ApiPropertyOptional({ type: [String], description: 'Multiple canonical General Medical Question UUIDs (for M:N consolidated insurer questions)' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  gQuestionIds?: string[];

  @ApiProperty({ example: 'Q1', description: 'Insurer specific question code (e.g. Q1, HBA1C_LEVEL, TOBACCO_QUESTION)' })
  @IsString()
  insurerQuestionCode: string;

  @ApiPropertyOptional({ example: 'Has the applicant ever been hospitalized...', description: 'Insurer specific question wording' })
  @IsOptional()
  @IsString()
  insurerQuestionText?: string;

  @ApiPropertyOptional({ example: false, default: false, description: 'Is question mandatory for this insurer' })
  @IsOptional()
  @IsBoolean()
  isMandatory?: boolean;

  @ApiPropertyOptional({ example: false, default: false, description: 'Whether insurer allows repeatable sub-entries' })
  @IsOptional()
  @IsBoolean()
  isRepeatable?: boolean;

  @ApiPropertyOptional({ example: '{"min": 4.0, "max": 18.0}', description: 'Insurer-specific validation rules' })
  @IsOptional()
  validation?: any;

  @ApiPropertyOptional({ example: null, description: 'Insurer specific question config / options' })
  @IsOptional()
  config?: any;

  @ApiPropertyOptional({ example: '1', default: '1', description: 'Question version' })
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional({ example: true, default: true, description: 'Is question active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  // Product mapping fields
  @ApiPropertyOptional({ example: '286e0c4f-47b5-41e6-a841-d780cf7c1edd', description: 'Product ID (e.g. Health Product UUID)' })
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiPropertyOptional({ example: '1ba07a5f-fce8-4035-8e3d-df50247958a5', description: 'Sub-product ID (e.g. ReAssure 2.0 Bronze UUID)' })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional({ example: null, description: 'Plan variant ID if applicable' })
  @IsOptional()
  @IsString()
  iPlanVariantId?: string;

  @ApiPropertyOptional({ example: 'INSURED', default: 'PROPOSAL', description: 'Answer scope key (INSURED or PROPOSAL)' })
  @IsOptional()
  @IsString()
  scopeKey?: string;

  @ApiPropertyOptional({ example: 1, default: 0, description: 'Sort order in proposal questionnaire' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sortOrder?: number;

  @ApiPropertyOptional({ example: null, description: 'Product applicability rule JSON' })
  @IsOptional()
  applicabilityRule?: any;

  @ApiPropertyOptional({ type: [Object], description: 'Optional parent question links (with condition, config, scopeOverride, repeatMode)' })
  @IsOptional()
  @IsArray()
  parentLinks?: any[];

  @ApiPropertyOptional({ type: [Object], description: 'Optional child question links (with condition, config, scopeOverride, repeatMode)' })
  @IsOptional()
  @IsArray()
  childLinks?: any[];

  @ApiPropertyOptional({ type: [Object], description: 'Optional insurer option mappings' })
  @IsOptional()
  @IsArray()
  optionMaps?: any[];
}

export class UpdateInsurerMedicalQuestionDto {
  @ApiPropertyOptional({ example: 'a4464c5a-5b57-44a7-af3c-74beb2ac49e2', description: 'Insurer UUID' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({ example: 'b1010000-0000-0000-0000-000000000001', description: 'General Question UUID' })
  @IsOptional()
  @IsString()
  gQuestionId?: string;

  @ApiPropertyOptional({ type: [String], description: 'Multiple canonical General Question UUIDs' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  gQuestionIds?: string[];

  @ApiPropertyOptional({ example: 'Q1', description: 'Insurer question code' })
  @IsOptional()
  @IsString()
  insurerQuestionCode?: string;

  @ApiPropertyOptional({ example: 'Has the applicant ever been hospitalized...', description: 'Insurer question wording' })
  @IsOptional()
  @IsString()
  insurerQuestionText?: string;

  @ApiPropertyOptional({ example: false, description: 'Is mandatory' })
  @IsOptional()
  @IsBoolean()
  isMandatory?: boolean;

  @ApiPropertyOptional({ example: false, description: 'Is repeatable' })
  @IsOptional()
  @IsBoolean()
  isRepeatable?: boolean;

  @ApiPropertyOptional({ example: null, description: 'Validation rules JSON' })
  @IsOptional()
  validation?: any;

  @ApiPropertyOptional({ example: null, description: 'Config' })
  @IsOptional()
  config?: any;

  @ApiPropertyOptional({ example: '1', description: 'Version' })
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional({ example: true, description: 'Is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ type: [Object], description: 'Optional parent question links (with condition, config, scopeOverride, repeatMode)' })
  @IsOptional()
  @IsArray()
  parentLinks?: any[];

  @ApiPropertyOptional({ type: [Object], description: 'Optional child question links (with condition, config, scopeOverride, repeatMode)' })
  @IsOptional()
  @IsArray()
  childLinks?: any[];

  @ApiPropertyOptional({ type: [Object], description: 'Optional insurer option mappings' })
  @IsOptional()
  @IsArray()
  optionMaps?: any[];
}

export class ListInsurerMedicalQuestionsQueryDto {
  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ example: 50, default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;

  @ApiPropertyOptional({ example: 'a4464c5a-5b57-44a7-af3c-74beb2ac49e2', description: 'Filter by Insurer ID' })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiPropertyOptional({ example: 'b1010000-0000-0000-0000-000000000003', description: 'Filter by canonical General Medical Question ID' })
  @IsOptional()
  @IsString()
  gQuestionId?: string;

  @ApiPropertyOptional({ example: '286e0c4f-47b5-41e6-a841-d780cf7c1edd', description: 'Filter by Product ID' })
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiPropertyOptional({ example: '1ba07a5f-fce8-4035-8e3d-df50247958a5', description: 'Filter by Sub-Product ID' })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional({ example: '8b43aba6-8961-4058-a323-b07f65287c6f', description: 'Filter by Plan Variant ID' })
  @IsOptional()
  @IsString()
  iPlanVariantId?: string;

  @ApiPropertyOptional({ example: 'INSURED', description: 'Filter by Scope Key (INSURED or PROPOSAL)' })
  @IsOptional()
  @IsString()
  scopeKey?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Return all questions without pagination for full tree construction' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  fetchAll?: boolean;
}
